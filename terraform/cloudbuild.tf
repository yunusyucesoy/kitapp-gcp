# Identity of the image builds (scripts/build-push.sh). A dedicated account is
# used because the organization policy
# iam.automaticIamGrantsForDefaultServiceAccounts leaves the default Compute
# Engine service account, which Cloud Build would otherwise use, without roles.
resource "google_service_account" "cloudbuild" {
  account_id   = "kitapp-cloudbuild"
  display_name = "Kitapp image builds"

  depends_on = [google_project_service.services]
}

resource "google_project_iam_member" "cloudbuild" {
  for_each = toset([
    "roles/cloudbuild.builds.builder", # run builds, read the uploaded source
    "roles/artifactregistry.writer",   # push images
    "roles/logging.logWriter",         # build logs
    "roles/storage.objectViewer",      # read the uploaded source archive
  ])

  project = var.project_id
  role    = each.value
  member  = "serviceAccount:${google_service_account.cloudbuild.email}"
}
