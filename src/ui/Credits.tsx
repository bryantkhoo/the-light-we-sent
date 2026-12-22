export function Credits() {
  return (
    <details className="credits">
      <summary>Credits and data</summary>
      <div className="stack">
        <p>
          <b>First Light</b> · An original story. Six illustrations made with OpenAI image
          generation. Lumen, the rotating worlds and the music are drawn or synthesized here on your
          device.
        </p>
        <p>
          The sky uses ESA/Gaia/DPAC DR3. Planet properties come from the NASA Exoplanet Archive.
          The archival light curve comes from NASA Kepler via MAST.
        </p>
        <p>
          The atmosphere exercises are simulated. A reconstruction shows one way a planet might
          look. Its surface remains unknown.
        </p>
        <small>
          Noncommercial prototype · Gaia data under CC BY-NC 3.0 IGO. IBM Plex Mono under SIL OFL
          1.1.
        </small>
        <a href="/credits.txt" target="_blank" rel="noreferrer">
          Full credits and licences · local text ↗
        </a>
      </div>
    </details>
  )
}
