import { createRoot } from 'react-dom/client'
import '@fontsource/ibm-plex-mono/latin-400.css'
import { useState } from 'react'
import { practice } from './data/practice'

function Opening() {
  const [live, activate] = useState(false)
  return (
    <main style={{ fontFamily: 'IBM Plex Mono', textAlign: 'center', marginTop: '30vh' }}>
      <h1 style={{ fontWeight: 400, letterSpacing: '.2em' }}>The Light We Sent</h1>
      {live ? (
        <p>
          Lumen · {practice.label} · {practice.flux.length} observations ready
        </p>
      ) : (
        <button onClick={() => activate(true)}>Begin</button>
      )}
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<Opening />)
