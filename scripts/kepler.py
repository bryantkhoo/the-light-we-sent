"""Convert the reviewed long cadence FITS product to a compact, unbinned local asset.
Only needed to reproduce the release. Requires Astropy 8.0.3.
"""
import argparse
import hashlib
import json
import math
from datetime import datetime
from pathlib import Path

from astropy.io import fits

PRODUCT = 'kplr011446443-2009131105131_llc.fits'
URL = 'https://archive.stsci.edu/missions/kepler/lightcurves/0114/011446443/' + PRODUCT


def finite(value):
    return float(value) if math.isfinite(value) else None


def extract(path):
    with fits.open(path) as files:
        h = files[0].header
        if (h['KEPLERID'], h['QUARTER'], h['DATA_REL']) != (11446443, 0, 25):
            raise ValueError('Unexpected product')
        r = files[1].header
        data = files[1].data
        if r['TIMESYS'] != 'TDB' or r['BJDREFI'] != 2454833 or r['BJDREFF'] != 0:
            raise ValueError('Unexpected time reference')
        rows = [[float(t), finite(f), finite(e), int(q)] for t, f, e, q in zip(
            data['TIME'], data['PDCSAP_FLUX'], data['PDCSAP_FLUX_ERR'], data['SAP_QUALITY'])]
        if any(not math.isfinite(t) for t, f, e, q in rows):
            raise ValueError('Missing cadence time')
        return {
            'name':h['OBJECT'], 'quarter':h['QUARTER'], 'release':h['DATA_REL'],
            'cadence':h['OBSMODE'], 'dt':r['TIMEDEL'],
            'time':r['TIMESYS'], 'bjd':r['BJDREFI'] + r['BJDREFF'],
            'start':r['DATE-OBS'], 'stop':r['DATE-END'],
            'unit':r['TUNIT8'], 'product':PRODUCT, 'url':URL,
            'columns':['TIME','PDCSAP_FLUX','PDCSAP_FLUX_ERR','SAP_QUALITY'], 'samples':rows
        }


def run():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('file', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--time', required=True, type=datetime.fromisoformat)
    args = parser.parse_args()
    product = extract(args.file)
    out = args.output / 'kepler.json'
    with out.open('x', encoding='utf-8', newline='\n') as f:
        json.dump(product, f, separators=(',', ':'), allow_nan=False)
        f.write('\n')
    m = args.output / 'manifest.json'
    meta = json.loads(m.read_bytes())
    meta['sha256']['kepler.json'] = hashlib.sha256(out.read_bytes()).hexdigest()
    meta['sources'].append({
        'id':'kepler-q0', 'table':'KIC 11446443 · Q0 · DR25','endpoint':URL,
        'query':PRODUCT, 'retrievedUTC':args.time.isoformat(),
        'sourceSha256':hashlib.sha256(args.file.read_bytes()).hexdigest(),
        'credit':'NASA Kepler · MAST/STScI · selected numeric columns',
        'terms':'https://archive.stsci.edu/publishing/mission-acknowledgements',
        'parser':'kepler.py/1'
    })
    payload = json.dumps(meta, indent=2, ensure_ascii=False) + '\n'
    m.write_bytes(payload.encode('utf-8'))


if __name__ == '__main__':
    run()
