#!/usr/bin/env python3
"""Downloads CPU and memory usage of the database VM from Cloud Monitoring.

The VM runs outside Kubernetes, so the metrics recorder cannot see it. Compute
Engine reports CPU every 60 s; memory comes from the Ops Agent installed by the
startup script. Metrics appear with a delay of up to ~4 minutes, so run this
a few minutes after the test has finished.

  python fetch_vm_metrics.py --project <id> --start 2026-12-01T10:00:00Z \
                             --end 2026-12-01T11:00:00Z --out results/step/vm.csv

Authentication: the access token of the active gcloud account.
"""

import argparse
import csv
import subprocess
from collections import defaultdict

import requests

METRICS = {
    "cpu_percent": ('metric.type="compute.googleapis.com/instance/cpu/utilization" '
                    'AND metric.labels.instance_name="{vm}"', 100.0),
    "memory_percent": ('metric.type="agent.googleapis.com/memory/percent_used" '
                       'AND metric.labels.state="used" AND resource.labels.instance_id="{instance_id}"', 1.0),
}


def gcloud(*args: str) -> str:
    return subprocess.run(["gcloud", *args], capture_output=True, text=True, check=True).stdout.strip()


def fetch(project: str, flt: str, start: str, end: str, token: str) -> dict:
    """Returns {timestamp: value} averaged per minute."""
    params = {
        "filter": flt,
        "interval.startTime": start,
        "interval.endTime": end,
        "aggregation.alignmentPeriod": "60s",
        "aggregation.perSeriesAligner": "ALIGN_MEAN",
    }
    url = f"https://monitoring.googleapis.com/v3/projects/{project}/timeSeries"
    values = {}
    while True:
        resp = requests.get(url, params=params, headers={"Authorization": f"Bearer {token}"}, timeout=30)
        resp.raise_for_status()
        body = resp.json()
        for series in body.get("timeSeries", []):
            for point in series.get("points", []):
                values[point["interval"]["endTime"]] = point["value"].get("doubleValue")
        if not body.get("nextPageToken"):
            return values
        params["pageToken"] = body["nextPageToken"]


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--project", required=True)
    p.add_argument("--zone", default="us-central1-a")
    p.add_argument("--vm", default="kitapp-db")
    p.add_argument("--start", required=True, help="RFC 3339, e.g. 2026-12-01T10:00:00Z")
    p.add_argument("--end", required=True)
    p.add_argument("--out", required=True)
    args = p.parse_args()

    token = gcloud("auth", "print-access-token")
    instance_id = gcloud("compute", "instances", "describe", args.vm, "--zone", args.zone,
                         "--project", args.project, "--format=value(id)")

    rows = defaultdict(dict)
    for column, (flt, scale) in METRICS.items():
        series = fetch(args.project, flt.format(vm=args.vm, instance_id=instance_id), args.start, args.end, token)
        for ts, value in series.items():
            rows[ts][column] = None if value is None else round(value * scale, 2)
        print(f"{column}: {len(series)} points")

    with open(args.out, "w", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=["timestamp", *METRICS])
        writer.writeheader()
        for ts in sorted(rows):
            writer.writerow({"timestamp": ts, **rows[ts]})
    print(f"Written to {args.out}")


if __name__ == "__main__":
    main()
