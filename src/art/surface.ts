import { useEffect, useState } from 'react'
import type { Model } from '../engine/worlds'
import { terrain, type Texture } from './terrain'

let latest: { model: Model; task: Promise<Texture> } | undefined

export function prepare(model: Model) {
  // Share the stationary relief between all Atlas layers and all revisions.
  if (latest?.model === model) return latest.task
  const task = new Promise<Texture>((resolve) => {
    let worker: Worker | undefined
    const fallback = () => {
      worker?.terminate()
      resolve(terrain(model))
    }
    try {
      worker = new Worker(new URL('./terrain.worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = (e: MessageEvent<Texture>) => {
        resolve(e.data)
        worker?.terminate()
      }
      worker.onerror = (e) => {
        e.preventDefault()
        fallback()
      }
      worker.postMessage(model)
    } catch {
      fallback()
    }
  })
  latest = { model, task }
  return task
}
export function useSurface(model: Model, wire: boolean) {
  const [result, setResult] = useState<{ model: Model; texture: Texture }>()
  useEffect(() => {
    if (wire) return
    let active = true
    prepare(model).then((texture) => {
      if (active) setResult({ model, texture })
    })
    return () => {
      active = false
    }
  }, [model, wire])
  return result?.model === model ? result.texture : undefined
}
