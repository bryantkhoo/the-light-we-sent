# The Light We Sent · Azure preparation

The game, survey, model comparison and publication rehearsal all run without Azure. These two Terraform roots describe a **future dev or demo environment**. The checks below use local provider mocks. They never authenticate to Azure, send alerts or start compute.

## Check the design

Run from the repository root with Terraform 1.10 or newer in the 1.x line. The first initialization downloads the providers if the local cache is empty. Review the committed locks when changing versions.

```sh
set -e
for root in infra/foundation infra/governance
do
  terraform -chdir="$root" fmt -check -recursive
  terraform -chdir="$root" init -backend=false -lockfile=readonly
  terraform -chdir="$root" validate
  terraform -chdir="$root" test
done
```

The seven tests check private storage, connector separation, budget scope, invalid amounts, regional workspace isolation, distinct roles, environment boundaries and compute size. Mocks cannot establish identity propagation, SKU availability, diagnostic categories or effective permissions.

## What each part owns

| Root | Inputs for a future reviewed plan | Result |
| --- | --- | --- |
| [foundation](foundation/main.tf) | Region, subscription UUID, dev or demo, globally unique prefix, contact, start of billing month and budget in subscription currency | Premium Databricks workspace, no public IPs on classic compute, ADLS Gen2 lake, separate versioned Blob account, two managed identities, diagnostics and alerts |
| [governance](governance/main.tf) | Foundation's `governance` output, `ark_dev` or `ark_demo`, a supported D-series node type and three workspace application IDs | Isolated Unity Catalog, locations, two volumes, eight schemas, grants, a job policy and the non-secret bundle inputs |

The roots are separate because the workspace URL and metastore assignment must exist before using the workspace provider. Keep separate state per root and environment in an access-controlled, encrypted remote backend with locking. No backend or account is selected here. [Example values](foundation/dev.tfvars.example) are synthetic. Supply real inputs outside Git. Use federated identity and short-lived credentials for automation. Never send a state file to the game or use it as a parameter.

### Future prerequisites

1. Confirm the region supports the runtime, node quota, Unity Catalog and serverless pipelines. Review network policy, workspace access, allowed archive endpoints and package sources. With [public network endpoints](foundation/main.tf) enabled, authentication is mandatory but traffic can reach the service endpoints. Plan private endpoints and DNS separately where required.
2. Register the Azure resource providers in advance. The operator needs rights for resources and role assignments, an Azure budget at subscription scope and Entra data access to create the containers. Shared account keys, local storage users, public blobs and anonymous access are disabled. Review state retention, soft delete, and version pruning before recurring ingestion.
3. In the account console, confirm regional metastore assignment. Onboard three service principals with workspace access. Allow the deployment principal to use their run identities. Grant the required metastore creation privileges to the operator. Review inherited group privileges and storage access independent of Terraform.
4. Pass the matching foundation output as `foundation`, the three application UUIDs as `principals.ingest`, `principals.transform` and `principals.publish`, plus `catalog` and `node_type`. Check both connector assignments have propagated. The [provider automatically binds isolated objects to the creating workspace](https://registry.terraform.io/providers/databricks/databricks/latest/docs/resources/workspace_binding).
5. Use the governance `bundle_variables` output only with the matching workspace profile. Verify the workspace ID and environment before any live plan. Review expected monthly costs, archive and catalogue rights and the failure drills in the [architecture](../docs/architecture.md#delivery-and-verification) before authorizing a deployment.

### Data boundaries

| Run identity | Can read | Can write |
| --- | --- | --- |
| Ingest | Raw volume, checkpoints, Bronze, quality | Immutable captures by application convention, Auto Loader state, Bronze and checked file inventory |
| Transform | Bronze and quality plus its own products | Silver, Gold, operations and prechecked game packages |
| Publish | Prechecked packages and its own log | Publication attempts and private release blobs using a [UC service credential](https://learn.microsoft.com/en-us/azure/databricks/connect/unity-catalog/cloud-services/use-service-credentials) |

The lake connector has Blob Data Contributor on the dedicated lake account. Only the release connector has it on the release account. A storage contributor can change data, so use separate administrators, review operator access and test restore before serving real traffic. A service credential is different from the storage credential that mounts the lake. A player needs neither.

### Cost controls and limits

The job policy fixes DBR 17.3 LTS, standard access, one worker and one driver of the chosen size. Each principal can have at most one cluster under this policy. Workspace admins and other policies can bypass it. The limit does not cover Lakeflow serverless processing. Diagnostic logs have a daily volume limit of 0.5 GB and 30 days of retention. This can cause gaps on busy days.

An Azure subscription budget filters both the project group and Databricks managed resource group. It emails the chosen contact at 50%, 80% and 100% of actual monthly spend. Billing can lag and alerts cannot stop work. Check for charges outside both groups. No always-on warehouse, VM pool, Lakebase instance, public site, API host or network gateway is specified by these roots.
