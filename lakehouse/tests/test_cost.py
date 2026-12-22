"""The Databricks billing system tables are replaced with temporary Spark views."""

from pathlib import Path

import pytest

from tlws_lake.store import session


@pytest.mark.spark
def test_month_boundary_retractions_missing_price_and_untagged_compute(tmp_path):
    sql = (Path(__file__).parents[1] / "databricks/cost.sql").read_text().replace("system.billing.", "")
    with session(tmp_path) as db:
        db.spark.sql("""
        CREATE TEMPORARY VIEW usage AS
        SELECT 'AZURE' AS cloud, 'DBU' AS usage_unit, CAST(ts AS DATE) AS usage_date,
               ts AS usage_start_time, workspace_id, sku_name, q AS usage_quantity,
               'JOBS' AS billing_origin_product, map('Project', tag) AS custom_tags,
               named_struct('job_id', '123', 'dlt_pipeline_id', NULL) AS usage_metadata
        FROM VALUES
          (TIMESTAMP '2026-01-01 00:00:00', '123', 'A',  5, 'the-light-we-sent'),
          (TIMESTAMP '2026-01-01 00:00:00', '123', 'A', -5, 'the-light-we-sent'),
          (TIMESTAMP '2026-01-01 00:00:00', '123', 'A',  3, 'the-light-we-sent'),
          (TIMESTAMP '2026-01-01 12:00:00', '123', 'A',  2, 'the-light-we-sent'),
          (TIMESTAMP '2026-01-01 00:00:00', '123', 'B',  4, NULL),
          (TIMESTAMP '2026-01-01 00:00:00', '456', 'A', 10, 'other'),
          (TIMESTAMP '2026-02-01 00:00:00', '123', 'A', 12, 'the-light-we-sent')
        AS t(ts, workspace_id, sku_name, q, tag)""")
        db.spark.sql("""
        CREATE TEMPORARY VIEW list_prices AS
        SELECT 'AZURE' AS cloud, 'DBU' AS usage_unit, 'A' AS sku_name,
               price_start_time, price_end_time, currency_code,
               named_struct('effective_list', named_struct('default', price)) AS pricing
        FROM VALUES
          (TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 12:00:00', 'USD', 0.40),
          (TIMESTAMP '2026-01-01 12:00:00', NULL, 'USD', 0.50),
          (TIMESTAMP '2026-01-01 12:00:00', NULL, 'EUR', 1.00)
        AS t(price_start_time, price_end_time, currency_code, price)""")
        args = {"workspace_id": "123", "start_date": "2026-01-01", "end_date": "2026-02-01"}
        project, other = db.spark.sql(sql, args=args).collect()
        assert project.net_dbu == 5 and float(project.list_usd) == 2.2
        assert project.unpriced_rows == 0 and project.workload_id == "123"
        assert other.project == "untagged" and other.net_dbu == 4
        assert other.list_usd is None and other.unpriced_rows == 1
