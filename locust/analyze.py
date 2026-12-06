#!/usr/bin/env python3
"""Turns the output of a load test run into charts and tables for the report.

A run directory (created by scripts/experiments.sh) contains:
  locust_stats_history.csv, locust_stats.csv, locust_failures.csv   (Locust --csv)
  pods.csv, nodes.csv                                                (metrics_recorder.py, optional)
  vm.csv                                                             (fetch_vm_metrics.py, optional)

Single run:
  python analyze.py run results/step
    -> results/step/charts/timeline.png    load, latency, errors, replicas, nodes, CPU over time
    -> results/step/charts/endpoints.png   median and p95 latency per endpoint
    -> results/step/steps.csv, steps.md    one row per load level (plateau)

Comparison of runs (e.g. autoscaling vs fixed replicas):
  python analyze.py compare results/hpa results/fixed --labels "HPA" "Fixed (1 replica)" --out results/compare
    -> compare.png          p95 latency, throughput and error rate of all requests
    -> compare-success.png  throughput of successful requests, error rate, and p95 only
                            where it is meaningful (see compare())
"""

import argparse
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import pandas as pd  # noqa: E402

# ---------------------------------------------------------------- style
# Categorical palette (validated for colour-vision deficiencies on a white
# surface). Each service keeps its colour in every chart.
SERIES = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"]
SERVICE_COLORS = {
    "user-service": SERIES[0],
    "content-service": SERIES[1],
    "exam-service": SERIES[2],
    "commerce-service": SERIES[3],
}
SERVICES = list(SERVICE_COLORS)
POD_MEMORY_LIMIT_MIB = 768  # resources.limits.memory of the backend pods (k8s/*-service.yaml)
POD_CPU_REQUEST_M = 250     # resources.requests.cpu of the backend pods, the HPA's 100 %
# Locust's percentiles mix successful and failed requests. When many requests
# fail fast (e.g. 502 from the load balancer while a pod restarts) they pull the
# percentiles down, so the "successful" comparison leaves p95 out above this.
P95_MAX_ERROR_PCT = 1.0
TEXT, TEXT_2, GRID = "#191919", "#666666", "#e6e6e6"

plt.rcParams.update({
    "figure.dpi": 150,
    "font.size": 9,
    "axes.edgecolor": GRID,
    "axes.labelcolor": TEXT_2,
    "axes.titlesize": 10,
    "axes.titleweight": "bold",
    "axes.titlecolor": TEXT,
    "axes.titlelocation": "left",
    "axes.grid": True,
    "axes.grid.axis": "y",
    "grid.color": GRID,
    "grid.linewidth": 0.8,
    "axes.spines.top": False,
    "axes.spines.right": False,
    "axes.spines.left": False,
    "xtick.color": TEXT_2,
    "ytick.color": TEXT_2,
    "legend.frameon": False,
    "legend.fontsize": 8,
    "lines.linewidth": 2,
})


def short(service: str) -> str:
    return service.replace("-service", "")


def legend_top(ax, ncols):
    """Legend on the title row, right-aligned, so it never covers the data."""
    ax.legend(loc="lower right", bbox_to_anchor=(1, 1), ncols=ncols, borderaxespad=0.3,
              handlelength=1.5, columnspacing=1.2)


# ---------------------------------------------------------------- loading

