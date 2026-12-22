"""One-way offline conversion of two named TAP CSV responses. No network in the game."""
import argparse
import base64
import struct
import csv
import hashlib
import html
import json
import math
import re
from pathlib import Path
from urllib.parse import urljoin
from datetime import datetime

NASA = 'https://exoplanetarchive.ipac.caltech.edu'
NASA_QUERY = """select * from pscomppars where pl_name in ('Proxima Cen b','Ross 128 b','GJ 876 b')"""
GAIA_QUERY = """SELECT source_id,ra,dec,parallax,parallax_error,phot_g_mean_mag,bp_rp FROM gaiadr3.gaia_source WHERE parallax_over_error>20 AND parallax>5 AND (phot_g_mean_mag<6.5 OR source_id IN (5853498713190525696,3796072592206250624,2603090003484152064) OR (phot_g_mean_mag<8 AND (1=CONTAINS(POINT('ICRS',ra,dec),CIRCLE('ICRS',37.39232,62.67608,12)) OR 1=CONTAINS(POINT('ICRS',ra,dec),CIRCLE('ICRS',356.938,-0.799,12)) OR 1=CONTAINS(POINT('ICRS',ra,dec),CIRCLE('ICRS',163.324,14.267,12)))))"""
# Reviewed joins on the composite table's gaia_dr3_id. Never join by rounded coordinates.
TARGETS = {
    'Proxima Cen b': ('proxima-b', '5853498713190525696', 'near', 'rift-ice'),
    'Ross 128 b': ('ross-128-b', '3796072592206250624', 'middle', 'basalt'),
    'GJ 876 b': ('gj-876-b', '2603090003484152064', 'far', 'giant'),
}
FIELDS = {
    'sy_dist':'pc', 'pl_orbper':'d', 'pl_orbsmax':'au', 'pl_orbeccen':'1',
    'pl_rade':'R⊕', 'pl_bmasse':'M⊕', 'pl_insol':'S⊕', 'pl_eqt':'K',
    'st_teff':'K', 'st_rad':'R☉'
}
COLUMNS = ['source_id','ra','dec','parallax','parallax_error','phot_g_mean_mag','bp_rp']


def number(cell):
    if not cell:
        return None
    value = float(cell)
    if not math.isfinite(value):
        raise ValueError(cell)
    return value


def extract(r, field, unit, identity):
    source = r[field+'_reflink']
    value = number(r[field])
    if value is not None and not source:
        raise ValueError(f"{identity}, {field} has no source")
    credit, url = None, None
    if source:
        credit = html.unescape(re.sub(r'<[^>]*>', '', source)).strip()
        url = urljoin(NASA, re.search(r'href=([^ >]+)', source)[1].strip("'\""))
    status = 'reported'
    if value is None:
        status = 'unknown'
    elif field == 'pl_eqt' or (field == 'pl_rade' and credit == 'Calculated Value'):
        status = 'estimated'
    elif credit == 'Calculated Value':
        status = 'calculated'
    return {
        'id': identity+':'+field,'value':value,'unit':unit,
        'upper':number(r[field+'err1']),'lower':number(r[field+'err2']),
        'limit':number(r[field+'lim']),'status':status,'credit':credit,'url':url
    }


def star(row):
    if not row['source_id'].isdecimal():
        raise ValueError(row)
    return [row['source_id'], *(number(row[k]) for k in COLUMNS[1:])]


def planet(row):
    identity, host_id, route, material = TARGETS[row['pl_name']]
    if row['gaia_dr3_id'] != 'Gaia DR3 '+host_id:
        raise ValueError('Unreviewed cross-ID for '+identity)
    return {
        'id':identity,'name':row['pl_name'],'host':row['hostname'],'hostId':host_id,
        'nasaId':row['objectid'],'route':route,'material':material,
        'method':row['discoverymethod'],'massMethod':row['pl_bmassprov'],
        'properties':{f:extract(row,f,unit,identity) for f,unit in FIELDS.items()}
    }


def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def run():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('nasa', type=Path)
    parser.add_argument('gaia', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--nasa-time',required=True,type=datetime.fromisoformat)
    parser.add_argument('--gaia-time',required=True,type=datetime.fromisoformat)
    args = parser.parse_args()
    output = args.output
    output.mkdir(parents=True, exist_ok=False)
    with args.gaia.open(encoding='utf-8', newline='') as file:
        stars = sorted(star(row) for row in csv.DictReader(file))
    with args.nasa.open(encoding='utf-8', newline='') as file:
        planets = sorted((planet(r) for r in csv.DictReader(file)),key=lambda p:p['properties']['sy_dist']['value'])
    if [p['route'] for p in planets] != ['near','middle','far']:
        raise ValueError('Missing or unreviewed route')
    def pack(row):
        # Fixed 44-byte little-endian records, with six numeric fields after the ID.
        source_id, ra, dec, parallax, error, mag, colour = row
        return struct.pack('<Qdddfff', int(source_id), ra, dec, parallax, error, mag,
                           math.nan if colour is None else colour)
    def write(name, value):
        payload = json.dumps(value, indent=2, ensure_ascii=False, allow_nan=False) + '\n'
        (output / name).write_bytes(payload.encode('utf-8'))
    chunks = [base64.b64encode(b''.join(map(pack,stars[i:i+90]))).decode('ascii')
              for i in range(0,len(stars),90)]
    write('stars.json',{'format':'gaia-le44','chunks':chunks})
    write('planets.json',planets)
    write('manifest.json',{
        'id':'r001','schema':1,'minimumReader':1,'parser':'catalogue.py/2',
        'epoch':'ICRS J2016.0','simulation':'radial-1','story':'first-light-1',
        'scenery':'worlds-1','pcToLy':3.26156,
        'starColumns':COLUMNS,'starCount':len(stars),
        'sources':[
            {'id':'pscomppars','table':'NASA Exoplanet Archive · Planetary Systems Composite Parameters',
             'endpoint':NASA+'/TAP/sync', 'query':NASA_QUERY,'retrievedUTC':args.nasa_time.isoformat(),
             'sourceSha256':sha(args.nasa),'doi':'10.26133/NEA13',
             'credit':'NASA Exoplanet Archive, IPAC/Caltech. Selected catalogue facts with original references.',
             'terms':NASA+'/docs/acknowledge.html'},
            {'id':'gaia-dr3','table':'gaiadr3.gaia_source','endpoint':'https://gea.esac.esa.int/tap-server/tap/sync',
             'query':GAIA_QUERY,'retrievedUTC':args.gaia_time.isoformat(),
             'sourceSha256':sha(args.gaia),'doi':'10.1051/0004-6361/202243940',
             'credit':'ESA/Gaia/DPAC · CC BY-NC 3.0 IGO · selected, reordered, reprojected',
             'terms':'https://www.cosmos.esa.int/web/gaia-users/license'}
        ],
        'sha256':{name:sha(output/name) for name in ['stars.json','planets.json']}
    })


if __name__ == '__main__':
    run()
