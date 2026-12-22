mock_provider "azurerm" {
  mock_resource "azurerm_databricks_workspace" {
    defaults = { workspace_id = "1234567", workspace_url = "adb-1234567.17.azuredatabricks.net" }
  }
}

variables {
  subscription_id = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"
  location        = "australiaeast"
  storage_prefix  = "synthtlws"
  environment     = "dev"
  budget_start    = "2027-01-01T00:00:00Z"
  budget_email    = "test@example.com"
  monthly_budget  = 40
}

run "private_data" {
  command = plan
  assert {
    condition     = length(azurerm_storage_container.data) == 3 && alltrue([for v in azurerm_storage_container.data : v.container_access_type == "private"])
    error_message = "Every container must be private."
  }
  assert {
    condition     = alltrue([for v in azurerm_storage_account.data : !v.allow_nested_items_to_be_public && v.https_traffic_only_enabled && !v.shared_access_key_enabled])
    error_message = "Azure AD and TLS are required for both accounts."
  }
  assert {
    condition     = azurerm_storage_account.data["lake"].is_hns_enabled && !azurerm_storage_account.data["release"].is_hns_enabled && azurerm_storage_account.data["release"].blob_properties[0].versioning_enabled
    error_message = "Keep ADLS Gen2 and versioned release blobs separate."
  }
  assert {
    condition     = length(azurerm_databricks_access_connector.data) == 2 && length(azurerm_role_assignment.data) == 2 && azurerm_databricks_workspace.game.sku == "premium" && azurerm_databricks_workspace.game.custom_parameters[0].no_public_ip
    error_message = "Use separate identities and a UC-capable workspace."
  }
  assert {
    condition     = length(azurerm_consumption_budget_subscription.game.notification) == 3 && length(one(one(azurerm_consumption_budget_subscription.game.filter).dimension).values) == 2
    error_message = "Budget notifications must cover both resource groups."
  }
}

run "invalid_budget" {
  command = plan
  variables { monthly_budget = 0 }
  expect_failures = [var.monthly_budget]
}
run "no_production" {
  command = plan
  variables { environment = "prod" }
  expect_failures = [var.environment]
}
