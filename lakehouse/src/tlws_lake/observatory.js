'use strict'
const $ = (id) => document.getElementById(id)
const data = JSON.parse($('data').textContent)
const catalog = data.planets.map(
  ([
    id,
    name,
    host,
    method,
    r,
    m,
    rs,
    ms,
    mm,
    rl,
    ml,
    period,
    pc,
    g,
    gs,
    match,
    split,
    star,
    pl,
  ]) => ({
    id,
    name,
    host,
    method,
    r,
    m,
    rs,
    ms,
    mm,
    rl,
    ml,
    period,
    pc,
    g,
    gs,
    match,
    split,
    star,
    pl,
  }),
)
const routes = data.missions.map((trip) => ({
  ...trip,
  world: catalog.find((w) => w.id === trip.planet_id),
}))
const ctx = document.querySelector('canvas').getContext('2d')
const canvas = ctx.canvas
const amber = '#ffbd78',
  mint = '#88dccc',
  soft = '#b3c4cf',
  dusk = '#344451',
  purple = '#a29fe8'
const fmt = (v, n = 2) =>
  v == null ? 'Unknown' : v.toLocaleString('en-US', { maximumFractionDigits: n })
const yearLabel = (t) => t.toFixed(2).replace(/\.00$/, '')
const measured = (w) => !!w.split && w.split !== 'inference'
const limit = (v, flag, n = 2) =>
  v == null ? 'Unknown' : (flag === 1 ? '≤ ' : flag === -1 ? '≥ ' : '') + fmt(v, n)
const pcLy = 3.26156
let draw = () => {},
  focusPlanet =
    catalog.find((w) => w.name === 'Kepler-10 b') || catalog.find(measured) || catalog[0]
