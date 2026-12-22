-- Open first-light.duckdb with DuckDB. The Parquet exports contain the same seven tables.
-- Both scientific catalogues and the mission simulator use light-years in the route view.
select p.name, round(p.flight_ly, 3) as light_years,
       round(m.now.earth, 2) as first_receipt, round(m.wait.earth, 2) as second_receipt,
       m.evidence, m.permits_ocean_claim
from missions m join profiles p using (planet_id)
order by light_years;

-- Missing, modelled and reported values have different meanings.
select mass_method, properties['pl_bmasse'].status as mass_status,
       properties['pl_rade'].status as radius_status, count(*) as planets
from profiles group by all order by planets desc;

-- Photometry uses a different time origin for each mission.
select source, count(*) as samples, countif(valid) as kept,
       median(relative_flux) as typical_brightness, sum(skipped) as missing_cadences
from cadences group by source order by source;

-- Why does the Sun look different from another star?
select source_id, epoch, estimator, distance_pc, x_pc, y_pc, z_pc
from sky where level=1 order by distance_pc limit 10;

-- Trace one observation back to its reference and observation revision.
select evidence_id, value, unit, lower, upper, "limit", credit, url, valid_from, valid_to
from history where planet_id='ross-128-b' order by evidence_id, valid_from;

-- The rejected table includes the input digest and line number for human review.
select source, reason, count(*) from rejections group by all;
select source, retrieved, records, sha256, credit, terms from sources order by source;
