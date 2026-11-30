resource "google_compute_network" "main" {
  name                    = "kitapp-vpc"
  auto_create_subnetworks = false

  depends_on = [google_project_service.services]
}

resource "google_compute_subnetwork" "main" {
  name          = "kitapp-subnet"
  region        = var.region
  network       = google_compute_network.main.id
  ip_cidr_range = local.subnet_cidr

  # Private nodes and the VM reach Google APIs (Artifact Registry, Pub/Sub,
  # Cloud Storage) without external IPs.
  private_ip_google_access = true

  secondary_ip_range {
    range_name    = "pods"
    ip_cidr_range = local.pods_cidr
  }

  secondary_ip_range {
    range_name    = "services"
    ip_cidr_range = local.services_cidr
  }
}

# Outbound internet access for machines without external IPs
# (package installation on the VM, public images on the nodes).
resource "google_compute_router" "main" {
  name    = "kitapp-router"
  region  = var.region
  network = google_compute_network.main.id
}

resource "google_compute_router_nat" "main" {
  name                               = "kitapp-nat"
  router                             = google_compute_router.main.name
  region                             = var.region
  nat_ip_allocate_option             = "AUTO_ONLY"
  source_subnetwork_ip_ranges_to_nat = "ALL_SUBNETWORKS_ALL_IP_RANGES"

  log_config {
    enable = false
    filter = "ERRORS_ONLY"
  }
}

# PostgreSQL and Redis are reachable only from the GKE nodes and pods.
resource "google_compute_firewall" "db_from_gke" {
  name      = "kitapp-allow-db-from-gke"
  network   = google_compute_network.main.id
  direction = "INGRESS"

  source_ranges = [local.subnet_cidr, local.pods_cidr]
  target_tags   = ["kitapp-db"]

  allow {
    protocol = "tcp"
    ports    = ["5432", "6379"]
  }
}

# SSH to the VMs only through Identity-Aware Proxy (gcloud compute ssh --tunnel-through-iap).
resource "google_compute_firewall" "iap_ssh" {
  name      = "kitapp-allow-iap-ssh"
  network   = google_compute_network.main.id
  direction = "INGRESS"

  source_ranges = ["35.235.240.0/20"]
  target_tags   = ["kitapp-db", "kitapp-loadgen"]

  allow {
    protocol = "tcp"
    ports    = ["22"]
  }
}

# Static IP for the GKE Ingress (HTTP load balancer).
resource "google_compute_global_address" "ingress" {
  name = "kitapp-ingress-ip"

  depends_on = [google_project_service.services]
}
