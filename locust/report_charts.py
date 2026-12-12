#!/usr/bin/env python3
"""Draws the charts of the final report from the raw data in results/.

  python locust/report_charts.py        -> docs/charts/*.png

Uses the loading, step table and style of analyze.py.
"""

from pathlib import Path

import pandas as pd

import analyze as an
from analyze import SERIES, plt

RESULTS = Path(__file__).parent / "results"
OUT = Path(__file__).parent.parent / "docs" / "charts"
EXP1 = RESULTS / "exp1-db-e2-medium"
EXP2 = RESULTS / "exp2-db-e2-standard-4"
LEVELS = [50, 100, 200, 300, 400]
HPA, FIXED = SERIES[0], SERIES[1]


def save(fig, name):
    fig.tight_layout()
    fig.savefig(OUT / name, bbox_inches="tight")
    plt.close(fig)


def comparison(runs):
    """p95, successful throughput and errors per load level, both experiments."""
    fig, axes = plt.subplots(2, 3, figsize=(10, 5.4), sharex=True, sharey="col")
    rows = (("Exp. 1 (e2-medium)", "exp1"), ("Exp. 2 (e2-standard-4)", "exp2"))
    for row, (title, exp) in zip(axes, rows):
        for label, key, color in (("HPA", "hpa", HPA), ("1 fixed replica", "fixed", FIXED)):
            t = an.step_table(runs[exp, key])
            t = t[t["users"].isin(LEVELS)]
            # p95 is left out where many requests fail fast (see analyze.py)
            p95 = t["p95_ms"].where(t["error_pct"] <= an.P95_MAX_ERROR_PCT) / 1000
            for ax, values in zip(row, (p95, t["ok_rps"], t["error_pct"])):
                ax.plot(t["users"], values, marker="o", markersize=5, color=color, label=label)
        for ax, name in zip(row, ("p95 (s)", "successful req/s", "errors (%)")):
            ax.set_title(f"{title}: {name}", fontsize=9)
            ax.set_xticks(LEVELS)
    for ax in axes[1]:  # the y axes are shared: set the limits after all lines are drawn
        ax.set_ylim(bottom=0)
        ax.set_xlabel("simulated users")
    axes[0][0].legend(loc="upper left")
    save(fig, "comparison.png")


def hpa_timeline(data):
    hist, pods, vm = data["history"], data["pods"], data["vm"]
    fig, axes = plt.subplots(4, 1, sharex=True, figsize=(8, 6.6))
    axes[0].step(hist["minute"], hist["User Count"], where="post", color=an.TEXT_2, label="users")
    axes[0].plot(hist["minute"], hist["ok_rps"], color=SERIES[2], label="successful requests/s")
    axes[0].set_title("Load and throughput")
    an.legend_top(axes[0], 2)
    for svc in an.SERVICES:
        p = pods[pods["deployment"] == svc]
        axes[1].step(p["minute"], p["ready_replicas"], where="post", color=an.SERVICE_COLORS[svc], label=an.short(svc))
    axes[1].set_title("Ready pods per service")
    axes[1].set_ylim(0, 5.5)
    an.legend_top(axes[1], 4)
    for col, label, color in (("50%", "median", HPA), ("95%", "p95", FIXED)):
        axes[2].plot(hist["minute"], hist[col] / 1000, color=color, label=label)
    axes[2].set_title("Response time (s)")
    axes[2].set_ylim(bottom=0)
    an.legend_top(axes[2], 2)
    axes[3].plot(vm["minute"], vm["cpu_percent"], color=HPA)
    axes[3].set_title("Database VM CPU (%)")
    axes[3].set_ylim(0, 110)
    axes[3].set_xlabel("minutes since start of test")
    save(fig, "hpa-timeline.png")


def fixed_restarts(data):
    hist, pods = data["history"], data["pods"]
    restarts = pd.read_csv(data["run"] / "restarts.csv")
    minutes = (pd.to_datetime(restarts["timestamp"], utc=True) - data["t0"]).dt.total_seconds() / 60
    content = pods[pods["deployment"] == "content-service"]
    fig, axes = plt.subplots(2, 1, sharex=True, figsize=(8, 3.8))
    axes[0].plot(hist["minute"], hist["ok_rps"], color=SERIES[2], label="successful")
    axes[0].plot(hist["minute"], hist["Failures/s"], color=SERIES[7], label="failed")
    axes[0].set_title("Requests/s")
    an.legend_top(axes[0], 2)
    cpu = pd.to_numeric(content["cpu_millicores"], errors="coerce")
    axes[1].plot(content["minute"], cpu, color=SERIES[1])
    axes[1].axhline(1000, color=an.TEXT_2, linestyle="--", linewidth=1)
    axes[1].set_title("content-service CPU (millicores), pod limit = 1000")
    axes[1].set_ylim(0, 1150)
    axes[1].set_xlabel("minutes since start of test (dotted lines: restarts by the liveness probe)")
    for ax in axes:
        for m in minutes:
            ax.axvline(m, color=an.TEXT, linestyle=":", linewidth=1.2)
    save(fig, "fixed-restarts.png")


def database(runs):
    """The same HPA run on the two database machine types."""
    fig, axes = plt.subplots(1, 2, figsize=(10, 2.9), sharex=True)
    for exp, label, color in (("exp1", "e2-medium", SERIES[6]), ("exp2", "e2-standard-4", SERIES[2])):
        d = runs[exp, "hpa"]
        axes[0].plot(d["vm"]["minute"], d["vm"]["cpu_percent"], color=color, label=label)
        axes[1].plot(d["history"]["minute"], d["history"]["ok_rps"], color=color, label=label)
    axes[0].set_title("Database VM CPU (%)")
    axes[1].set_title("Successful requests/s")
    for ax in axes:
        ax.set_xlabel("minutes since start of test")
        ax.set_ylim(bottom=0)
        an.legend_top(ax, 2)
    save(fig, "database.png")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    runs = {
        ("exp1", "hpa"): an.load_run(EXP1 / "hpa-step"),
        ("exp1", "fixed"): an.load_run(EXP1 / "fixed1-step"),
        ("exp2", "hpa"): an.load_run(EXP2 / "hpa-step-db4"),
        ("exp2", "fixed"): an.load_run(EXP2 / "fixed1-step-db4"),
    }
    comparison(runs)
    hpa_timeline(runs["exp2", "hpa"])
    fixed_restarts(runs["exp2", "fixed"])
    database(runs)
    print(f"Charts in {OUT}/")


if __name__ == "__main__":
    main()
