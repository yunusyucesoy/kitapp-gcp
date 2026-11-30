#!/usr/bin/env python3
"""Records the state of the Kubernetes cluster during a load test.

Every --interval seconds (default 15, the HPA sync period) it writes:

  pods.csv   one row per deployment: current/desired/ready replicas, the CPU
             utilisation the HPA sees, and the CPU/memory actually used by the
             pods (kubectl top)
  nodes.csv  one row per sample: node count, average node CPU/memory usage,
             pending pods (pods waiting for the cluster autoscaler)

Only kubectl is needed (metrics-server is built into GKE).

  python metrics_recorder.py --out results/step            # until Ctrl+C / SIGTERM
  python metrics_recorder.py --out results/step --duration 3600
"""

import argparse
import csv
import json
import signal
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

POD_FIELDS = ["timestamp", "deployment", "replicas", "desired_replicas", "ready_replicas",
              "hpa_cpu_utilization", "hpa_target", "cpu_millicores", "memory_mib", "pods_measured"]
NODE_FIELDS = ["timestamp", "nodes", "nodes_ready", "node_cpu_percent_avg", "node_memory_percent_avg",
               "pending_pods"]

_running = True


def _stop(*_):
    global _running
    _running = False


def kubectl(*args: str, timeout: int = 20) -> str:
    """Runs kubectl and returns stdout ('' on failure, so one bad sample does not stop recording)."""
    try:
        res = subprocess.run(["kubectl", *args], capture_output=True, text=True, timeout=timeout)
    except subprocess.TimeoutExpired:
        print(f"kubectl {' '.join(args)}: timeout", file=sys.stderr)
        return ""
    if res.returncode != 0:
        print(f"kubectl {' '.join(args)}: {res.stderr.strip()[:200]}", file=sys.stderr)
        return ""
    return res.stdout


# ---------------------------------------------------------------- parsing

def parse_cpu(value: str) -> float:
    """'250m' -> 250, '1' -> 1000, '1500000n' -> 1.5 (millicores)."""
    if value.endswith("n"):
        return float(value[:-1]) / 1e6
    if value.endswith("u"):
        return float(value[:-1]) / 1e3
    if value.endswith("m"):
        return float(value[:-1])
    return float(value) * 1000


def parse_memory(value: str) -> float:
    """'512Mi' -> 512, '1Gi' -> 1024, '1048576Ki' -> 1024 (MiB)."""
    units = {"Ki": 1 / 1024, "Mi": 1, "Gi": 1024, "K": 1000 / 1024 ** 2, "M": 1e6 / 1024 ** 2, "G": 1e9 / 1024 ** 2}
    for unit, factor in units.items():
        if value.endswith(unit):
            return float(value[: -len(unit)]) * factor
    return float(value) / 1024 ** 2  # bytes


def parse_hpas(data: dict) -> dict:
    """HPA name -> (current replicas, desired replicas, current CPU %, target CPU %)."""
    result = {}
    for item in data.get("items", []):
        status, spec = item.get("status", {}), item.get("spec", {})
        current_cpu = target_cpu = None
        for m in status.get("currentMetrics") or []:
            if m.get("type") == "Resource" and m["resource"]["name"] == "cpu":
                current_cpu = m["resource"]["current"].get("averageUtilization")
        for m in spec.get("metrics") or []:
            if m.get("type") == "Resource" and m["resource"]["name"] == "cpu":
                target_cpu = m["resource"]["target"].get("averageUtilization")
        result[spec["scaleTargetRef"]["name"]] = (
            status.get("currentReplicas"), status.get("desiredReplicas"), current_cpu, target_cpu)
    return result


def parse_deployments(data: dict) -> dict:
    """Deployment name -> (replicas, ready replicas)."""
    return {d["metadata"]["name"]: (d.get("status", {}).get("replicas", 0),
                                     d.get("status", {}).get("readyReplicas", 0))
            for d in data.get("items", [])}


def parse_top_pods(text: str, deployments: list[str]) -> dict:
    """'kubectl top pods --no-headers' -> deployment -> (cpu m, memory MiB, pod count).
    Pods are matched to deployments by name prefix (<deployment>-<hash>-<id>)."""
    usage = {d: [0.0, 0.0, 0] for d in deployments}
    for line in text.splitlines():
        parts = line.split()
        if len(parts) < 3:
            continue
        pod, cpu, mem = parts[0], parts[1], parts[2]
        owner = max((d for d in deployments if pod.startswith(d + "-")), key=len, default=None)
        if owner:
            usage[owner][0] += parse_cpu(cpu)
            usage[owner][1] += parse_memory(mem)
            usage[owner][2] += 1
    return usage


