# Load generator for the experiments (optional, disabled by default).
#
# Not part of the application: it runs the experiments (Locust, switching
# between autoscaling and fixed replicas, recording the cluster state), so the
# laptop is not needed while they run (scripts/experiments.sh). It sits in the same region
# but outside the cluster and reaches the application through the public load
# balancer, like real users, so that the measurements are not distorted by a
# home internet connection or by sharing CPU with the pods under test.
#
#   terraform apply -var locust_vm_enabled=true    # before the experiments
#   terraform apply                                # remove it afterwards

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
    email  = google_service_account.sa["loadgen"].email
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
      [ -x /opt/locust/bin/locust ] && command -v kubectl && exit 0
      export DEBIAN_FRONTEND=noninteractive
      apt-get update
      # kubectl comes from the Google Cloud apt repository
      if ! apt-cache policy kubectl | grep -q 'Candidate: [0-9]'; then
        curl -fsSL https://packages.cloud.google.com/apt/doc/apt-key.gpg | gpg --dearmor -o /usr/share/keyrings/cloud.google.gpg
        echo "deb [signed-by=/usr/share/keyrings/cloud.google.gpg] https://packages.cloud.google.com/apt cloud-sdk main" \
          > /etc/apt/sources.list.d/google-cloud-sdk.list
        apt-get update
      fi
      apt-get install -y python3-venv kubectl google-cloud-cli-gke-gcloud-auth-plugin
      python3 -m venv /opt/locust
      /opt/locust/bin/pip install --quiet "locust>=2.32" "requests>=2.31"
      # Locust keeps one connection per simulated user
      echo "* soft nofile 65535" >  /etc/security/limits.d/locust.conf
      echo "* hard nofile 65535" >> /etc/security/limits.d/locust.conf
      echo "locust installed"
    EOT
  }

  depends_on = [google_project_iam_member.roles]
}
