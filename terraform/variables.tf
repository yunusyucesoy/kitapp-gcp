# ---------------------------------------------------------------------------
# Settings that can be changed (terraform.tfvars or -var)
# ---------------------------------------------------------------------------

variable "project_id" {
  description = "GCP project ID"
  type        = string
}

variable "region" {
  description = "Region for all regional resources"
  type        = string
  default     = "us-central1"
}

variable "zone" {
  description = "Zone for the GKE cluster and the VMs"
  type        = string
  default     = "us-central1-a"
}

# GKE nodes

variable "node_machine_type" {
  type    = string
  default = "e2-standard-2"
}

variable "node_min_count" {
  description = "Minimum number of nodes (cluster autoscaler)"
  type        = number
  default     = 3
}

variable "node_max_count" {
  description = "Maximum number of nodes (cluster autoscaler)"
  type        = number
  default     = 4
}

variable "node_spot" {
  description = "Use Spot VMs for the nodes (cheaper, but nodes can be reclaimed during experiments)"
  type        = bool
  default     = false
}

# Database VM

variable "db_machine_type" {
  type    = string
  default = "e2-medium"
}

# Load generator (experiments only)

variable "locust_vm_enabled" {
  description = "Create the Locust load-generator VM (only needed while running experiments)"
  type        = bool
  default     = false
}

variable "locust_machine_type" {
  type    = string
  default = "e2-standard-4"
}

# Email delivery of the Cloud Function (empty SMTP host = emails are only logged)

variable "email_dry_run" {
  description = "Only log emails instead of sending them"
  type        = bool
  default     = true
}

variable "smtp_host" {
  type    = string
  default = ""
}

variable "smtp_port" {
  type    = number
  default = 465
}

variable "smtp_username" {
  type    = string
  default = ""
}

variable "smtp_password" {
  type      = string
  default   = ""
  sensitive = true
}

variable "email_from" {
  type    = string
  default = ""
}

# ---------------------------------------------------------------------------
# Fixed settings
# ---------------------------------------------------------------------------

locals {
  # Network: nodes and VMs, GKE pods, GKE services
  subnet_cidr    = "10.10.0.0/20"
  pods_cidr      = "10.100.0.0/16"
  services_cidr  = "10.101.0.0/20"
  db_internal_ip = "10.10.0.10"

  node_disk_size_gb = 30
  db_disk_size_gb   = 20

  db_name = "kitapp"
  db_user = "kitapp"
  # 4 services x up to 5 replicas x Hikari pool of 10, plus headroom
  db_max_connections = 300

  # Must match k8s/namespace.yaml and k8s/service-account.yaml
  k8s_namespace               = "kitapp"
  k8s_backend_service_account = "kitapp-backend"
}
