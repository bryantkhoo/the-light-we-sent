-- Databricks SQL. Use a workspace ID string and UTC dates, with the end date excluded.
-- Include untagged usage. Sum signed quantities so retractions offset the original record.
-- A missing price means the group cannot be priced. Keep its DBUs visible for investigation.
WITH charges AS (
  SELECT u.usage_date, u.sku_name, u.billing_origin_product AS product,
         coalesce(u.usage_metadata.job_id, u.usage_metadata.dlt_pipeline_id, 'other') AS workload_id,
         coalesce(element_at(u.custom_tags, 'Project'), 'untagged') AS project,
         u.usage_quantity, p.pricing.effective_list.default AS usd_per_dbu
  FROM system.billing.usage AS u
  LEFT JOIN system.billing.list_prices AS p
    ON p.cloud = u.cloud
   AND p.sku_name = u.sku_name
   AND p.usage_unit = u.usage_unit
   AND p.currency_code = 'USD'
   AND u.usage_start_time >= p.price_start_time
   AND (p.price_end_time IS NULL OR u.usage_start_time < p.price_end_time)
  WHERE u.cloud = 'AZURE' AND u.usage_unit = 'DBU'
    AND u.workspace_id = :workspace_id
    AND u.usage_date >= CAST(:start_date AS DATE) AND u.usage_date < CAST(:end_date AS DATE)
)
SELECT usage_date, project, product, workload_id, sku_name, sum(usage_quantity) AS net_dbu,
       count_if(usd_per_dbu IS NULL) AS unpriced_rows,
       CASE WHEN count_if(usd_per_dbu IS NULL) = 0
            THEN round(sum(usage_quantity * usd_per_dbu), 4) END AS list_usd
FROM charges
GROUP BY usage_date, project, product, workload_id, sku_name
ORDER BY usage_date DESC, net_dbu DESC
