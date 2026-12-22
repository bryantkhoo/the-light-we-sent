-- Databricks notebook source
-- Each Bronze receipt must have exactly one file with the declared digest, bytes and source.
CREATE OR REFRESH MATERIALIZED VIEW checked_files (
  CONSTRAINT arrived_once EXPECT (copies = 1) ON VIOLATION FAIL UPDATE,
  CONSTRAINT matches_receipt EXPECT (sha256 = declared AND bytes = expected_bytes AND bytes > 0) ON VIOLATION FAIL UPDATE,
  CONSTRAINT nonempty_product EXPECT (records > 0) ON VIOLATION FAIL UPDATE
)
AS
WITH inventory AS (
  SELECT source, declared, min(sha256) AS sha256, min(bytes) AS bytes, count(*) AS copies
  FROM ${tlws.catalog}.bronze.arrivals
  GROUP BY source, declared
)
SELECT f.source,
       f.sha256 AS declared,
       f.bytes AS expected_bytes,
       f.records,
       i.sha256,
       i.bytes,
       coalesce(i.copies, 0) AS copies
FROM ${tlws.catalog}.bronze.source_files AS f
LEFT JOIN inventory AS i ON f.source = i.source AND f.sha256 = i.declared
