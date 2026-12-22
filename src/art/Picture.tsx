import { useState } from 'react'

const descriptions = {
  'first-light': 'Lumen above Earth at dawn.',
  earth: 'A thin blue glow surrounds Earth above the clouds and ocean.',
  venus: 'Clouds cover Venus.',
  whale: 'A smiling blue crayon whale under the sun, drawn on torn paper.',
  return: 'Two blue whales leap beneath a gold star.',
  harbour: 'Waves below the harbour at sunset.',
}
type Art = keyof typeof descriptions
export function usePicture(id: Art) {
  const [missing, fail] = useState<Art>()
  const [attempt, tryAgain] = useState(0)
  const src = '/art/' + id + '.png' + (attempt ? '?retry=' + attempt : '')
  const image = { src, alt: descriptions[id], onError: () => fail(id) }
  const warning =
    missing === id ? (
      <div className="missing-art" role="status">
        <p>Illustration unavailable · {image.alt}</p>
        <button
          className="text"
          onClick={() => {
            fail(undefined)
            tryAgain((n) => n + 1)
          }}
        >
          Retry illustration
        </button>
      </div>
    ) : null
  return { image, warning }
}
export function Picture({ id, alt, cover = false }: { id: Art; alt?: string; cover?: boolean }) {
  const { image, warning } = usePicture(id)
  return (
    warning ?? <img {...image} className={cover ? 'cover-art' : undefined} alt={alt ?? image.alt} />
  )
}
