output "gke_get_credentials" {
  description = "Command that configures kubectl for the cluster"
  value       = "gcloud container clusters get-credentials ${google_container_cluster.main.name} --zone ${var.zone} --project ${var.project_id}"
}

output "image_registry" {
  description = "Prefix for the container images"
  value       = "${var.region}-docker.pkg.dev/${var.project_id}/${google_artifact_registry_repository.images.repository_id}"
}

output "ingress_ip_name" {
  description = "Name of the static IP used by the Ingress annotation"
  value       = google_compute_global_address.ingress.name
}

output "ingress_ip" {
  description = "Public IP of the application"
  value       = google_compute_global_address.ingress.address
}

output "db_host" {
  description = "Internal IP of the PostgreSQL + Redis VM"
  value       = google_compute_instance.db.network_interface[0].network_ip
}

output "db_url" {
  value = "jdbc:postgresql://${google_compute_instance.db.network_interface[0].network_ip}:5432/${local.db_name}"
}

output "db_user" {
  value = local.db_user
}

output "db_password" {
  value     = random_password.db.result
  sensitive = true
}

output "redis_password" {
  value     = random_password.redis.result
  sensitive = true
}

output "media_bucket" {
  value = google_storage_bucket.media.name
}

output "build_staging_dir" {
  description = "Where scripts/build-push.sh uploads the source archive"
  value       = "gs://${google_storage_bucket.function_source.name}/build-source"
}

output "cloudbuild_service_account" {
  description = "Service account used by scripts/build-push.sh"
  value       = google_service_account.sa["build"].id
}

output "backend_gsa_email" {
  description = "Google service account annotated on the kitapp-backend Kubernetes service account"
  value       = google_service_account.sa["backend"].email
}

output "email_topic" {
  value = google_pubsub_topic.email_jobs.name
}

output "project_id" {
  value = var.project_id
}

output "jwt_secret" {
  value     = random_password.jwt.result
  sensitive = true
}

output "region" {
  value = var.region
}

output "zone" {
  value = var.zone
}

output "locust_vm_name" {
  description = "Load-generator VM (empty when locust_vm_enabled = false)"
  value       = var.locust_vm_enabled ? google_compute_instance.locust[0].name : ""
}
