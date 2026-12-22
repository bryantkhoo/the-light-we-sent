provider "databricks" {
  host                        = var.foundation.workspace_host
  azure_workspace_resource_id = var.foundation.workspace_resource_id
}

# Create only in a workspace already assigned to its regional Unity Catalog metastore.
# Keep metastore ownership, assignment and principal onboarding with the account team.
resource "databricks_storage_credential" "lake" {
  name = "${var.catalog}_storage"
  azure_managed_identity { access_connector_id = var.foundation.connectors.lake }
  isolation_mode = "ISOLATION_MODE_ISOLATED"
}

resource "databricks_credential" "release" {
  name    = "${var.catalog}_blob"
  purpose = "SERVICE"
  azure_managed_identity { access_connector_id = var.foundation.connectors.release }
  isolation_mode = "ISOLATION_MODE_ISOLATED"
}

resource "databricks_external_location" "lake" {
  for_each        = toset(["landing", "managed"])
  name            = "${var.catalog}_${each.key}"
  url             = "abfss://${each.key}@${var.foundation.lake}.dfs.core.windows.net/"
  credential_name = databricks_storage_credential.lake.name
  isolation_mode  = "ISOLATION_MODE_ISOLATED"
  force_destroy   = false
}

resource "databricks_catalog" "game" {
  name           = var.catalog
  storage_root   = "${trimsuffix(databricks_external_location.lake["managed"].url, "/")}/${var.catalog}"
  isolation_mode = "ISOLATED"
  force_destroy  = false
  comment        = "First Light science products. Player saves are held separately."
}

# ISOLATED binds the catalog to its creating workspace. No second workspace is added.
resource "databricks_schema" "science" {
  for_each      = toset(["intake", "bronze", "silver", "gold", "operations", "quality", "approved", "publication"])
  catalog_name  = databricks_catalog.game.name
  name          = each.key
  force_destroy = false
}

resource "databricks_volume" "raw" {
  catalog_name     = databricks_catalog.game.name
  schema_name      = databricks_schema.science["intake"].name
  name             = "archives"
  volume_type      = "EXTERNAL"
  storage_location = "${trimsuffix(databricks_external_location.lake["landing"].url, "/")}/${var.catalog}"
}
resource "databricks_volume" "checkpoints" {
  catalog_name = databricks_catalog.game.name
  schema_name  = databricks_schema.science["intake"].name
  name         = "checkpoints"
  volume_type  = "MANAGED"
}

locals {
  reader = ["USE_SCHEMA", "SELECT"]
  writer = ["USE_SCHEMA", "SELECT", "CREATE_TABLE", "MODIFY"]
  access = {
    ingest = {
      intake  = ["USE_SCHEMA"]
      bronze  = local.writer
      quality = ["USE_SCHEMA", "SELECT", "CREATE_TABLE", "CREATE_MATERIALIZED_VIEW", "MODIFY"]
    }
    transform = {
      bronze     = local.reader
      quality    = local.reader
      silver     = local.writer
      gold       = local.writer
      operations = local.writer
      approved   = local.writer
    }
    publish = {
      approved    = local.reader
      publication = local.writer
    }
  }
  permissions = merge([for role, items in local.access : {
    for schema, privileges in items : "${role}_${schema}" => { role = role, schema = schema, privileges = privileges }
  }]...)
}

resource "databricks_grant" "use" {
  for_each   = var.principals
  catalog    = databricks_catalog.game.name
  principal  = each.value
  privileges = ["USE_CATALOG"]
}

resource "databricks_grant" "schemas" {
  for_each   = local.permissions
  schema     = databricks_schema.science[each.value.schema].id
  principal  = var.principals[each.value.role]
  privileges = each.value.privileges
  depends_on = [databricks_grant.use]
}

resource "databricks_grant" "volumes" {
  for_each   = { raw = databricks_volume.raw.id, checkpoints = databricks_volume.checkpoints.id }
  volume     = each.value
  principal  = var.principals.ingest
  privileges = ["READ_VOLUME", "WRITE_VOLUME"]
  depends_on = [databricks_grant.schemas]
}

resource "databricks_grant" "publish" {
  credential = databricks_credential.release.name
  principal  = var.principals.publish
  privileges = ["ACCESS"]
}

# No pools, personal clusters or continuously running SQL warehouses.
resource "databricks_cluster_policy" "jobs" {
  name                  = "${var.catalog} bounded jobs"
  max_clusters_per_user = 1
  definition = jsonencode({
    "cluster_type"        = { type = "fixed", value = "job" }
    "spark_version"       = { type = "fixed", value = "17.3.x-scala2.13" }
    "node_type_id"        = { type = "fixed", value = var.node_type }
    "driver_node_type_id" = { type = "fixed", value = var.node_type }
    "data_security_mode"  = { type = "fixed", value = "USER_ISOLATION" }
    "num_workers"         = { type = "fixed", value = 1 }
    "runtime_engine"      = { type = "fixed", value = "STANDARD" }
    "custom_tags.Project" = { type = "fixed", value = "the-light-we-sent" }
    "custom_tags.Catalog" = { type = "fixed", value = var.catalog }
  })
}

resource "databricks_permissions" "jobs" {
  cluster_policy_id = databricks_cluster_policy.jobs.id
  dynamic "access_control" {
    for_each = var.principals
    content {
      service_principal_name = access_control.value
      permission_level       = "CAN_USE"
    }
  }
}

output "bundle_variables" {
  description = "Non-secret parameters. Pass explicitly to the matching Databricks bundle target."
  value = {
    catalog         = databricks_catalog.game.name
    node_type       = var.node_type
    policy          = databricks_cluster_policy.jobs.id
    ingest          = var.principals.ingest
    transform       = var.principals.transform
    publish         = var.principals.publish
    credential      = databricks_credential.release.name
    release_account = var.foundation.release
  }
}