let target = routes[1]
function node(tag, parent, text, cls) {
  const element = document.createElement(tag)
  if (text !== undefined) element.textContent = text
  if (cls) element.className = cls
  if (parent) parent.append(element)
  return element
}
function link(parent, label, href) {
  const a = node('a', parent, label)
  a.href = href
  return a
}
function page(kicker, title, lead) {
  $('kicker').textContent = kicker
  document.querySelector('h1').textContent = title
  $('lead').textContent = lead
  for (const id of ['controls', 'legend', 'facts', 'learn', 'note', 'shortcuts', 'list'])
    $(id).replaceChildren()
  $('list').removeAttribute('role')
  $('plot').hidden = false
  canvas.onpointermove = canvas.onpointerleave = canvas.onclick = null
  $('tip').hidden = true
  draw = () => {}
}
function details(kind, title, rows, description) {
  $('tag').textContent = kind
  $('heading').textContent = title
  $('facts').replaceChildren()
  const items = node('dl', $('facts'))
  for (const [name, value] of rows) {
    const row = node('div', items)
    node('dt', row, name)
    node('dd', row, value)
  }
  $('note').replaceChildren()
  node('p', $('note'), description)
  $('shortcuts').replaceChildren()
}
function learn(title, copy) {
  const el = node('article', $('learn'))
  node('h3', el, title)
  node('p', el, copy)
}
function legend(...rows) {
  $('legend').replaceChildren()
  rows.forEach(([color, text]) => node('span', $('legend'), text).style.setProperty('--key', color))
}
function choices(list, chosen, change, parent = $('controls')) {
  const group = node('div', parent, undefined, 'choices')
  const buttons = list.map((title, i) => {
    const button = node('button', group, title)
    button.setAttribute('aria-pressed', i === chosen)
    button.onclick = () => {
      buttons.forEach((b, k) => b.setAttribute('aria-pressed', k === i))
      change(i)
    }
    return button
  })
  return buttons
}
function slider(label, max, initial, update, parent = $('controls')) {
  const w = node('label', parent, label, 'field wide')
  const s = node('input', w)
  s.type = 'range'
  s.min = 0
  s.max = max
  s.value = initial
  s.oninput = () => update(+s.value)
  return s
}
function search(placeholder, onEdit) {
  const q = node('input', $('controls'))
  q.type = 'search'
  q.autocomplete = 'off'
  q.placeholder = placeholder
  q.setAttribute('aria-label', placeholder)
  q.oninput = () => onEdit(q.value.trim().toLowerCase())
  q.onkeydown = (e) => {
    if (e.key === 'Escape') {
      q.value = ''
      onEdit('')
    }
  }
  return q
}
function size(description) {
  const { width: w, height: h } = canvas.getBoundingClientRect()
  const d = Math.min(2, devicePixelRatio || 1)
  canvas.width = Math.round(w * d)
  canvas.height = Math.round(h * d)
  canvas.setAttribute('aria-label', description)
  ctx.setTransform(d, 0, 0, d, 0, 0)
  ctx.font = '12px ui-monospace, monospace'
  ctx.textBaseline = 'middle'
  return [w, h]
}
function line(x, y, u, v, color, width = 1) {
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(u, v)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}
function disk(x, y, r, color, ring = false) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, 2 * Math.PI)
  if (ring) {
    ctx.strokeStyle = color
    ctx.lineWidth = 1.5
    ctx.stroke()
  } else {
    ctx.fillStyle = color
    ctx.fill()
  }
}
function text(label, x, y, align = 'left', color = soft) {
  ctx.fillStyle = color
  ctx.textAlign = align
  ctx.fillText(label, x, y)
}
function grid(desc, xLabel, yLabel, xs, ys, log = false) {
  const [w, h] = size(desc)
  const left = Math.ceil(Math.max(46, ...ys.map((t) => ctx.measureText(fmt(t, 4)).width + 11))),
    right = w - Math.ceil(Math.max(20, ctx.measureText(fmt(xs.at(-1), 3)).width / 2 + 3)),
    top = 39,
    bottom = h - 51
  const map = (v, vs) => {
    const f = log ? Math.log : (n) => n
    return (f(v) - f(vs[0])) / (f(vs.at(-1)) - f(vs[0]))
  }
  const x = (v) => left + map(v, xs) * (right - left),
    y = (v) => bottom - map(v, ys) * (bottom - top)
  text(yLabel, 0, 11, 'left', mint)
  text(xLabel, (left + right) / 2, h - 8, 'center', mint)
  for (const [i, a] of xs.entries()) {
    line(x(a), top, x(a), bottom, dusk)
    if (w >= 460 || i % 2 === 0 || i === xs.length - 1) text(fmt(a, 3), x(a), bottom + 16, 'center')
  }
  for (const b of ys) {
    line(left, y(b), right, y(b), dusk)
    text(fmt(b, 4), left - 8, y(b), 'right')
  }
  return { x, y, w, h, top, bottom, left, right }
}
function locate(points, select) {
  function find(e) {
    const b = canvas.getBoundingClientRect(),
      x = e.clientX - b.left,
      y = e.clientY - b.top
    let best = 18 ** 2,
      pt
    for (const p of points) {
      const d = (p.x - x) ** 2 + (p.y - y) ** 2
      if (d < best) {
        pt = p
        best = d
      }
    }
    return pt
  }
  canvas.onpointermove = (e) => {
    const p = find(e),
      tip = $('tip')
    tip.hidden = !p
    if (!p) return
    tip.textContent = p.label
    tip.style.left = Math.max(0, Math.min(canvas.clientWidth - tip.offsetWidth, p.x + 12)) + 'px'
    tip.style.top = Math.max(0, p.y - tip.offsetHeight - 7) + 'px'
  }
  canvas.onpointerleave = () => ($('tip').hidden = true)
  canvas.onclick = (e) => {
    const p = find(e)
    if (p) {
      $('tip').hidden = true
      select(p.datum)
    }
  }
}
function listMode(results, label, secondary, choose) {
  $('list').replaceChildren()
  $('plot').hidden = true
  if (!results.length) {
    node('p', $('list'), 'No matches. Try a shorter name.')
    return
  }
  for (const r of results.slice(0, 5)) {
    const b = node('button', $('list'), label(r))
    node('small', b, secondary(r))
    b.onclick = () => choose(r)
  }
  if (results.length > 5)
    node(
      'p',
      $('list'),
      fmt(results.length) + ' matches. Type more of the name to narrow the list.',
    )
}
function worlds() {
  page(
    '01  /  The observatory · ' + fmt(catalog.length) + ' planets',
    'Same size, different mass',
    'Pick a point or search by name. Even planets of the same size can have very different masses. On these scales, equal distances represent equal ratios.',
  )
  let mode = 0
  const presets = ['Reported pairs', 'Include estimates']
  choices(presets, mode, (i) => {
    mode = i
    clear()
    draw()
  })
  function clear() {
    q.value = ''
    $('list').replaceChildren()
    $('plot').hidden = false
  }
  const q = search('Find a planet or star', (value) => {
    if (!value) {
      clear()
      draw()
      return
    }
    const matches = catalog.filter((w) => (w.name + ' ' + w.host).toLowerCase().includes(value))
    listMode(
      matches,
      (w) => w.name,
      (w) => w.host,
      (w) => {
        focusPlanet = w
        clear()
        draw()
      },
    )
  })
  draw = () => {
    if ($('plot').hidden) return
    const selected = focusPlanet
    const points = []
    const rows = catalog.filter(
      (w) =>
        w.r > 0 && w.m > 0 && !w.rl && !w.ml && w.mm !== 'Msini' && (measured(w) || mode === 1),
    )
    const { x, y, w, left, right, top, bottom } = grid(
      fmt(rows.length) + ' mass and radius pairs on logarithmic axes. Search for exact values.',
      'Radius · Earth radii',
      'Mass · Earth masses',
      [0.1, 0.3, 1, 3, 10, 30, 100],
      [0.01, 0.1, 1, 10, 100, 1000, 10000, 100000],
      true,
    )
    const lineX = 1
    ctx.setLineDash([2, 5])
    line(x(lineX), top, x(lineX), bottom, amber)
    line(left, y(1), right, y(1), amber)
    ctx.setLineDash([])
    let outside = 0
    for (const row of rows) {
      const X = x(row.r),
        Y = y(row.m)
      if (X < left || X > right || Y < top || Y > bottom) {
        outside++
        continue
      }
      const confirmed = measured(row)
      disk(X, Y, confirmed ? (w < 440 ? 1.7 : 2.45) : 1.65, confirmed ? '#80decb91' : '#a29fe85f')
      points.push({ x: X, y: Y, label: row.name, datum: row })
    }
    disk(x(1), y(1), 4, amber)
    text('Earth', x(1) - 9, y(1) + 13, 'right', amber)
    const active = points.find((p) => p.datum === selected)
    if (active) {
      disk(active.x, active.y, 5, amber)
      disk(active.x, active.y, 10, amber, true)
    }
    locate(points, (row) => {
      focusPlanet = row
      draw()
    })
    const labels = [
      [mint, fmt(rows.filter(measured).length) + ' reported pairs'],
      [amber, 'Earth & selection'],
    ]
    if (mode)
      labels.push([purple, fmt(rows.filter((w) => !measured(w)).length) + ' other estimates'])
    if (outside) labels.push([soft, fmt(outside) + ' outside axes'])
    legend(...labels)
    const p = selected
    const mass = p.m == null ? 'Unknown' : limit(p.m, p.ml, 3) + ' M⊕'
    const radius = p.r == null ? 'Unknown' : limit(p.r, p.rl, 3) + ' R⊕'
    details(
      p.split === 'test' ? 'Held out of training' : p.method || 'Archive planet',
      p.name,
      [
        ['Host', p.host],
        ['Radius', radius + (p.r != null ? ' · ' + p.rs : '')],
        [
          'Mass',
          mass +
            (p.m != null
              ? ' · ' +
                (p.mm === 'Msini' ? 'minimum' : p.mm === 'M-R relationship' ? 'model' : p.ms)
              : ''),
        ],
        ['Orbit', p.period ? limit(p.period, p.pl, 3) + ' days' : 'Unknown'],
        ['Gravity', p.g ? fmt(p.g) + ' g · ' + p.gs : 'Unknown'],
        ['Distance', p.pc ? fmt(p.pc * pcLy, 1) + ' ly' : 'Unknown'],
      ],
      (!active ? 'Outside this plot. ' : '') +
        (p.mm === 'Msini' && p.m
          ? 'A wobble tells us a minimum mass here. The unknown tilt prevents a unique gravity estimate.'
          : p.rs === 'estimated'
            ? 'The radius comes from a model. An illustration can use it for scale, but it does not tell us what the surface looks like.'
            : p.mm === 'M-R relationship'
              ? 'This mass was inferred from radius. Counting it as a training label would teach a model to copy an earlier model.'
              : 'One Earth mass is the mass of our planet. Surface gravity depends on both mass and radius. Water on this world remains unknown.'),
    )
    if (p.match === 'DR3 cross-ID') link($('shortcuts'), 'Locate its star →', '#sky')
  }
  learn(
    'Read the spread',
    'A world twice Earth’s radius has eight times its volume. Its mass depends on what fills that space. Gas, rock and metal have different densities.',
  )
  const m = data.model
  if (m) {
    const result = m.models.power_law
    learn(
      'A test on new stars',
      fmt(m.split.test.planets) +
        ' planets around ' +
        fmt(m.split.test.hosts) +
        ' stars were held out. The two models saw radius alone. All planets orbiting one host stayed together.',
    )
    learn(
      'Why keep the gaps?',
      'The power law’s median mass error was a factor of ' +
        fmt(result.median_error_factor) +
        '. Its 90% interval spans the estimate divided and multiplied by ' +
        fmt(result.interval_factor) +
        '. The game leaves those masses unknown.',
    )
  } else {
    learn(
      'Read a limit',
      '≤ and ≥ indicate an upper or lower bound. The plot omits one-sided limits and minimum masses. A search still finds those planets.',
    )
    learn(
      'Try a route',
      'Search for Ross 128 b. A reported minimum mass and an estimated radius can set the scale for a drawing. They cannot confirm a rocky surface.',
    )
  }
}
function sky() {
  page(
    '02  /  Gaia DR3 · ICRS J2016.0',
    'Where is home?',
    'This is the sky as seen from Earth. Select a star to find its distance. The ring marks the chosen star, even if it is too faint for the naked eye.',
  )
  let selected =
    data.stars.find((s) => s[0] === focusPlanet.star) ||
    data.stars.find((s) => s[0] === target.world.star)
  const byId = new Map(data.stars.map((s) => [s[0], s]))
  const hosts = new Map(
    catalog.filter((w) => w.match === 'DR3 cross-ID').map((w) => [w.star, w.host]),
  )
  const name = (s) => hosts.get(s[0]) || 'Gaia ' + s[0]
  const options = choices(
    routes.map((t) => t.world.host),
    routes.findIndex((t) => t.world.star === selected[0]),
    (i) => {
      target = routes[i]
      select(byId.get(target.world.star))
    },
  )
  function select(star) {
    selected = star
    q.value = ''
    $('list').replaceChildren()
    $('plot').hidden = false
    options.forEach((b, i) => b.setAttribute('aria-pressed', routes[i].world.star === star[0]))
    draw()
  }
  const q = search('Star name or Gaia ID', (value) => {
    if (!value) {
      select(selected)
      return
    }
    const matches = data.stars.filter(
      (s) => s[0].includes(value) || name(s).toLowerCase().includes(value),
    )
    listMode(matches, name, (s) => fmt(s[4], 2) + ' pc', select)
  })
  draw = () => {
    if ($('plot').hidden) return
    const [w, h] = size(
      'A Hammer projection of ' +
        fmt(data.stars.length) +
        ' stars. North is up. Search by Gaia identifier to read a position.',
    )
    const points = [],
      cx = w / 2,
      cy = h / 2,
      scale = Math.min((w - 26) / 2, h - 42)
    function xy(ra, dec) {
      const a = ((((ra + 180) % 360) - 180) * Math.PI) / 180,
        d = (dec * Math.PI) / 180
      const f = Math.sqrt(1 + Math.cos(d) * Math.cos(a / 2))
      return [
        cx - (scale * Math.cos(d) * Math.sin(a / 2)) / f,
        cy - (0.5 * scale * Math.sin(d)) / f,
      ]
    }
    const trace = (fn) => {
      ctx.beginPath()
      for (let i = 0; i <= 240; i++) {
        const [x, y] = fn(i / 240)
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.lineWidth = 0.8
      ctx.strokeStyle = '#26394b'
      ctx.stroke()
    }
    for (let i = -180; i <= 180; i += 30) trace((t) => xy(i === 180 ? 179.999 : i, t * 180 - 90))
    for (let j = -75; j <= 75; j += 15) trace((t) => xy(t * 359.999 - 180, j))
    let focus
    for (const s of data.stars) {
      const [x, y] = xy(s[1], s[2])
      const radius = Math.max(0.65, Math.min(3.6, (8 - s[3]) * 0.34 + 0.48)) * (w < 440 ? 0.76 : 1)
      disk(x, y, radius, s[3] < 3 ? '#fff3d9' : s[3] < 5 ? '#cae4edcc' : '#abcbdb94')
      const pt = { x, y, label: name(s), datum: s }
      if (s === selected) focus = pt
      points.push(pt)
    }
    disk(focus.x, focus.y, 3, amber)
    disk(focus.x, focus.y, 10, amber, true)
    text('N', cx, cy - scale / 2 - 12, 'center', mint)
    text('S', cx, cy + scale / 2 + 12, 'center', mint)
    locate(points, select)
    legend(
      [soft, fmt(data.stars.length) + ' sources'],
      [amber, 'Selected star'],
      [mint, 'Right ascension increases to the left'],
    )
    const [id, ra, dec, g, pc, tile] = selected
    details(
      'Catalogue position',
      name(selected),
      [
        ['Distance', fmt(pc * pcLy) + ' ly'],
        ['Parallax', fmt(1000 / pc, 3) + ' mas'],
        ['Right ascension', fmt(ra, 4) + '°'],
        ['Declination', fmt(dec, 4) + '°'],
        ['Magnitude G', fmt(g, 3)],
        ['Sky tile', tile],
      ],
      'From this star, look toward ' +
        fmt((ra + 180) % 360, 3) +
        '°, ' +
        fmt(-dec, 3) +
        '° to find the Sun in this fixed map. The light takes ' +
        fmt(pc * pcLy) +
        ' years to reach you.',
    )
    node('code', $('note'), 'Gaia DR3 ' + id)
  }
  learn(
    'How far away?',
    'As Earth orbits, nearby stars seem to shift against more distant ones. A parallax of 100 milliarcseconds puts a star roughly 10 parsecs away.',
  )
  learn(
    'A deliberately sparse sky',
    'The selection includes bright nearby stars and deeper patches near the three lines of sight. The gaps are in this extract. The Milky Way continues beyond them.',
  )
  learn(
    'Look back',
    'Earth sits too close to the Sun to resolve on this map. The game’s Solar System diagram enlarges those separations and uses illustrative orbital positions.',
  )
}

function curves() {
  page(
    '03  /  ' + fmt(data.counts.samples) + ' exposures',
    'A dip in the light',
    'A planet may briefly hide a little starlight as it passes in front. Start with Kepler. Pick one dip, then move to the next. How many days apart are they?',
  )
  let product = data.curves[0],
    zoom = false,
    index = 0
  function initial() {
    index = product.series.reduce(
      (best, row, i) =>
        row[1] !== null && row[1] < (product.series[best][1] ?? Infinity) ? i : best,
      0,
    )
  }
  initial()
  choices(
    data.curves.map((c) => c.name),
    0,
    (i) => {
      product = data.curves[i]
      initial()
      range.max = product.series.length - 1
      draw()
    },
  )
  choices(['All days', 'Close up'], 0, (i) => {
    zoom = i === 1
    draw()
  })
  const range = slider('Sample', product.series.length - 1, index, (i) => {
    index = i
    draw()
  })
  function pick(i) {
    index = i
    draw()
  }
  draw = () => {
    const { series, dt, source, bjd, accepted } = product
    range.value = index
    const [time, reading, bits] = series[index]
    const current = time ?? (series[0][0] ?? 0) + index * dt
    const clean = series.filter((p) => p[0] != null)
    const start = clean[0][0],
      end = clean.at(-1)[0]
    const span = zoom ? Math.min(0.6, end - start) : end - start
    const t0 = Math.max(start, Math.min(end - span, current - span / 2))
    const points = []
    // A quality-rejected cadence stays in the time axis. No interpolated line crosses a gap.
    const samples = series
      .map(([t, y], i) => ({ t, y, i }))
      .filter((s) => s.t != null && s.t >= t0 - 0.000001 && s.t <= t0 + span + 0.000001)
    const ys = samples
      .filter((s) => s.y !== null)
      .map((s) => s.y)
      .sort((a, b) => a - b)
    const normal = ys.length ? ys : [0.99, 1.01]
    const low = Math.min(normal[0], 0.9998),
      high = Math.max(normal.at(-1), 1.0002)
    const height = high - low
    const xt = Array.from({ length: 5 }, (_, k) => t0 + (k * span) / 4)
    const yt = Array.from({ length: 5 }, (_, k) => low - height * 0.07 + (k * height * 1.14) / 4)
    const { x, y, top, bottom, left, right } = grid(
      product.name +
        ', ' +
        fmt(accepted) +
        ' accepted of ' +
        fmt(series.length) +
        '. Use the sample slider for individual values.',
      'Days after BJD ' + bjd + ' · TDB',
      'Relative brightness',
      xt,
      yt,
    )
    line(left, y(1), right, y(1), mint)
    let last
    for (const s of samples) {
      const X = x(s.t)
      if (s.y === null) {
        line(X, top, X, bottom, '#8f9fa51f', Math.max(1, (dt / span) * (right - left)))
        last = null
        continue
      }
      const Y = y(s.y)
      if (last && s.t - last.t < dt * 1.5 && last.i === s.i - 1 && samples.length < 1500)
        line(x(last.t), y(last.y), X, Y, '#a3e8dc6b')
      disk(X, Y, samples.length > 1100 ? 0.7 : samples.length > 120 ? 1.5 : 3.1, '#a8eee0b3')
      points.push({ x: X, y: Y, label: fmt(s.t, 5) + ' d  ·  ' + fmt(s.y, 6), datum: s.i })
      last = s
    }
    if (time !== null) {
      line(x(time), top, x(time), bottom, amber)
      if (reading !== null) {
        disk(x(time), y(reading), 3, amber)
        disk(x(time), y(reading), 7, amber, true)
      }
    }
    locate(points, pick)
    range.setAttribute(
      'aria-valuetext',
      'Sample ' +
        (index + 1) +
        ', day ' +
        fmt(time, 6) +
        ', ' +
        (reading === null ? 'unavailable' : fmt(reading, 6)),
    )
    legend([mint, 'Flux ÷ valid median'], [soft, 'Masked samples'], [amber, 'Selected cadence'])
    details(
      (source === 'kepler-q0' ? 'Kepler Q0' : 'TESS Sector 1') + ' · DR' + product.release,
      product.name,
      [
        ['Sample', fmt(index + 1) + ' / ' + fmt(series.length)],
        ['Time', fmt(time, 6) + (time == null ? '' : ' d')],
        ['Relative flux', reading == null ? 'Masked' : fmt(reading, 7)],
        ['Quality bits', bits],
        ['Typical flux', fmt(product.median, 2) + ' e⁻/s'],
        ['Usable', fmt(accepted) + ' of ' + fmt(series.length)],
      ],
      reading === null
        ? 'The quality flag, timestamp, flux or error failed a check. An empty sample gives no brightness measurement.'
        : source === 'kepler-q0'
          ? 'This is a separate calibration star. The four dips in this short observation line up about every 2.47 days. You can test that spacing in the game.'
          : 'This TESS record is for research. A single low reading could reflect noise, stellar activity or a transit. Look for a repeating change over several exposures.',
    )
    const ends = node('div', $('shortcuts'), undefined, 'choices')
    const prev = node('button', ends, 'Previous')
    prev.disabled = index === 0
    prev.onclick = () => pick(index - 1)
    const next = node('button', ends, 'Next')
    next.disabled = index === series.length - 1
    next.onclick = () => pick(index + 1)
    if (source === 'kepler-q0') {
      const dips = JSON.parse(data.missions[0].calibration).centres
      const jump = node('button', ends, 'Next dip')
      jump.onclick = () => {
        const centre = dips.find((t) => t > current + 0.08) ?? dips[0]
        pick(
          series.reduce(
            (best, [t], i) =>
              t != null && Math.abs(t - centre) < Math.abs(series[best][0] - centre) ? i : best,
            0,
          ),
        )
      }
    }
  }
  learn(
    'Behind each point',
    'A telescope counts light over a short exposure. The series divides the corrected flux by its median. A reading of 0.99 means about one percent less light than usual.',
  )
  learn(
    'When the line breaks',
    'A gap means we did not use a reading. This extract keeps only samples with zero quality bits, a usable time, a finite flux and a nonnegative uncertainty.',
  )
  learn(
    'Two clocks',
    'Kepler and TESS subtract different numbers from Barycentric Julian Date. Add the offset under the chart to compare observations on the same time scale.',
  )
}
function letters() {
  page(
    '04  /  Simulated correspondence',
    'When will Earth hear?',
    'Amara was six when she sent her drawing in 2248. Choose a destination, then decide whether to wait eight years for another look. The extra time changes the age of the reader.',
  )
  let late = false
  choices(
    routes.map((r) => r.world.name),
    routes.indexOf(target),
    (i) => {
      target = routes[i]
      focusPlanet = target.world
      draw()
    },
  )
  choices(['Write now', 'Wait 8 years'], 0, (i) => {
    late = i === 1
    draw()
  })
  const years = slider('Earth year', 2320, 2248, (n) => {
    year = n
    draw()
  })
  years.min = 2200
  let year = 2248
  draw = () => {
    const trip = target[late ? 'wait' : 'now']
    const d = target.flight_ly
    const end = Math.ceil(trip.returned)
    years.max = end
    year = Math.min(year, end)
    years.value = year
    const [w, h] = size(
      'Earth timeline, ' +
        target.world.name +
        '. Earth receives the report in ' +
        yearLabel(trip.earth) +
        ' and the reply arrives in ' +
        yearLabel(trip.returned) +
        '.',
    )
    const x = (t) => 48 + ((w - 73) * (t - 2200)) / (end - 2200),
      y = (l) => h - 64 - (l * (h - 145)) / d
    const event = (t, l, label, below = false) => {
      disk(x(t), y(l), 4.7, amber)
      const align = x(t) < 100 ? 'left' : x(t) > w - 100 ? 'right' : 'center'
      text(label, x(t), y(l) + (below ? 22 : -23), align, amber)
    }
    text('Distance from Earth · ly', 1, 10, 'left', mint)
    text('Earth year', w / 2, h - 8, 'center', mint)
    for (let k = 0; k <= 4; k++) {
      const t = 2200 + Math.round(((end - 2200) * k) / 4)
      line(x(t), y(0), x(t), y(d), dusk)
      text(String(t), x(t), h - 29, 'center')
    }
    for (let k = 0; k <= 3; k++) {
      line(x(2200), y((k * d) / 3), x(end), y((k * d) / 3), dusk)
      text(fmt((k * d) / 3, 1), 39, y((k * d) / 3), 'right')
    }
    const arrival = 2200 + d / 0.2
    const received = Math.min(2260, 2248 + d)
    line(x(2200), y(0), x(arrival), y(d), mint, 2)
    line(x(arrival), y(d), x(end), y(d), mint, 2)
    line(x(2248), y(0), x(received), y(received - 2248), purple, 2)
    line(x(trip.sent), y(d), x(trip.earth), y(0), amber, 2)
    line(x(trip.earth), y(0), x(trip.returned), y(d), amber, 2)
    event(2248, 0, w > 410 ? 'Drawing' : '2248')
    event(trip.sent, d, 'Send')
    if (w > 390) event(trip.earth, 0, 'Read')
    line(x(year), y(0), x(year), y(d), '#f7f8f790')
    disk(x(year), y(Math.min(d, (year - 2200) * 0.2)), 5, mint)
    for (const [start, stop, l] of [
      [2248, received, year - 2248],
      [trip.sent, trip.earth, d - year + trip.sent],
      [trip.earth, trip.returned, year - trip.earth],
    ]) {
      if (year >= start && year <= stop) disk(x(year), y(l), 6, start === 2248 ? purple : amber)
    }
    text(String(year), x(year), 39, 'center', '#fff')
    legend([mint, 'Lumen · 0.2 c'], [purple, 'Drawing from Earth'], [amber, 'Report and reply'])
    details(
      'Forecast · Earth year ' + year,
      target.world.name,
      [
        ['Distance', fmt(d) + ' ly'],
        ['Enter orbit', yearLabel(arrival)],
        ['Drawing arrives', yearLabel(received)],
        ['Report sent', yearLabel(trip.sent)],
        ['Earth receives', yearLabel(trip.earth)],
        ['Amara’s age', Math.floor(trip.earth - 2242)],
        ['Reply arrives', yearLabel(trip.returned)],
      ],
      year < 2248
        ? 'The drawing has yet to leave Earth. Lumen is ' +
            fmt(Math.min(d, (year - 2200) * 0.2)) +
            ' light-years from home.'
        : year < received
          ? 'Amara’s drawing is travelling at light speed. It has covered ' +
            fmt(year - 2248) +
            ' light-years.'
          : year < trip.sent
            ? 'The drawing has caught up. Lumen still has to finish the journey or the observation before replying.'
            : year < trip.earth
              ? 'Lumen has sent the report. It will take ' +
                fmt(trip.earth - year) +
                ' more years to reach Earth.'
              : year < trip.returned
                ? 'Earth has the report. A reply is still on its way.'
                : 'The reply has reached Lumen. These are fictional events at real catalogue distances.',
    )
    link($('shortcuts'), 'Locate this star →', '#sky')
  }
  learn(
    'One Earth year',
    'Light travels one light-year in one year. At one fifth of light speed, Lumen takes five years to cover the same distance.',
  )
  learn(
    'A moving receiver',
    'On the longest trip the drawing catches Lumen in flight. Solve 0.2 × (year − 2200) = year − 2248. They meet in 2260, twelve light-years from Earth.',
  )
  learn(
    'What we assume',
    'Amara replies as soon as the report arrives. The model counts Earth years, ignores acceleration and holds the stars in fixed positions.',
  )
}
function sources() {
  page(
    '05  /  ' + data.program + ' · ' + data.snapshot.slice(0, 12),
    'Trace a measurement',
    'The archive receipts identify the original products. Each digest changes when the file changes. The report contains no player data.',
  )
  $('plot').hidden = true
  const files = data.sources
  function select(i) {
    const f = files[i]
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', k === i))
    details(
      'Source receipt',
      f.label,
      [
        ['Retrieved UTC', f.retrieved.slice(0, 10)],
        ['Records', fmt(f.records)],
        ['Size', fmt(f.bytes / 1048576, 3) + ' MiB'],
        ['Delta version', data.versions['bronze.source_files']],
      ],
      f.credit,
    )
    node('code', $('note'), 'SHA-256  ' + f.sha256)
    link($('shortcuts'), 'Terms and attribution ↗', f.terms)
    if (f.doi) link($('shortcuts'), 'Source DOI ↗', 'https://doi.org/' + f.doi)
  }
  const buttons = files.map((f, i) => {
    const b = node('button', $('list'), f.source)
    node('small', b, fmt(f.records) + ' records')
    b.onclick = () => select(i)
    return b
  })
  node('span', $('controls'), 'Archive products · ' + files.length, 'kicker')
  const c = data.counts
  legend(
    [mint, fmt(c.planets) + ' planets'],
    [soft, fmt(c.positions) + ' sky positions'],
    [amber, fmt(c.samples - c.accepted) + ' masked samples'],
  )
  draw = () => {}
  select(0)
  learn(
    'Landing and Bronze',
    'The full files stay in a local archive. Bronze keeps the receipt, selected scientific columns, source row numbers and original quality flags.',
  )
  learn(
    'Silver',
    'Validated properties keep their units, citations and signed uncertainties. ' +
      fmt(c.rejected) +
      ' checks went to quarantine. ' +
      fmt(data.hosts.ambiguous ?? 0) +
      ' ambiguous host matches were excluded from navigation.',
  )
  learn(
    'Gold',
    'The catalogue, star tiles and three mission checks are derived from these snapshots. Atmosphere puzzles are simulations. Gaia data are licensed under CC BY-NC 3.0 IGO.',
  )
}
const views = { worlds, sky, curves, letters, sources }
function openView() {
  let id = location.hash.slice(1)
  if (!Object.hasOwn(views, id)) id = 'worlds'
  for (const a of document.querySelectorAll('nav a')) {
    if (a.hash === '#' + id) a.setAttribute('aria-current', 'page')
    else a.removeAttribute('aria-current')
  }
  views[id]()
  draw()
}
$('stamp').textContent = 'Snapshot ' + data.snapshot.slice(0, 12)
window.addEventListener('hashchange', openView)
window.addEventListener('resize', () => requestAnimationFrame(() => draw()))
openView()
