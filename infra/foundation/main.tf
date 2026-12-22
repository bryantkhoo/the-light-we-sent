provider "azurerm" {
  features {}
  subscription_id                 = var.subscription_id
  storage_use_azuread             = true
  resource_provider_registrations = "none"
}

locals {
  prefix     = "tlws-${var.environment}"
  groups     = ["${local.prefix}-rg", "${local.prefix}-managed-rg"]
  tags       = { project = "the-light-we-sent", environment = var.environment, managed_by = "terraform" }
  accounts   = { lake = "lake", release = "assets" }
  containers = { landing = "lake", managed = "lake", releases = "release" }
}

resource "azurerm_resource_group" "game" {
  name     = local.groups[0]
  location = var.location
  tags     = local.tags
}

resource "azurerm_databricks_workspace" "game" {
  name                        = "${local.prefix}-workspace"
  location                    = azurerm_resource_group.game.location
  resource_group_name         = azurerm_resource_group.game.name
  managed_resource_group_name = local.groups[1]
  sku                         = "premium"
  custom_parameters {
    no_public_ip = true
  }
  tags = local.tags
}

resource "azurerm_storage_account" "data" {
  for_each                         = local.accounts
  name                             = "${var.storage_prefix}${var.environment}${each.value}"
  location                         = azurerm_resource_group.game.location
  resource_group_name              = azurerm_resource_group.game.name
  account_kind                     = "StorageV2"
  account_tier                     = "Standard"
  account_replication_type         = "LRS"
  is_hns_enabled                   = each.key == "lake"
  https_traffic_only_enabled       = true
  min_tls_version                  = "TLS1_2"
  allow_nested_items_to_be_public  = false
  shared_access_key_enabled        = false
  local_user_enabled               = false
  default_to_oauth_authentication  = true
  cross_tenant_replication_enabled = false
  blob_properties {
    versioning_enabled = each.key == "release"
    delete_retention_policy { days = 14 }
    container_delete_retention_policy { days = 14 }
  }
  tags = local.tags
}

resource "azurerm_storage_container" "data" {
  for_each              = local.containers
  name                  = each.key
  storage_account_id    = azurerm_storage_account.data[each.value].id
  container_access_type = "private"
}

# Separate connectors limit what a publisher can do even if it receives a storage token.
resource "azurerm_databricks_access_connector" "data" {
  for_each            = local.accounts
  name                = "${local.prefix}-${each.key}"
  location            = azurerm_resource_group.game.location
  resource_group_name = azurerm_resource_group.game.name
  identity { type = "SystemAssigned" }
  tags = local.tags
}

resource "azurerm_role_assignment" "data" {
  for_each             = local.accounts
  principal_id         = azurerm_databricks_access_connector.data[each.key].identity[0].principal_id
  principal_type       = "ServicePrincipal"
  role_definition_name = "Storage Blob Data Contributor"
  scope                = azurerm_storage_account.data[each.key].id
}

resource "azurerm_log_analytics_workspace" "audit" {
  name                         = "${local.prefix}-logs"
  location                     = azurerm_resource_group.game.location
  resource_group_name          = azurerm_resource_group.game.name
  sku                          = "PerGB2018"
  retention_in_days            = 30
  daily_quota_gb               = 0.5
  local_authentication_enabled = false
  tags                         = local.tags
}

resource "azurerm_monitor_diagnostic_setting" "workspace" {
  name                       = "${local.prefix}-audit"
  target_resource_id         = azurerm_databricks_workspace.game.id
  log_analytics_workspace_id = azurerm_log_analytics_workspace.audit.id
  dynamic "enabled_log" {
    for_each = toset(["clusters", "jobs", "unityCatalog"])
    content { category = enabled_log.value }
  }
}

# Include workspace-managed compute charges as well as the explicitly managed resources.
resource "azurerm_consumption_budget_subscription" "game" {
  name            = "${local.prefix}-monthly"
  subscription_id = "/subscriptions/${var.subscription_id}"
  amount          = var.monthly_budget
  time_grain      = "Monthly"
  time_period { start_date = var.budget_start }
  filter {
    dimension {
      name     = "ResourceGroupName"
      operator = "In"
      values   = local.groups
    }
  }
  dynamic "notification" {
    for_each = { early = 50, approaching = 80, limit = 100 }
    content {
      enabled        = true
      threshold      = notification.value
      threshold_type = "Actual"
      operator       = "GreaterThanOrEqualTo"
      contact_emails = [var.budget_email]
    }
  }
}
