resource "google_service_account" "gke_nodes" {
  account_id   = "kitapp-gke-nodes"
  display_name = "Kitapp GKE nodes"

  depends_on = [google_project_service.services]
}

resource "google_project_iam_member" "gke_nodes" {
  for_each = toset([
    "roles/container.defaultNodeServiceAccount", # logging, monitoring, metadata
    "roles/artifactregistry.reader",             # pull service images
  ])

  project = var.project_id
  role    = each.value
  member  = "serviceAccount:${google_service_account.gke_nodes.email}"
}

# Zonal cluster: its management fee is covered by the GKE free tier.
resource "google_container_cluster" "main" {
  name     = "kitapp-gke"
  location = var.zone

  network         = google_compute_network.main.id
  subnetwork      = google_compute_subnetwork.main.id
  networking_mode = "VPC_NATIVE"

  # The node pool is managed separately below.
  remove_default_node_pool = true
  initial_node_count       = 1

  # Allow `terraform destroy` between work sessions.
  deletion_protection = false

  ip_allocation_policy {
    cluster_secondary_range_name  = "pods"
    services_secondary_range_name = "services"
  }

  # Nodes have no external IPs; the control plane stays reachable for kubectl.
  private_cluster_config {
    enable_private_nodes    = true
    enable_private_endpoint = false
  }

  # Pods authenticate to Pub/Sub as a Google service account.
  workload_identity_config {
    workload_pool = "${var.project_id}.svc.id.goog"
  }

  release_channel {
    channel = "REGULAR"
  }

  addons_config {
    http_load_balancing {
      disabled = false
    }
    horizontal_pod_autoscaling {
      disabled = false
    }
  }

  # Per-namespace cost data for the report.
  cost_management_config {
    enabled = true
  }

  depends_on = [google_compute_router_nat.main]
}

resource "google_container_node_pool" "main" {
  name     = "main-pool"
  cluster  = google_container_cluster.main.id
  location = var.zone

  initial_node_count = var.node_min_count

  autoscaling {
    min_node_count = var.node_min_count
    max_node_count = var.node_max_count
  }

  management {
    auto_repair  = true
    auto_upgrade = true
  }

  node_config {
    machine_type = var.node_machine_type
    disk_size_gb = var.node_disk_size_gb
    disk_type    = "pd-balanced"
    spot         = var.node_spot

    service_account = google_service_account.gke_nodes.email
    oauth_scopes    = ["https://www.googleapis.com/auth/cloud-platform"]

    workload_metadata_config {
      mode = "GKE_METADATA"
    }

    labels = {
      app = "kitapp"
    }
  }

  lifecycle {
    ignore_changes = [initial_node_count]
  }

  depends_on = [google_project_iam_member.gke_nodes]
}
