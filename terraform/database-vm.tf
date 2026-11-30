resource "random_password" "db" {
  length  = 32
  special = false
}

resource "random_password" "redis" {
  length  = 32
  special = false
}

resource "google_compute_address" "db_internal" {
  name         = "kitapp-db-internal-ip"
  region       = var.region
  subnetwork   = google_compute_subnetwork.main.id
  address_type = "INTERNAL"
  address      = local.db_internal_ip
}

# PostgreSQL 16 + Redis on one Compute Engine VM, private IP only.
resource "google_compute_instance" "db" {
  name         = "kitapp-db"
  machine_type = var.db_machine_type
  zone         = var.zone
  tags         = ["kitapp-db"]

  # Lets `gcloud compute instances stop/start` be used between work sessions.
  desired_status            = "RUNNING"
  allow_stopping_for_update = true

  boot_disk {
    initialize_params {
      image = "debian-cloud/debian-12"
      size  = local.db_disk_size_gb
      type  = "pd-balanced"
    }
  }

  network_interface {
    subnetwork = google_compute_subnetwork.main.id
    network_ip = google_compute_address.db_internal.address
    # No access_config block: no external IP. Outbound traffic goes through Cloud NAT.
  }

  service_account {
    email  = google_service_account.sa["vm"].email
    scopes = ["cloud-platform"]
  }

  shielded_instance_config {
    enable_secure_boot = true
  }

  metadata = {
    enable-oslogin = "TRUE"
    startup-script = templatefile("${path.module}/templates/db-startup.sh.tftpl", {
      db_name         = local.db_name
      db_user         = local.db_user
      db_password     = random_password.db.result
      redis_password  = random_password.redis.result
      max_connections = local.db_max_connections
      allowed_cidrs   = [local.subnet_cidr, local.pods_cidr]
    })
  }

  depends_on = [
    google_compute_router_nat.main,
    google_project_iam_member.roles,
  ]
}

# JWT signing key shared by all backend services (stored in the Kubernetes Secret).
resource "random_password" "jwt" {
  length  = 64
  special = false
}
