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
  description = "Zone for the GKE cluster and the database VM"
  type        = string
  default     = "us-central1-a"
}

# ---------------------------------------------------------------------------
# Network
# ---------------------------------------------------------------------------

variable "subnet_cidr" {
  description = "Primary range of the subnet (GKE nodes and VMs)"
  type        = string
  default     = "10.10.0.0/20"
}

variable "pods_cidr" {
  description = "Secondary range for GKE pods"
  type        = string
  default     = "10.100.0.0/16"
}

variable "services_cidr" {
  description = "Secondary range for GKE services"
  type        = string
  default     = "10.101.0.0/20"
}

variable "db_internal_ip" {
  description = "Fixed internal IP of the database VM (inside subnet_cidr)"
  type        = string
  default     = "10.10.0.10"
}

# ---------------------------------------------------------------------------
# GKE
# ---------------------------------------------------------------------------

variable "node_machine_type" {
  description = "Machine type of the GKE worker nodes"
  type        = string
  default     = "e2-standard-2"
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

variable "node_disk_size_gb" {
  description = "Boot disk size of each node"
  type        = number
  default     = 30
}

variable "node_spot" {
  description = "Use Spot VMs for the nodes (cheaper, but nodes can be reclaimed during experiments)"
  type        = bool
  default     = false
}

variable "k8s_namespace" {
  description = "Kubernetes namespace of the application"
  type        = string
  default     = "kitapp"
}

variable "k8s_backend_service_account" {
  description = "Kubernetes service account used by the backend pods (Workload Identity)"
  type        = string
  default     = "kitapp-backend"
}

# ---------------------------------------------------------------------------
# Database VM
# ---------------------------------------------------------------------------

variable "db_machine_type" {
  description = "Machine type of the PostgreSQL + Redis VM"
  type        = string
  default     = "e2-medium"
}

variable "db_disk_size_gb" {
  description = "Boot disk size of the database VM"
  type        = number
  default     = 20
}

variable "db_name" {
  description = "PostgreSQL database name"
  type        = string
  default     = "kitapp"
}

variable "db_user" {
  description = "PostgreSQL user of the application"
  type        = string
  default     = "kitapp"
}

variable "db_max_connections" {
  description = "PostgreSQL max_connections (4 services x replicas x Hikari pool size of 10)"
  type        = number
  default     = 300
}

# ---------------------------------------------------------------------------
# Email (Cloud Function)
# ---------------------------------------------------------------------------

variable "email_dry_run" {
  description = "Only log emails instead of sending them (load tests and demos)"
  type        = bool
  default     = true
}

variable "smtp_host" {
  description = "SMTP server used by the email-sender function (empty = dry run)"
  type        = string
  default     = ""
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
  description = "Default sender address"
  type        = string
  default     = ""
}

# ---------------------------------------------------------------------------
# Load generator (experiments only)
# ---------------------------------------------------------------------------

variable "locust_vm_enabled" {
  description = "Create the Locust load-generator VM (only needed while running experiments)"
  type        = bool
  default     = false
}

variable "locust_machine_type" {
  description = "Machine type of the load generator (Locust runs one process per vCPU minus one)"
  type        = string
  default     = "e2-standard-4"
}
