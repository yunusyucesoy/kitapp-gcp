# user-service publishes email jobs to Pub/Sub; the email-sender Cloud
# Function (2nd gen) is triggered by each message and delivers it.

resource "google_pubsub_topic" "email_jobs" {
  name = "email-jobs"

  message_retention_duration = "86400s"

  depends_on = [google_project_service.services]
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

# ---- Function ----

# IAM is eventually consistent: a role binding is returned as created before
# every Google service enforces it. The function build runs as the build
# service account and reads the source from Cloud Storage seconds after
# terraform/iam.tf grants storage.objectViewer, so on a fresh project it can
# fail with "Access to bucket gcf-v2-sources-... denied". Waiting here lets the
# bindings propagate. Only the first apply waits; later applies reuse it.
resource "time_sleep" "iam_propagation" {
  create_duration = "120s"

  depends_on = [google_project_iam_member.roles]
}

resource "google_cloudfunctions2_function" "email_sender" {
  name     = "email-sender"
  location = var.region

  build_config {
    runtime         = "python312"
    entry_point     = "send_email"
    service_account = google_service_account.sa["build"].id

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
    service_account_email = google_service_account.sa["function"].email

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
    service_account_email = google_service_account.sa["function"].email
  }

  depends_on = [time_sleep.iam_propagation]
}
