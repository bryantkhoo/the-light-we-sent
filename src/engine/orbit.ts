// Two-body, face-on illustration. Time zero is a *chosen* periapsis.
// Geometry relative to the centre of the ellipse. The star is at (+ae, 0).
export function orbitPoint(fraction: number, e: number) {
  if (!Number.isFinite(fraction) || !(e >= 0 && e < 1))
    throw new Error('A bound ellipse requires 0 ≤ e < 1.')
  const mean = (fraction - Math.floor(fraction)) * Math.PI * 2
  // Monotone on bound ellipses. Bisection also works very near e=1.
  let lo = 0,
    hi = Math.PI * 2
  for (let i = 0; i < 48; i++) {
    const E = (lo + hi) * 0.5
    if (E - e * Math.sin(E) > mean) hi = E
    else lo = E
  }
  const E = (lo + hi) * 0.5
  const x = Math.cos(E),
    y = -Math.sqrt(1 - e * e) * Math.sin(E)
  return { x, y, radius: 1 - e * x }
}
