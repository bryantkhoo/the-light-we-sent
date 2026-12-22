mock_provider "databricks" {}
variables {
  foundation = {
    environment           = "dev"
    workspace_host        = "https://adb-1234567.17.azuredatabricks.net"
    workspace_resource_id = "/subscriptions/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/resourceGroups/test/providers/Microsoft.Databricks/workspaces/first-light"
    workspace_id          = 1234567
    lake                  = "synthtlwsdevlake"
    release               = "synthtlwsdevassets"
    connectors = {
      lake    = "/subscriptions/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/resourceGroups/test/providers/Microsoft.Databricks/accessConnectors/lake"
      release = "/subscriptions/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/resourceGroups/test/providers/Microsoft.Databricks/accessConnectors/release"
    }
  }
  principals = {
    ingest    = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"
    transform = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb"
    publish   = "cccccccc-cccc-cccc-cccc-cccccccccccc"
  }
  node_type = "Standard_D4ds_v5"
  catalog   = "ark_dev"
}

run "least_privilege" {
  command = plan
  assert {
    condition     = databricks_catalog.game.isolation_mode == "ISOLATED" && databricks_credential.release.isolation_mode == "ISOLATION_MODE_ISOLATED" && length(databricks_schema.science) == 8
    error_message = "Expected eight schemas in the isolated catalog."
  }
  assert {
    condition     = alltrue([for item in databricks_grant.volumes : item.principal == var.principals.ingest]) && databricks_grant.publish.principal == var.principals.publish
    error_message = "Only the intake worker writes files and only the publisher can obtain the service credential."
  }
  assert {
    condition     = length(keys(local.access.publish)) == 2 && !contains(local.access.publish.approved, "MODIFY") && !contains(keys(local.access.publish), "bronze") && !contains(keys(local.access.transform), "intake")
    error_message = "Keep publishing separate from transformation and archive acquisition."
  }
  assert {
    condition     = jsondecode(databricks_cluster_policy.jobs.definition).num_workers.value == 1 && databricks_cluster_policy.jobs.max_clusters_per_user == 1
    error_message = "Keep the compute limits in place."
  }
}
run "no_shared_identity" {
  command = plan
  variables {
    principals = {
      ingest    = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"
      transform = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"
      publish   = "cccccccc-cccc-cccc-cccc-cccccccccccc"
    }
  }
  expect_failures = [var.principals]
}
run "no_cross_environment" {
  command = plan
  variables { catalog = "ark_demo" }
  expect_failures = [var.catalog]
}
run "bounded_compute" {
  command = plan
  variables { node_type = "Standard_D96ds_v5" }
  expect_failures = [var.node_type]
}
