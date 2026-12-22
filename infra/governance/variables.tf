variable "foundation" {
  type = object({
    environment           = string
    workspace_host        = string
    workspace_resource_id = string
    workspace_id          = number
    lake                  = string
    release               = string
    connectors            = object({ lake = string, release = string })
  })
  description = "The governance output from the matching Azure environment."
  validation {
    condition     = var.foundation.lake != var.foundation.release && var.foundation.connectors.lake != var.foundation.connectors.release
    error_message = "Use separate storage accounts and separate access connectors."
  }
}

variable "principals" {
  type        = object({ ingest = string, transform = string, publish = string })
  description = "Application IDs of three distinct workspace service principals, provisioned by the account administrator."
  validation {
    condition     = length(distinct(values(var.principals))) == 3 && alltrue([for v in values(var.principals) : can(regex("^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$", v))])
    error_message = "Three distinct service-principal application UUIDs are required."
  }
}

variable "catalog" {
  type        = string
  description = "Unity Catalog namespace. Each environment needs its own catalog."
  validation {
    condition     = can(regex("^ark_(dev|demo)$", var.catalog))
    error_message = "Choose ark_dev or ark_demo."
  }
  validation {
    condition     = var.catalog == "ark_${var.foundation.environment}"
    error_message = "The catalog must match the Azure environment."
  }
}

variable "node_type" {
  type        = string
  description = "An Azure node type supported in the selected region. Check cost and quotas first."
  validation {
    condition     = can(regex("^Standard_D[48][a-z]*_v[45]$", var.node_type))
    error_message = "Use a four or eight vCPU D-series v4/v5 machine for this demo."
  }
}