def load_run(run: Path) -> dict:
    hist = pd.read_csv(run / "locust_stats_history.csv")
    hist = hist[hist["Name"] == "Aggregated"].copy()
    hist["time"] = pd.to_datetime(hist["Timestamp"], unit="s", utc=True)
    t0 = hist["time"].min()
    hist["minute"] = (hist["time"] - t0).dt.total_seconds() / 60
    for col in ("Requests/s", "Failures/s", "50%", "95%", "99%", "User Count"):
        hist[col] = pd.to_numeric(hist[col], errors="coerce")
    # Locust writes "N/A" for percentiles of a 0-request interval
    hist["error_pct"] = (hist["Failures/s"] / hist["Requests/s"].where(hist["Requests/s"] > 0) * 100).fillna(0)
    hist["ok_rps"] = (hist["Requests/s"] - hist["Failures/s"]).clip(lower=0)

    data = {"run": run, "t0": t0, "history": hist}

    def optional(name):
        path = run / name
        if not path.exists():
            return None
        df = pd.read_csv(path)
        df["time"] = pd.to_datetime(df["timestamp"], utc=True)
        df["minute"] = (df["time"] - t0).dt.total_seconds() / 60
        return df

    data["pods"] = optional("pods.csv")
    data["nodes"] = optional("nodes.csv")
    data["vm"] = optional("vm.csv")
    stats = run / "locust_stats.csv"
    data["stats"] = pd.read_csv(stats) if stats.exists() else None
    return data


def plateaus(hist: pd.DataFrame, min_seconds: float = 60, warmup: float = 0.25) -> list[tuple]:
    """Segments of constant user count, as (users, start, end) in minutes.
    The first `warmup` fraction of each segment is dropped (ramp-up, pods starting)."""
    segments, start = [], 0
    users = hist["User Count"].tolist()
    minutes = hist["minute"].tolist()
    for i in range(1, len(users) + 1):
        if i == len(users) or users[i] != users[start]:
            s, e = minutes[start], minutes[i - 1]
            if users[start] > 0 and (e - s) * 60 >= min_seconds:
                segments.append((int(users[start]), s + (e - s) * warmup, e))
            start = i
    return segments


def cpu_pct(p: pd.DataFrame) -> pd.Series:
    """CPU of a service as % of its pods' CPU request, the HPA's metric.

    Taken from the HPA when there is one; with fixed replicas (no HPA) it is
    computed from the measured pod CPU in the same way."""
    hpa = pd.to_numeric(p["hpa_cpu_utilization"], errors="coerce")
    pods = pd.to_numeric(p["pods_measured"], errors="coerce").where(lambda n: n > 0)
    measured = pd.to_numeric(p["cpu_millicores"], errors="coerce") / pods / POD_CPU_REQUEST_M * 100
    return hpa.fillna(measured)


def memory_per_pod(p: pd.DataFrame) -> pd.Series:
    """Average memory of one pod of a service (MiB)."""
    pods = pd.to_numeric(p["pods_measured"], errors="coerce").where(lambda n: n > 0)
    return pd.to_numeric(p["memory_mib"], errors="coerce") / pods


def window(df, start, end):
    return df[(df["minute"] >= start) & (df["minute"] <= end)] if df is not None else None


def step_table(data: dict) -> pd.DataFrame:
    hist = data["history"]
    rows = []
    for users, s, e in plateaus(hist):
        h = window(hist, s, e)
        row = {
            "users": users,
            "minutes": round(e - s, 1),
            "rps": round(h["Requests/s"].mean(), 1),
            "ok_rps": round(h["ok_rps"].mean(), 1),
            "p50_ms": round(h["50%"].median(), 0),
            "p95_ms": round(h["95%"].median(), 0),
            "p99_ms": round(h["99%"].median(), 0),
            "error_pct": round(h["Failures/s"].sum() / max(h["Requests/s"].sum(), 1e-9) * 100, 2),
        }
        pods = window(data["pods"], s, e)
        if pods is not None and len(pods):
            for svc in SERVICES:
                p = pods[pods["deployment"] == svc]
                if len(p):
                    row[f"{short(svc)}_replicas"] = round(p["replicas"].mean(), 1)
                    row[f"{short(svc)}_cpu_pct"] = round(cpu_pct(p).mean(), 0)
                    row[f"{short(svc)}_mem_mib_per_pod"] = round(memory_per_pod(p).mean(), 0)
        nodes = window(data["nodes"], s, e)
        if nodes is not None and len(nodes):
            row["nodes"] = int(nodes["nodes"].max())
            row["node_cpu_pct"] = round(pd.to_numeric(nodes["node_cpu_percent_avg"], errors="coerce").mean(), 1)
            row["node_mem_pct"] = round(pd.to_numeric(nodes["node_memory_percent_avg"], errors="coerce").mean(), 1)
        vm = window(data["vm"], s, e)
        if vm is not None and len(vm):
            row["db_vm_cpu_pct"] = round(vm["cpu_percent"].mean(), 1)
            if "memory_percent" in vm:
                row["db_vm_mem_pct"] = round(pd.to_numeric(vm["memory_percent"], errors="coerce").mean(), 1)
        rows.append(row)
    return pd.DataFrame(rows)


