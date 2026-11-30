# Load generator for the experiments (optional, disabled by default).
#
# Not part of the application: it only runs Locust. It sits in the same region
# but outside the cluster and reaches the application through the public load
# balancer, like real users, so that the measurements are not distorted by a
# home internet connection or by sharing CPU with the pods under test.
#
#   terraform apply -var locust_vm_enabled=true    # before the experiments
#   terraform apply                                # remove it afterwards

resource "google_service_account" "locust_vm" {
  count = var.locust_vm_enabled ? 1 : 0

  account_id   = "kitapp-locust-vm"
  display_name = "Kitapp load generator"

  depends_on = [google_project_service.services]
}

resource "google_project_iam_member" "locust_vm" {
  for_each = var.locust_vm_enabled ? toset(["roles/logging.logWriter", "roles/monitoring.metricWriter"]) : toset([])

  project = var.project_id
  role    = each.value
  member  = "serviceAccount:${google_service_account.locust_vm[0].email}"
}

resource "google_compute_instance" "locust" {
  count = var.locust_vm_enabled ? 1 : 0

  name         = "kitapp-locust"
  machine_type = var.locust_machine_type
  zone         = var.zone
  tags         = ["kitapp-loadgen"]

  boot_disk {
    initialize_params {
      image = "debian-cloud/debian-12"
      size  = 20
      type  = "pd-balanced"
    }
  }

  network_interface {
    subnetwork = google_compute_subnetwork.main.id
    # Own external IP: hundreds of concurrent connections to the load balancer
    # would exhaust the Cloud NAT ports allocated per VM.
    access_config {}
  }

  service_account {
    email  = google_service_account.locust_vm[0].email
    scopes = ["cloud-platform"]
  }

  shielded_instance_config {
    enable_secure_boot = true
  }

  metadata = {
    enable-oslogin = "TRUE"
    startup-script = <<-EOT
      #!/bin/bash
      set -euo pipefail
      [ -x /opt/locust/bin/locust ] && exit 0
      export DEBIAN_FRONTEND=noninteractive
      apt-get update
      apt-get install -y python3-venv
      python3 -m venv /opt/locust
      /opt/locust/bin/pip install --quiet "locust>=2.32" "requests>=2.31"
      # Locust keeps one connection per simulated user
      echo "* soft nofile 65535" >  /etc/security/limits.d/locust.conf
      echo "* hard nofile 65535" >> /etc/security/limits.d/locust.conf
      echo "locust installed"
    EOT
  }

  depends_on = [google_project_iam_member.locust_vm]
}