def parse_nodes(data: dict) -> tuple[int, int]:
    nodes = data.get("items", [])
    ready = sum(1 for n in nodes for c in n.get("status", {}).get("conditions", [])
                if c["type"] == "Ready" and c["status"] == "True")
    return len(nodes), ready


def parse_top_nodes(text: str) -> tuple:
    """'kubectl top nodes --no-headers' (NAME CPU CPU% MEM MEM%) -> (avg CPU %, avg memory %)."""
    cpu, mem = [], []
    for line in text.splitlines():
        parts = line.split()
        if len(parts) >= 5 and parts[2].endswith("%") and parts[4].endswith("%"):
            cpu.append(float(parts[2][:-1]))
            mem.append(float(parts[4][:-1]))
    if not cpu:
        return None, None
    return round(sum(cpu) / len(cpu), 1), round(sum(mem) / len(mem), 1)


# ---------------------------------------------------------------- sampling

def sample(namespace: str) -> tuple[list[dict], dict]:
    ts = datetime.now(timezone.utc).isoformat(timespec="seconds")

    deployments = parse_deployments(json.loads(kubectl("get", "deployments", "-n", namespace, "-o", "json") or "{}"))
    hpas = parse_hpas(json.loads(kubectl("get", "hpa", "-n", namespace, "-o", "json") or "{}"))
    top = parse_top_pods(kubectl("top", "pods", "-n", namespace, "--no-headers"), list(deployments))

    pod_rows = []
    for name, (replicas, ready) in sorted(deployments.items()):
        current, desired, cpu_util, target = hpas.get(name, (replicas, replicas, None, None))
        cpu_m, mem_mi, measured = top.get(name, (0, 0, 0))
        pod_rows.append({
            "timestamp": ts, "deployment": name, "replicas": current, "desired_replicas": desired,
            "ready_replicas": ready, "hpa_cpu_utilization": cpu_util, "hpa_target": target,
            "cpu_millicores": round(cpu_m, 1), "memory_mib": round(mem_mi, 1), "pods_measured": measured,
        })

    nodes, nodes_ready = parse_nodes(json.loads(kubectl("get", "nodes", "-o", "json") or "{}"))
    cpu_pct, mem_pct = parse_top_nodes(kubectl("top", "nodes", "--no-headers"))
    pending = json.loads(kubectl("get", "pods", "-n", namespace, "--field-selector=status.phase=Pending",
                                 "-o", "json") or "{}").get("items", [])
    node_row = {"timestamp": ts, "nodes": nodes, "nodes_ready": nodes_ready, "node_cpu_percent_avg": cpu_pct,
                "node_memory_percent_avg": mem_pct, "pending_pods": len(pending)}
    return pod_rows, node_row


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--out", required=True, help="output directory")
    p.add_argument("--namespace", default="kitapp")
    p.add_argument("--interval", type=float, default=15)
    p.add_argument("--duration", type=float, default=0, help="seconds, 0 = until stopped")
    args = p.parse_args()

    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    signal.signal(signal.SIGINT, _stop)
    signal.signal(signal.SIGTERM, _stop)

    pods_file = (out / "pods.csv").open("w", newline="")
    nodes_file = (out / "nodes.csv").open("w", newline="")
    pods_csv = csv.DictWriter(pods_file, fieldnames=POD_FIELDS)
    nodes_csv = csv.DictWriter(nodes_file, fieldnames=NODE_FIELDS)
    pods_csv.writeheader()
    nodes_csv.writeheader()

    started = time.monotonic()
    print(f"Recording every {args.interval:.0f}s to {out}/pods.csv and nodes.csv")
    while _running and (args.duration == 0 or time.monotonic() - started < args.duration):
        tick = time.monotonic()
        pod_rows, node_row = sample(args.namespace)
        pods_csv.writerows(pod_rows)
        nodes_csv.writerow(node_row)
        pods_file.flush()
        nodes_file.flush()
        summary = " ".join(f"{r['deployment'].replace('-service', '')}={r['replicas']}" for r in pod_rows)
        print(f"{node_row['timestamp']} nodes={node_row['nodes']} pending={node_row['pending_pods']} {summary}")
        while _running and time.monotonic() - tick < args.interval:
            time.sleep(0.5)

    pods_file.close()
    nodes_file.close()
    print("Recorder stopped")


if __name__ == "__main__":
    main()