# ---------------------------------------------------------------- charts

def timeline(data: dict, out: Path) -> None:
    hist, pods, nodes, vm = data["history"], data["pods"], data["nodes"], data["vm"]
    panels = ["users", "rps", "latency", "errors"]
    if pods is not None:
        panels += ["replicas", "cpu", "memory"]
    if nodes is not None:
        panels += ["nodes", "node_usage"]
    if vm is not None:
        panels.append("vm")

    fig, axes = plt.subplots(len(panels), 1, sharex=True, figsize=(8, 1.7 * len(panels) + 0.6))
    for ax, panel in zip(axes, panels):
        if panel == "users":
            ax.step(hist["minute"], hist["User Count"], where="post", color=SERIES[0])
            ax.set_title("Simulated users")
        elif panel == "rps":
            ax.plot(hist["minute"], hist["Requests/s"], color=SERIES[0], label="all")
            ax.plot(hist["minute"], hist["ok_rps"], color=SERIES[2], label="successful")
            ax.set_title("Throughput (requests/s)")
            legend_top(ax, 2)
        elif panel == "latency":
            for col, name, color in (("50%", "median", SERIES[0]), ("95%", "95th percentile", SERIES[1])):
                ax.plot(hist["minute"], hist[col], color=color, label=name)
            ax.set_title("Response time (ms, last 10 s)")
            legend_top(ax, 2)
            ax.set_ylim(bottom=0)
        elif panel == "errors":
            ax.plot(hist["minute"], hist["error_pct"], color=SERIES[7])
            ax.set_title("Error rate (% of requests)")
            ax.set_ylim(0, max(1.0, hist["error_pct"].max() * 1.2))
        elif panel == "replicas":
            for svc in SERVICES:
                p = pods[pods["deployment"] == svc]
                if len(p):
                    ax.step(p["minute"], p["replicas"], where="post", color=SERVICE_COLORS[svc], label=short(svc))
            ax.set_title("Pod replicas per service (HPA)")
            legend_top(ax, 4)
            ax.set_ylim(0, max(pods["replicas"].max() + 1, 2))
            ax.yaxis.get_major_locator().set_params(integer=True)
        elif panel == "cpu":
            for svc in SERVICES:
                p = pods[pods["deployment"] == svc]
                if len(p):
                    ax.plot(p["minute"], cpu_pct(p), color=SERVICE_COLORS[svc], label=short(svc))
            target = pd.to_numeric(pods["hpa_target"], errors="coerce").dropna()
            if len(target):
                ax.axhline(target.iloc[0], color=TEXT_2, linestyle="--", linewidth=1)
                ax.annotate(f"HPA target {target.iloc[0]:.0f}%", (1, target.iloc[0]), xytext=(0, 3),
                            xycoords=("axes fraction", "data"), textcoords="offset points",
                            ha="right", fontsize=8, color=TEXT_2)
            ax.set_title("CPU per pod (% of CPU request)")
            legend_top(ax, 4)
            ax.set_ylim(bottom=0)
        elif panel == "memory":
            for svc in SERVICES:
                p = pods[pods["deployment"] == svc]
                if len(p):
                    ax.plot(p["minute"], memory_per_pod(p), color=SERVICE_COLORS[svc], label=short(svc))
            ax.axhline(POD_MEMORY_LIMIT_MIB, color=TEXT_2, linestyle="--", linewidth=1)
            ax.annotate(f"pod limit {POD_MEMORY_LIMIT_MIB} MiB", (1, POD_MEMORY_LIMIT_MIB), xytext=(0, 3),
                        xycoords=("axes fraction", "data"), textcoords="offset points",
                        ha="right", fontsize=8, color=TEXT_2)
            ax.set_title("Memory per pod (MiB)")
            legend_top(ax, 4)
            ax.set_ylim(0, POD_MEMORY_LIMIT_MIB * 1.15)
        elif panel == "node_usage":
            for col, name, color in (("node_cpu_percent_avg", "CPU", SERIES[0]),
                                     ("node_memory_percent_avg", "memory", SERIES[1])):
                ax.plot(nodes["minute"], pd.to_numeric(nodes[col], errors="coerce"), color=color, label=name)
            ax.set_title("GKE node usage (%, average over nodes)")
            legend_top(ax, 2)
            ax.set_ylim(0, 100)
        elif panel == "nodes":
            ax.step(nodes["minute"], nodes["nodes"], where="post", color=SERIES[6])
            ax.set_title("GKE nodes (cluster autoscaler)")
            ax.set_ylim(0, max(nodes["nodes"].max() + 1, 1))
            ax.yaxis.get_major_locator().set_params(integer=True)
        elif panel == "vm":
            ax.plot(vm["minute"], vm["cpu_percent"], color=SERIES[0], label="CPU")
            if "memory_percent" in vm and vm["memory_percent"].notna().any():
                ax.plot(vm["minute"], vm["memory_percent"], color=SERIES[1], label="memory")
                legend_top(ax, 2)
            ax.set_title("Database VM usage (%)")
            ax.set_ylim(0, max(100, vm["cpu_percent"].max() * 1.1))  # shared-core VMs burst above 100 %

    axes[-1].set_xlabel("minutes since start of test")
    fig.tight_layout()
    fig.savefig(out, bbox_inches="tight")
    plt.close(fig)


