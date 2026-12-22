import { useLayoutEffect, useRef } from 'react'

// React removes the trigger when an in-scene detail opens. Give keyboard
// users a safe first control, then restore the original trigger on return.
export function useSubview(view: boolean | string) {
  const last = useRef(view)
  const detail = useRef<HTMLButtonElement>(null)
  const triggers = useRef(new Map<string, HTMLButtonElement>())
  useLayoutEffect(() => {
    if (last.current === view) return
    const target = view ? detail.current : triggers.current.get(String(last.current))
    last.current = view
    if (!target) return
    target.focus({ preventScroll: true })
    target.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [view])
  const trigger =
    (key = 'true') =>
    (node: HTMLButtonElement | null) => {
      if (node) triggers.current.set(key, node)
      else triggers.current.delete(key)
    }
  return { detail, trigger }
}
