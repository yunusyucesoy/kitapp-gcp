# user-service publishes email jobs to Pub/Sub; the email-sender Cloud
# Function (2nd gen) is triggered by each message and delivers it.

resource "google_pubsub_topic" "email_jobs" {
  name = "email-jobs"

  message_retention_duration = "86400s"

  depends_on = [google_project_service.services]
}

# ---- Backend identity (Workload Identity) ----

resource "google_service_account" "backend" {
  account_id   = "kitapp-backend"
  display_name = "Kitapp backend pods"

  depends_on = [google_project_service.services]
}

resource "google_pubsub_topic_iam_member" "backend_publisher" {
  topic  = google_pubsub_topic.email_jobs.id
  role   = "roles/pubsub.publisher"
  member = "serviceAccount:${google_service_account.backend.email}"
}

# Kubernetes service account kitapp/kitapp-backend acts as the Google service account.
resource "google_service_account_iam_member" "backend_workload_identity" {
  service_account_id = google_service_account.backend.name
  role               = "roles/iam.workloadIdentityUser"
  member             = "serviceAccount:${var.project_id}.svc.id.goog[${var.k8s_namespace}/${var.k8s_backend_service_account}]"

  # The workload identity pool is created together with the cluster.
  depends_on = [google_container_cluster.main]
}

# ---- Function source ----

resource "google_storage_bucket" "function_source" {
  name                        = "${var.project_id}-kitapp-fn-source"
  location                    = var.region
  uniform_bucket_level_access = true
  force_destroy               = true

  depends_on = [google_project_service.services]
}

data "archive_file" "email_sender" {
  type        = "zip"
  source_dir  = "${path.module}/../functions/email-sender"
  output_path = "${path.module}/.build/email-sender.zip"
  excludes    = ["test_main.py", ".gcloudignore", "__pycache__", ".pytest_cache"]
}

resource "google_storage_bucket_object" "email_sender" {
  # A new object name on every code change triggers a redeploy.
  name   = "email-sender-${data.archive_file.email_sender.output_md5}.zip"
  bucket = google_storage_bucket.function_source.name
  source = data.archive_file.email_sender.output_path
}

# ---- Service accounts of the function ----

# Builds the function image (Cloud Build).
resource "google_service_account" "function_build" {
  account_id   = "kitapp-fn-build"
  display_name = "Kitapp function build"

  depends_on = [google_project_service.services]
}

resource "google_project_iam_member" "function_build" {
  for_each = toset([
    "roles/cloudbuild.builds.builder",
    "roles/logging.logWriter",
    "roles/artifactregistry.writer",
    "roles/storage.objectViewer",
  ])

  project = var.project_id
  role    = each.value
  member  = "serviceAccount:${google_service_account.function_build.email}"
}

# Runtime identity of the function (needs no Google API access).
resource "google_service_account" "function_runtime" {
  account_id   = "kitapp-fn-runtime"
  display_name = "Kitapp email-sender runtime"

  depends_on = [google_project_service.services]
}

# Identity Eventarc uses to invoke the function for each Pub/Sub message.
resource "google_service_account" "function_trigger" {
  account_id   = "kitapp-fn-trigger"
  display_name = "Kitapp email-sender trigger"

  depends_on = [google_project_service.services]
}

resource "google_project_iam_member" "function_trigger_invoker" {
  for_each = toset([
    "roles/run.invoker",            # invoke the function
    "roles/eventarc.eventReceiver", # receive events from the trigger
  ])

  project = var.project_id
  role    = each.value
  member  = "serviceAccount:${google_service_account.function_trigger.email}"
}

# ---- Function ----

resource "google_cloudfunctions2_function" "email_sender" {
  name     = "email-sender"
  location = var.region

  build_config {
    runtime         = "python312"
    entry_point     = "send_email"
    service_account = google_service_account.function_build.id

    source {
      storage_source {
        bucket = google_storage_bucket.function_source.name
        object = google_storage_bucket_object.email_sender.name
      }
    }
  }

  service_config {
    min_instance_count    = 0
    max_instance_count    = 5
    available_memory      = "256M"
    timeout_seconds       = 60
    ingress_settings      = "ALLOW_INTERNAL_ONLY"
    service_account_email = google_service_account.function_runtime.email

    environment_variables = {
      DRY_RUN       = tostring(var.email_dry_run)
      SMTP_HOST     = var.smtp_host
      SMTP_PORT     = tostring(var.smtp_port)
      SMTP_USERNAME = var.smtp_username
      SMTP_PASSWORD = var.smtp_password
      EMAIL_FROM    = var.email_from
    }
  }

  event_trigger {
    trigger_region        = var.region
    event_type            = "google.cloud.pubsub.topic.v1.messagePublished"
    pubsub_topic          = google_pubsub_topic.email_jobs.id
    retry_policy          = "RETRY_POLICY_RETRY"
    service_account_email = google_service_account.function_trigger.email
  }

  depends_on = [
    google_project_iam_member.function_build,
    google_project_iam_member.function_trigger_invoker,
  ]
}