def endpoints(data: dict, out: Path) -> None:
    stats = data["stats"]
    if stats is None:
        return
    df = stats[stats["Name"] != "Aggregated"].copy()
    df["label"] = df["Type"] + " " + df["Name"]
    df = df.sort_values("95%")
    fig, ax = plt.subplots(figsize=(8, 0.32 * len(df) + 1.2))
    y = range(len(df))
    ax.barh([i + 0.2 for i in y], df["50%"], height=0.36, color=SERIES[0], label="median")
    ax.barh([i - 0.2 for i in y], df["95%"], height=0.36, color=SERIES[1], label="95th percentile")
    ax.set_yticks(list(y), df["label"], fontsize=8)
    ax.grid(axis="x")
    ax.grid(axis="y", visible=False)
    ax.set_xlabel("response time (ms)")
    ax.set_title("Response time per endpoint (whole run)")
    ax.legend(loc="lower right")
    fig.tight_layout()
    fig.savefig(out, bbox_inches="tight")
    plt.close(fig)


def compare(runs: list[dict], labels: list[str], out: Path) -> pd.DataFrame:
    tables = []
    for data, label in zip(runs, labels):
        t = step_table(data)
        if t.empty:
            print(f"warning: {label}: no load level lasted at least 60 s, run left out")
            continue
        t.insert(0, "run", label)
        tables.append(t)
    if not tables:
        raise SystemExit("nothing to compare")
    table = pd.concat(tables, ignore_index=True)

    levels = sorted(table["users"].unique())
    # Step runs revisit levels (e.g. the cool-down): one point per level.
    per_run = [(label, t.groupby("users", as_index=False).mean(numeric_only=True))
               for label, t in table.groupby("run", sort=False)]

    # All requests: what Locust measured, failed requests included.
    panels = (("p95_ms", "95th percentile response time (ms)"),
              ("rps", "Throughput (requests/s)"),
              ("error_pct", "Error rate (%)"))
    _compare_chart(per_run, levels, panels, table["error_pct"].max(), out / "compare.png",
                   "All requests (failed ones included)")

    # Successful requests: the throughput users actually got. p95 is left out
    # where too many requests failed, because fast failures distort it.
    masked = []
    for label, t in per_run:
        t = t.copy()
        t["p95_ok_ms"] = t["p95_ms"].where(t["error_pct"] <= P95_MAX_ERROR_PCT)
        masked.append((label, t))
    panels = (("p95_ok_ms", f"95th percentile response time (ms),\nonly levels with \u2264{P95_MAX_ERROR_PCT:g} % errors"),
              ("ok_rps", "Successful requests/s"),
              ("error_pct", "Error rate (%)"))
    _compare_chart(masked, levels, panels, table["error_pct"].max(), out / "compare-success.png",
                   "Successful requests")
    return table


