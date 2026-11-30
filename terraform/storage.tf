# Book covers and question images.
#
# The bucket is private (uniform bucket-level access, public access blocked):
# the backend serves every file through its own download endpoints. The pods
# access it as the kitapp-backend service account through Workload Identity,
# so no access keys exist. This also satisfies the organization policies
# storage.uniformBucketLevelAccess, storage.publicAccessPrevention and
# iam.disableServiceAccountKeyCreation.
resource "google_storage_bucket" "media" {
  name     = "${var.project_id}-kitapp-media"
  location = var.region

  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  force_destroy               = true

  depends_on = [google_project_service.services]
}

resource "google_storage_bucket_iam_member" "backend_media" {
  bucket = google_storage_bucket.media.name
  role   = "roles/storage.objectAdmin"
  member = "serviceAccount:${google_service_account.backend.email}"
}
