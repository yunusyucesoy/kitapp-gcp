resource "google_artifact_registry_repository" "images" {
  repository_id = "kitapp"
  location      = var.region
  format        = "DOCKER"
  description   = "Kitapp service and admin-panel images"

  # Keep storage small: only the latest few versions of each image.
  cleanup_policy_dry_run = false

  cleanup_policies {
    id     = "keep-recent"
    action = "KEEP"
    most_recent_versions {
      keep_count = 5
    }
  }

  cleanup_policies {
    id     = "delete-old"
    action = "DELETE"
    condition {
      older_than = "604800s" # 7 days
    }
  }

  depends_on = [google_project_service.services]
}
