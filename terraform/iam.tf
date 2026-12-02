# Service accounts and permissions, in one place.
#
#   account     used by                                   needs
#   gke_nodes   GKE nodes                                 logs/metrics, pull images
#   backend     backend pods (Workload Identity)          publish email jobs, media bucket
#   build       Cloud Build: service images + function    run builds, push images, read source
#   function    email-sender (runtime and its trigger)    receive events, invoke the function
#   vm          database VM                               write logs and metrics (Ops Agent)
#   loadgen     load-generator VM                         switch scaling, read pod/node metrics
#
# A dedicated build account is needed because the organization policy
# iam.automaticIamGrantsForDefaultServiceAccounts leaves the default Compute
# Engine account, which Cloud Build would otherwise use, without roles.

locals {
  service_accounts = {
    gke_nodes = { id = "kitapp-gke-nodes", name = "Kitapp GKE nodes" }
    backend   = { id = "kitapp-backend", name = "Kitapp backend pods" }
    build     = { id = "kitapp-build", name = "Kitapp builds" }
    function  = { id = "kitapp-function", name = "Kitapp email-sender function" }
    vm        = { id = "kitapp-vm", name = "Kitapp VMs" }
    loadgen   = { id = "kitapp-loadgen", name = "Kitapp load generator" }
  }

  project_roles = {
    gke_nodes = [
      "roles/container.defaultNodeServiceAccount",
      "roles/artifactregistry.reader",
    ]
    build = [
      "roles/cloudbuild.builds.builder",
      "roles/artifactregistry.writer",
      "roles/logging.logWriter",
      "roles/storage.objectViewer",
    ]
    function = [
      "roles/run.invoker",
      "roles/eventarc.eventReceiver",
    ]
    vm = [
      "roles/logging.logWriter",
      "roles/monitoring.metricWriter",
    ]
    # The experiments run on the VM: kubectl scale, HPAs, kubectl top.
    loadgen = [
      "roles/container.developer",
    ]
  }

  project_bindings = merge([
    for sa, roles in local.project_roles : { for role in roles : "${sa} ${role}" => { sa = sa, role = role } }
  ]...)
}

resource "google_service_account" "sa" {
  for_each = local.service_accounts

  account_id   = each.value.id
  display_name = each.value.name

  depends_on = [google_project_service.services]
}

resource "google_project_iam_member" "roles" {
  for_each = local.project_bindings

  project = var.project_id
  role    = each.value.role
  member  = "serviceAccount:${google_service_account.sa[each.value.sa].email}"
}

# ---- Resource-level permissions of the backend ----

resource "google_pubsub_topic_iam_member" "backend_publisher" {
  topic  = google_pubsub_topic.email_jobs.id
  role   = "roles/pubsub.publisher"
  member = "serviceAccount:${google_service_account.sa["backend"].email}"
}

resource "google_storage_bucket_iam_member" "backend_media" {
  bucket = google_storage_bucket.media.name
  role   = "roles/storage.objectAdmin"
  member = "serviceAccount:${google_service_account.sa["backend"].email}"
}

# The Kubernetes service account kitapp/kitapp-backend acts as the backend account.
resource "google_service_account_iam_member" "backend_workload_identity" {
  service_account_id = google_service_account.sa["backend"].name
  role               = "roles/iam.workloadIdentityUser"
  member             = "serviceAccount:${var.project_id}.svc.id.goog[${local.k8s_namespace}/${local.k8s_backend_service_account}]"

  # The workload identity pool is created together with the cluster.
  depends_on = [google_container_cluster.main]
}

# The gke_nodes and backend accounts keep their existing resources.
moved {
  from = google_service_account.gke_nodes
  to   = google_service_account.sa["gke_nodes"]
}

moved {
  from = google_service_account.backend
  to   = google_service_account.sa["backend"]
}

moved {
  from = google_project_iam_member.gke_nodes["roles/container.defaultNodeServiceAccount"]
  to   = google_project_iam_member.roles["gke_nodes roles/container.defaultNodeServiceAccount"]
}

moved {
  from = google_project_iam_member.gke_nodes["roles/artifactregistry.reader"]
  to   = google_project_iam_member.roles["gke_nodes roles/artifactregistry.reader"]
}
