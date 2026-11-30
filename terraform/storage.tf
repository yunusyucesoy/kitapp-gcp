# Book covers and question images. The backend uploads through the
# S3-compatible XML API (HMAC key) with a public-read ACL, so the bucket
# uses fine-grained (per-object) access control.
resource "google_storage_bucket" "media" {
  name     = "${var.project_id}-kitapp-media"
  location = var.region

  uniform_bucket_level_access = false
  public_access_prevention    = "inherited"
  force_destroy               = true

  cors {
    origin          = ["*"]
    method          = ["GET", "HEAD"]
    response_header = ["Content-Type"]
    max_age_seconds = 3600
  }

  depends_on = [google_project_service.services]
}

resource "google_service_account" "storage" {
  account_id   = "kitapp-storage"
  display_name = "Kitapp media storage (HMAC)"

  depends_on = [google_project_service.services]
}

resource "google_storage_bucket_iam_member" "storage_admin" {
  bucket = google_storage_bucket.media.name
  role   = "roles/storage.objectAdmin"
  member = "serviceAccount:${google_service_account.storage.email}"
}

# S3-style access key used by the backend (DO_SPACES_KEY / DO_SPACES_SECRET).
resource "google_storage_hmac_key" "backend" {
  service_account_email = google_service_account.storage.email
}
