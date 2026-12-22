terraform {
  required_version = ">= 1.10, < 2"
  required_providers {
    databricks = {
      source  = "databricks/databricks"
      version = "= 1.149.0"
    }
  }
}
