# Experiment results

Raw data, charts and tables of the load tests in the report. Each run folder is
what `make results` downloads from the load-generator VM (see `scripts/experiments.sh`):

| File | Content |
|---|---|
| `locust_stats_history.csv`, `locust_stats.csv`, `locust_failures.csv`, `locust.log` | Locust output |
| `pods.csv`, `nodes.csv` | replicas, CPU, memory per service and GKE nodes every 15 s |
| `vm.csv` | database VM CPU and memory (Cloud Monitoring) |
| `restarts.csv` | fixed-replica runs: pods restarted by the liveness probe (Kubernetes events from Cloud Logging) |
| `config.txt`, `start`, `end`, `scaling.log` | what was tested and when |
| `charts/timeline.png`, `charts/endpoints.png`, `steps.csv`, `steps.md` | produced by `locust/analyze.py run` |

`compare/` holds the comparison of the HPA and fixed-replica runs
(`locust/analyze.py compare`): `compare.png` counts all requests,
`compare-success.png` only successful ones.

All runs use the step load profile (`locust/shapes.py`): 50, 100, 200, 300 and
400 users for 5 minutes each, then 20 users for 10 minutes; 500 seeded student
accounts; load generated from an e2-standard-4 VM in the same zone through the
public load balancer. GKE: e2-standard-2 nodes, 3-4 with the cluster autoscaler;
HPA 1-5 replicas per service at 60 % CPU.

| Folder | Database VM | Runs | Notes |
|---|---|---|---|
| `exp1-db-e2-medium/` | e2-medium (2 shared vCPU, 4 GB) | `hpa-step` (HPA), `fixed1-step` (1 replica per service) | The HPA run started cold (first run after deploy). |
| `exp2-db-e2-standard-4/` | e2-standard-4 (4 vCPU, 16 GB) | `hpa-step-db4`, `fixed1-step-db4` | A 3-minute warm-up at 50 users (`warmup-db4`) ran first. |

To redraw the charts of a run: `python locust/analyze.py run <folder>`; the comparison:
`python locust/analyze.py compare <hpa folder> <fixed folder> --labels HPA Fixed --out <folder>/compare`.
