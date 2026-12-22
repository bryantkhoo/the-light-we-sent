import { terrain } from './terrain'
import type { Model } from '../engine/worlds'

self.onmessage = (event: MessageEvent<Model>) => {
  const texture = terrain(event.data)
  self.postMessage(texture, {
    transfer: [texture.height.buffer, texture.detail.buffer, texture.clouds.buffer],
  })
}
