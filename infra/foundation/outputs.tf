output "governance" {
  description = "Non-secret values for the second step. Attach a regional metastore before creating UC objects."
  value = {
    environment           = var.environment
    workspace_host        = "https://${azurerm_databricks_workspace.game.workspace_url}"
    workspace_id          = tonumber(azurerm_databricks_workspace.game.workspace_id)
    workspace_resource_id = azurerm_databricks_workspace.game.id
    lake                  = azurerm_storage_account.data["lake"].name
    release               = azurerm_storage_account.data["release"].name
    connectors            = { for k, r in azurerm_databricks_access_connector.data : k => r.id }
  }
}
