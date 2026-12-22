variable "subscription_id" {
  type        = string
  description = "Azure subscription UUID. Authentication is external to Terraform."
  validation {
    condition     = can(regex("^[A-Fa-f0-9]{8}-([A-Fa-f0-9]{4}-){3}[A-Fa-f0-9]{12}$", var.subscription_id))
    error_message = "Supply the subscription UUID without a resource path."
  }
}

variable "location" {
  description = "Azure region with Unity Catalog and the intended workspace features."
  type        = string
}

variable "environment" {
  type    = string
  default = "dev"
  validation {
    condition     = contains(["dev", "demo"], var.environment)
    error_message = "This stack is for dev and demo only."
  }
}

variable "storage_prefix" {
  description = "Globally unique lowercase prefix for the two accounts."
  type        = string
  validation {
    condition     = can(regex("^[a-z][a-z0-9]{2,13}$", var.storage_prefix))
    error_message = "Use 3–14 lowercase letters or digits, starting with a letter."
  }
}

variable "monthly_budget" {
  description = "Monthly alert amount in billing currency. Azure budgets never stop compute."
  type        = number
  validation {
    condition     = var.monthly_budget > 0
    error_message = "Choose a positive alert threshold."
  }
}

variable "budget_start" {
  description = "First of the billing month, UTC. Update before an approved deployment."
  type        = string
  validation {
    condition     = can(regex("^[0-9]{4}-(0[1-9]|1[0-2])-01T00:00:00Z$", var.budget_start))
    error_message = "Use the first day of the month at midnight UTC."
  }
}

variable "budget_email" {
  description = "Email address for Azure budget alerts. Do not commit your tfvars."
  type        = string
  validation {
    condition     = can(regex("^[^ @]+@[^ @]+[.][^ @]+$", var.budget_email))
    error_message = "Supply a budget contact email."
  }
}
