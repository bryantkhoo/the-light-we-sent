import { fields, manifest, type Key, type Planet } from '../data/catalogue'
import { date } from '../engine/clock'

export function Sources({ planet: p }: { planet: Planet }) {
  const { source: s } = p
  return (
    <article className="stack sources">
      <header>
        <div className="eyebrow">
          Catalogue · {manifest.id} · {p.method}
        </div>
        <h2>{p.name}</h2>
      </header>
      <p>
        Gaia measured a parallax of {s.parallax.toFixed(3)} ± {s.error.toFixed(3)} milliarcseconds.
        Lumen uses that small apparent shift to estimate how far to travel.
      </p>
      <p className="dim">
        Distance ≈ 1,000 ÷ parallax = {s.pc.toFixed(5)} parsecs. Multiply by 3.26156 for{' '}
        <b>{date(p.ly)} light-years</b>. The older archive distance is kept below for comparison.
      </p>
      <small>
        ESA/Gaia/DPAC · DR3 {s.id} · ICRS J2016.0
        <br />
        Right ascension {s.ra.toFixed(5)}° · Declination {s.dec.toFixed(5)}°
      </small>
      <table>
        <caption>NASA Exoplanet Archive · {p.nasaId}</caption>
        <thead>
          <tr>
            <th>Property</th>
            <th>Value</th>
            <th>Evidence</th>
            <th>Reference</th>
          </tr>
        </thead>
        <tbody>
          {(Object.keys(fields) as Key[]).map((k) => {
            const v = p.properties[k]
            return (
              <tr key={k}>
                <td>
                  {k === 'pl_bmasse' && p.massMethod === 'Msini' ? 'Minimum mass' : fields[k][0]}
                </td>
                <td>
                  {v.limit === 1 ? '< ' : v.limit === -1 ? '> ' : ''}
                  {v.value ?? 'Unknown'} {v.unit === '1' ? '' : v.unit}
                  {v.value !== null && (
                    <small>
                      {v.upper !== null || v.lower !== null
                        ? `+${v.upper ?? '?'} / ${v.lower ?? '?'}`
                        : 'Error unknown'}
                    </small>
                  )}
                </td>
                <td>{v.status}</td>
                <td>
                  {v.url ? (
                    <a target="_blank" rel="noreferrer" href={v.url}>
                      {v.credit} ↗
                    </a>
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p>
        R⊕ and M⊕ use Earth as the unit of radius and mass. S⊕ is the light Earth receives. R☉ is
        the Sun’s radius. One au is roughly the Earth–Sun distance.
      </p>
      <p>
        Radius is an archive mass–radius estimate. The viewing angle limits what a minimum mass
        tells us. Equilibrium temperature is a model. Neither reveals the surface.
      </p>
      <small>
        External references open in a new tab. All readings needed for play are kept offline.
        ESA/Gaia/DPAC ·{' '}
        <a
          href="https://creativecommons.org/licenses/by-nc/3.0/igo/"
          rel="noreferrer"
          target="_blank"
        >
          CC BY-NC 3.0 IGO
        </a>{' '}
        ·{' '}
        <a href="https://doi.org/10.26133/NEA13" target="_blank" rel="noreferrer">
          NASA Exoplanet Archive
        </a>
      </small>
    </article>
  )
}