def _compare_chart(per_run, levels, panels, max_error, path: Path, title: str) -> None:
    fig, axes = plt.subplots(1, len(panels), figsize=(11, 3.6))
    for (label, t), color in zip(per_run, SERIES):
        for ax, (col, _) in zip(axes, panels):
            ax.plot(t["users"], t[col], marker="o", markersize=5, color=color, label=label)
    for ax, (col, name) in zip(axes, panels):
        ax.set_title(name)
        ax.set_xlabel("simulated users")
        ax.set_xticks(levels)
        ax.set_ylim(bottom=0)
        if col == "error_pct":
            ax.set_ylim(0, max(1.0, max_error * 1.2))
    handles, names = axes[0].get_legend_handles_labels()
    fig.legend(handles, names, loc="upper right", ncols=len(names), bbox_to_anchor=(1, 1.06))
    fig.suptitle(title, x=0.01, y=1.04, ha="left", fontsize=11, fontweight="bold")
    fig.tight_layout()
    fig.savefig(path, bbox_inches="tight")
    plt.close(fig)


# ---------------------------------------------------------------- main

def write_table(df: pd.DataFrame, base: Path) -> None:
    df.to_csv(base.with_suffix(".csv"), index=False)
    base.with_suffix(".md").write_text(df.to_markdown(index=False) if _has_tabulate() else df.to_string(index=False))


def _has_tabulate() -> bool:
    try:
        import tabulate  # noqa: F401
        return True
    except ImportError:
        return False


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    r = sub.add_parser("run", help="analyse one run")
    r.add_argument("run_dir")
    c = sub.add_parser("compare", help="compare several runs")
    c.add_argument("run_dirs", nargs="+")
    c.add_argument("--labels", nargs="+")
    c.add_argument("--out", required=True)
    args = p.parse_args()

    if args.cmd == "run":
        data = load_run(Path(args.run_dir))
        charts = Path(args.run_dir) / "charts"
        charts.mkdir(exist_ok=True)
        timeline(data, charts / "timeline.png")
        endpoints(data, charts / "endpoints.png")
        table = step_table(data)
        write_table(table, Path(args.run_dir) / "steps")
        print(table.to_string(index=False))
        print(f"\nCharts in {charts}/, table in {args.run_dir}/steps.csv and steps.md")
    else:
        labels = args.labels or [Path(d).name for d in args.run_dirs]
        if len(labels) != len(args.run_dirs):
            p.error("one label per run directory")
        out = Path(args.out)
        out.mkdir(parents=True, exist_ok=True)
        table = compare([load_run(Path(d)) for d in args.run_dirs], labels, out)
        write_table(table, out / "compare")
        print(table.to_string(index=False))
        print(f"\nCharts in {out}/compare.png and {out}/compare-success.png")


if __name__ == "__main__":
    main()
