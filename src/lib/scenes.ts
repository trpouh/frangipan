import { BACK, FRONT, MID } from './almond'

/*
 * The drawn reward animations (components/Reward.tsx picks and plays them). Each scene builds its SVG once and
 * then draws the picture for any point in time, so it can be replayed, or shown finished for reduced motion.
 */

export interface Scene {
  /** seconds until nothing moves any more */
  len: number
  /** second of the big moment */
  peak: number
  draw(t: number): void
}

type Attrs = Record<string, string | number>
const NS = 'http://www.w3.org/2000/svg'
const set = (e: Element, a: Attrs) => { for (const k in a) e.setAttribute(k, String(a[k])) }
const el = (p: Element, tag: string, a: Attrs = {}) => {
  const e = document.createElementNS(NS, tag) as SVGElement
  set(e, a)
  p.appendChild(e)
  return e
}
/** how far `t` is between a and b, 0–1 */
const seg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)))
const mix = (a: number, b: number, p: number) => a + (b - a) * p
const out = (p: number) => 1 - (1 - p) ** 3
const inn = (p: number) => p * p
const io = (p: number) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2)
const back = (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2)
const bounce = (p: number) => {
  const n = 7.5625, d = 2.75
  if (p < 1 / d) return n * p * p
  if (p < 2 / d) return n * (p -= 1.5 / d) * p + 0.75
  if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + 0.9375
  return n * (p -= 2.625 / d) * p + 0.984375
}
/** fixed random numbers: every scene looks the same each time */
const rng = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647
const hexmix = (a: string, b: string, p: number) =>
  '#' + [1, 3, 5].map((i) => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), p)).toString(16).padStart(2, '0')).join('')

/** The almond of the app icon, centred on its own middle; returns a function that places it. */
function almond(p: Element) {
  const g = el(p, 'g'), i = el(g, 'g', { transform: 'translate(-256 -242)' })
  for (const [d, fill] of [[BACK, 'var(--almond-deep)'], [MID, 'var(--almond-mid)'], [FRONT, 'var(--almond)']]) el(i, 'path', { d, fill })
  return (x: number, y: number, r = 0, s = 1, o = 1, sy = s) => set(g, { transform: `translate(${x} ${y}) rotate(${r}) scale(${s * 0.1} ${sy * 0.1})`, opacity: o })
}

/** Pieces flying up and falling again; returns a function that draws them `tau` seconds after the burst. */
function burst(p: Element, n: number, seed: number, colors: string[]) {
  const r = rng(seed)
  const ps = Array.from({ length: n }, (_, i) => {
    const a = mix(-Math.PI * 0.93, -Math.PI * 0.07, r()), v = mix(170, 400, r())
    const al = i % 3 === 0 ? almond(p) : null
    const e = al ? null : el(p, 'circle', { r: mix(2.5, 6, r()), fill: colors[i % colors.length] })
    return { vx: Math.cos(a) * v * 0.7, vy: Math.sin(a) * v, rot: mix(-500, 500, r()), e, al, s: mix(0.6, 1, r()) }
  })
  return (x: number, y: number, tau: number) => ps.forEach((q) => {
    const px = x + q.vx * tau, py = y + q.vy * tau + 330 * tau * tau, o = tau <= 0 ? 0 : 1 - seg(tau, 1.1, 1.5)
    if (q.al) q.al(px, py, q.rot * tau, q.s, o)
    else if (q.e) set(q.e, { cx: px, cy: py, opacity: o })
  })
}

// ---------------------------------------------------------------- 1. blender
function blender(svg: SVGElement, id: string): Scene {
  const r = rng(11)
  const defs = el(svg, 'defs'), clip = el(defs, 'clipPath', { id: `${id}jug` })
  const JUG = 'M108 92 H232 L219 246 Q218 256 208 256 H132 Q122 256 121 246 Z'
  el(clip, 'path', { d: JUG })
  const shadow = el(svg, 'ellipse', { cx: 170, cy: 337, rx: 78, ry: 8, fill: '#dfe5f0' })
  const all = el(svg, 'g')
  el(all, 'path', { d: 'M228 120 H252 Q268 120 266 136 L260 196 Q258 210 244 210 H223', fill: 'none', stroke: '#a3bfee', 'stroke-width': 11, 'stroke-linecap': 'round' })
  el(all, 'path', { d: JUG, fill: '#eaf1fd' })
  const inside = el(all, 'g', { 'clip-path': `url(#${id}jug)` })
  const cream = el(inside, 'path')
  const bits = Array.from({ length: 26 }, () => ({ e: el(inside, 'circle', { r: mix(2, 5, r()) }), a: r() * 6.28, d: mix(8, 46, r()), h: r(), v: mix(12, 20, r()), c: r() > .5 ? '#cfa571' : '#e4c496' }))
  const blade = el(inside, 'g'); el(blade, 'path', { d: 'M-24 -7 L0 2 L24 -7 L20 2 L0 8 L-20 2 Z', fill: '#7a869f' })
  const rest = [[142, 232], [170, 236], [198, 231], [154, 210], [186, 208], [170, 186], [143, 190], [197, 186]]
  const nuts = rest.map(([x, y], i) => ({ x, y, r: mix(-70, 70, r()), at: .1 + i * .13, al: almond(all) }))
  el(all, 'path', { d: 'M122 104 L132 236', stroke: '#fff', 'stroke-width': 7, 'stroke-linecap': 'round', opacity: .85 })
  el(all, 'path', { d: JUG, fill: 'none', stroke: '#a3bfee', 'stroke-width': 5 })
  el(all, 'path', { d: 'M126 256 H214 L228 322 Q230 334 218 334 H122 Q110 334 112 322 Z', fill: '#3470d6' })
  el(all, 'path', { d: 'M126 256 H214 L216 266 H124 Z', fill: '#2a5db8' })
  const knob = el(all, 'g'); el(knob, 'circle', { r: 16, fill: '#f3dcba' }); el(knob, 'rect', { x: -2.5, y: -14, width: 5, height: 13, rx: 2.5, fill: '#14203a' })
  const lid = el(svg, 'g'); el(lid, 'rect', { x: -68, y: -14, width: 136, height: 18, rx: 7, fill: '#14203a' }); el(lid, 'rect', { x: -18, y: -28, width: 36, height: 16, rx: 6, fill: '#14203a' })
  const fly = burst(svg, 30, 5, ['#f3dcba', '#e4c496', '#a3bfee', '#cfa571'])
  return { len: 5.4, peak: 3.8, draw(t) {
    const on = seg(t, 1.85, 2.1) * (1 - seg(t, 3.55, 3.75)), turn = Math.max(0, t - 1.85)
    const sh = on * 2.6, sx = Math.sin(t * 75) * sh, sy = Math.cos(t * 61) * sh * .6
    const pop = seg(t, 3.8, 4.1), hop = Math.sin(pop * Math.PI) * -12
    set(all, { transform: `translate(${sx} ${sy + hop}) rotate(${Math.sin(t * 50) * on * .9} 170 330)` })
    set(shadow, { rx: 78 + hop * 1.2 })
    const mash = seg(t, 1.95, 3.0)
    nuts.forEach((n, i) => {
      const p = seg(t, n.at, n.at + .6), y = mix(-40, n.y, bounce(p)), spin = on * turn
      const ang = i * .8 + spin * 13, k = out(seg(t, 1.9, 2.3))
      const ox = 170 + Math.cos(ang) * (40 - i * 2), oy = 205 + Math.sin(ang * 1.3) * 34
      n.al(mix(n.x, ox, k), mix(y, oy, k), n.r + (1 - p) * 200 + spin * 700, mix(1.15, .25, mash), p > 0 ? 1 - seg(mash, .75, 1) : 0)
    })
    const lv = mix(262, 150, io(seg(t, 2.0, 3.4))), wave = 3 + on * 11
    let d = `M100 270 L100 ${lv}`
    for (let x = 100; x <= 240; x += 7) d += ` L${x} ${lv + Math.sin(x * .07 + t * 16) * wave * .6 + Math.sin(x * .13 - t * 21) * wave * .4 + on * ((x - 170) ** 2 / -260 + 9)}`
    set(cream, { d: d + ' L240 270 Z', fill: hexmix('#cfa571', '#f3dcba', seg(t, 2.1, 3.4)) })
    bits.forEach((b) => {
      const a = b.a + turn * b.v
      set(b.e, { cx: 170 + Math.cos(a) * b.d, cy: mix(lv + 6, 246, b.h) + Math.sin(a * 1.7) * 6, fill: b.c, opacity: seg(t, 2.1, 2.5) * (1 - seg(t, 2.9, 3.5)) })
    })
    set(blade, { transform: `translate(170 250) scale(${on > 0 ? Math.cos(t * 70) : 1} 1)` })
    set(knob, { transform: `translate(170 298) rotate(${mix(-60, 70, io(seg(t, 1.7, 1.9))) - 130 * io(seg(t, 3.5, 3.7))})` })
    const down = bounce(seg(t, 1.3, 1.7)), up = Math.max(0, t - 3.8)
    set(lid, { transform: `translate(${170 + sx + up * 95} ${mix(-40, 92, down) + sy - up * 430 + 420 * up * up}) rotate(${up * 330})`, opacity: t < 1.3 ? 0 : 1 - seg(up, .9, 1.2) })
    fly(170, 100, t - 3.8)
  } }
}

// ---------------------------------------------------------------- 2. croissant
function croissant(svg: SVGElement, id: string): Scene {
  const r = rng(29)
  const defs = el(svg, 'defs')
  const goo = el(defs, 'filter', { id: `${id}goo`, x: '-50%', y: '-50%', width: '200%', height: '200%' })
  el(goo, 'feGaussianBlur', { stdDeviation: 8 }); el(goo, 'feColorMatrix', { values: '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9' })
  const CX = 170, seam = (x: number) => 262 + ((x - CX) / 36) ** 2 * 4.6
  const line = () => { let d = ''; for (let x = 10; x <= 330; x += 10) d += `${d ? 'L' : 'M'}${x} ${seam(x)} `; return d }
  el(el(defs, 'clipPath', { id: `${id}upper` }), 'path', { d: line() + 'L330 60 L10 60 Z' })
  el(el(defs, 'clipPath', { id: `${id}lower` }), 'path', { d: line() + 'L330 420 L10 420 Z' })
  const shadow = el(svg, 'ellipse', { cx: CX, cy: 342, rx: 126, ry: 9, fill: '#dfe5f0' })
  // one roll of dough per segment; tips first so that the middle lies on top
  const dough = (clip: string) => {
    const o = el(svg, 'g'), g = el(o, 'g', { 'clip-path': `url(#${id}${clip})` })
    for (const i of [-3, 3, -2, 2, -1, 1, 0]) {
      const k = Math.abs(i), h = [62, 56, 43, 26][k], w = [34, 33, 31, 27][k]
      const s = el(g, 'g', { transform: `translate(${CX + i * 37} ${264 + k * k * 4.8}) rotate(${i * 13})` })
      el(s, 'ellipse', { rx: w, ry: h, fill: '#b97f42' })
      el(s, 'ellipse', { cx: i > 0 ? -3 : i < 0 ? 3 : 0, cy: -4, rx: w - 4, ry: h - 5, fill: '#d79a55' })
      el(s, 'ellipse', { cx: i > 0 ? -6 : i < 0 ? 6 : 0, cy: -h * .36, rx: w * .52, ry: h * .42, fill: '#e9b872' })
    }
    return o
  }
  const bottom = dough('lower')
  const fill = el(svg, 'g'), blobs = Array.from({ length: 13 }, (_, i) => { const x = CX + (i - 6) * 16.5; return { x, e: el(fill, 'circle', { cx: x, cy: seam(x) + 1, fill: i % 2 ? '#fdf1db' : '#f8e6c8' }), k: Math.abs(i - 6) / 6 } })
  const top = dough('upper')
  const gooG = el(svg, 'g', { filter: `url(#${id}goo)` })
  svg.insertBefore(gooG, top) // the drop falls in behind the top half
  const start = [[82, 96], [126, 70], [170, 92], [214, 70], [258, 96]]
  const drops = start.map(() => el(gooG, 'circle', { fill: '#f8e6c8' }))
  const main = el(gooG, 'path', { fill: '#f8e6c8' })
  const nuts = start.map(() => almond(svg))
  const flakes = Array.from({ length: 15 }, (_, i) => { const x = CX + (i - 7) * 14 + mix(-5, 5, r()); return { x, y: 0, at: 4.0 + r() * .5, rot: r() * 180, g: el(svg, 'ellipse', { rx: 9, ry: 4.6, fill: i % 2 ? '#fcefd6' : '#f3dcba', stroke: '#cfa571', 'stroke-width': 1 }) } })
  const top0 = (x: number) => { const k = Math.abs(x - CX) / 37; return 264 + k * k * 4.8 - [62, 56, 43, 26, 10][Math.min(4, Math.round(k))] }
  flakes.forEach((f) => { f.y = top0(f.x) + mix(8, 26, r()) })
  const sugar = Array.from({ length: 46 }, () => { const x = CX + mix(-108, 108, r()); return { x, y: top0(x) + mix(4, 34, r()), at: 4.25 + r() * .8, e: el(svg, 'circle', { r: mix(1.2, 2.4, r()), fill: '#fff' }) } })
  return { len: 5.6, peak: 3.6, draw(t) {
    const enter = back(seg(t, 1.2, 1.75)), openK = back(seg(t, 1.8, 2.3)) * (1 - inn(seg(t, 3.25, 3.5)))
    const sq = seg(t, 3.5, 3.95), sqz = Math.sin(sq * Math.PI * 2) * (1 - sq) * .09
    const base = `translate(${CX} 330) scale(${enter * (1 + sqz)} ${enter * (1 - sqz)}) translate(${-CX} -330)`
    set(bottom, { transform: base }); set(fill, { transform: base })
    set(top, { transform: `${base} translate(0 ${-58 * openK}) rotate(${-11 * openK} 60 270)` })
    set(shadow, { opacity: seg(t, 1.2, 1.6) })
    start.forEach(([x, y], i) => {
      const p = back(seg(t, .05 + i * .1, .45 + i * .1)), m = seg(t, .95 + i * .06, 1.45 + i * .06), j = io(seg(t, 1.35, 1.95))
      const px = mix(x, CX, j), py = mix(y, 108, j) + Math.sin(t * 6 + i) * 3 * (1 - j), wob = Math.sin(t * 24 + i) * .1 * m
      nuts[i](px, py, mix(-20 + i * 10, 0, m), p * mix(1.25, .9, m) * (1 + wob), p > 0 ? 1 - seg(m, .45, .95) : 0, p * mix(1.25, .5, m) * (1 - wob))
      set(drops[i], { cx: px, cy: py + m * 2, r: mix(0, 19, out(m)) * (1 - seg(t, 1.95, 2.15)) })
    })
    // one big drop: gathers, hangs, falls into the open croissant
    const R = 33 * out(seg(t, 1.55, 2.1)), f = inn(seg(t, 2.35, 2.75)), y = mix(108, 236, f), st = 1 + Math.sin(seg(t, 2.1, 2.75) * Math.PI) * .35, land = seg(t, 2.72, 2.95)
    const rx = R / Math.sqrt(st) * (1 + land * 1.4), ry = R * st * (1 - land * .8)
    set(main, { d: R < .5 ? '' : `M${CX} ${y - ry * 1.25} C${CX + rx * .35} ${y - ry * .7} ${CX + rx} ${y - ry * .35} ${CX + rx} ${y + ry * .2} A${rx} ${ry * .85} 0 0 1 ${CX - rx} ${y + ry * .2} C${CX - rx} ${y - ry * .35} ${CX - rx * .35} ${y - ry * .7} ${CX} ${y - ry * 1.25} Z`, opacity: 1 - seg(land, .6, 1) })
    blobs.forEach((b) => { const g = back(seg(t, 2.72 + b.k * .22, 3.1 + b.k * .22)), press = seg(t, 3.45, 3.6); set(b.e, { r: Math.max(0, g * mix(15 - b.k * 5, 11 - b.k * 4, press)) }) })
    flakes.forEach((q) => { const p = seg(t, q.at, q.at + .45); set(q.g, { transform: `translate(${q.x} ${mix(20, q.y, bounce(p))}) rotate(${q.rot + (1 - p) * 300})`, opacity: p > 0 ? 1 : 0 }) })
    sugar.forEach((q) => { const p = seg(t, q.at, q.at + .7); set(q.e, { cx: q.x + Math.sin(p * 9 + q.x) * 5 * (1 - p), cy: mix(60, q.y, p), opacity: p > 0 ? .95 : 0, fill: p < 1 ? '#a3bfee' : '#fff' }) })
  } }
}

// ---------------------------------------------------------------- 3. almond tree
function tree(svg: SVGElement): Scene {
  const r = rng(77), GY = 336
  el(svg, 'ellipse', { cx: 170, cy: GY + 6, rx: 140, ry: 11, fill: '#e3f3ea' })
  const tree = el(svg, 'g')
  const trunk = el(tree, 'g')
  el(trunk, 'path', { d: 'M156 338 C162 300 160 262 158 226 L120 176 L130 168 L162 206 L166 150 H178 L180 206 L212 164 L222 172 L184 230 C182 264 180 300 188 338 Z', fill: '#a9773f' })
  el(trunk, 'path', { d: 'M172 338 C176 300 172 262 172 200 L180 206 L184 230 C182 264 180 300 188 338 Z', fill: '#8c5f30' })
  const crown = ([[112, 162, 44, '#1f8457'], [228, 158, 46, '#1f8457'], [170, 102, 54, '#1f8457'], [132, 122, 46, '#2c9a69'], [208, 118, 46, '#2c9a69'], [170, 150, 50, '#2c9a69'], [150, 92, 30, '#48b384'], [106, 146, 22, '#48b384'], [214, 102, 22, '#48b384']] as [number, number, number, string][]).map(([x, y, rad, fill], i) => ({ x, y, rad, at: .65 + i * .07, e: el(tree, 'circle', { fill }) }))
  const petals = Array.from({ length: 16 }, () => { const a = r() * 6.28, d = Math.sqrt(r()) * 78; const g = el(tree, 'g'); for (let k = 0; k < 5; k++) el(g, 'circle', { cx: Math.cos(k * 1.257) * 4.2, cy: Math.sin(k * 1.257) * 4.2, r: 3.4, fill: '#fff' }); el(g, 'circle', { r: 2.2, fill: '#f0a9bd' }); return { x: 170 + Math.cos(a) * d * 1.1, y: 130 + Math.sin(a) * d * .75, at: 1.2 + r() * .4, g } })
  // place of the almond in the tree and later in the pile
  const pile = [[100, 0], [128, 0], [156, 0], [184, 0], [212, 0], [240, 0], [142, 1], [170, 1], [198, 1], [156, 2], [184, 2], [170, 3]]
  const hang = [[98, 168], [124, 136], [150, 168], [186, 172], [214, 138], [244, 166], [136, 96], [172, 126], [206, 94], [112, 188], [228, 186], [170, 76]]
  const nuts = pile.map(([x, row], i) => ({ hx: hang[i][0], hy: hang[i][1], x, y: GY - 12 - row * 19, at: 2.5 + i * .12 + r() * .05, rot: mix(-25, 25, r()), end: (r() > .5 ? 1 : -1) * mix(65, 110, r()), al: almond(svg) }))
  const leaves = Array.from({ length: 12 }, () => ({ x: mix(90, 250, r()), y: mix(110, 180, r()), at: 2.35 + r() * 1.3, w: r() * 6, e: el(svg, 'path', { d: 'M0 -7 Q6 0 0 7 Q-6 0 0 -7 Z', fill: r() > .5 ? '#48b384' : '#2c9a69' }) }))
  return { len: 5.8, peak: 3.2, draw(t) {
    const shake = (seg(t, 2.3, 2.45) * (1 - seg(t, 3.3, 3.9))), a = Math.sin(t * 34) * 2.6 * shake + Math.sin(t * 1.6) * .6
    set(tree, { transform: `rotate(${a} 170 ${GY})` })
    const g = back(seg(t, 0, .75))
    set(trunk, { transform: `translate(170 338) scale(${mix(.2, 1, g) * (t > 0 ? 1 : 0)} ${g}) translate(-170 -338)` })
    crown.forEach((c, i) => set(c.e, { cx: c.x + Math.sin(t * 30 + i) * 2.5 * shake, cy: c.y, r: Math.max(0, c.rad * back(seg(t, c.at, c.at + .45))) }))
    petals.forEach((p) => set(p.g, { transform: `translate(${p.x} ${p.y}) scale(${back(seg(t, p.at, p.at + .35))})` }))
    nuts.forEach((n, i) => {
      const grow = back(seg(t, 1.5 + i * .05, 1.85 + i * .05)), p = seg(t, n.at, n.at + .85)
      const ra = a * Math.PI / 180, hx = 170 + (n.hx - 170) * Math.cos(ra) - (n.hy - GY) * Math.sin(ra), hy = GY + (n.hx - 170) * Math.sin(ra) + (n.hy - GY) * Math.cos(ra)
      n.al(mix(hx, n.x, out(p)), mix(hy, n.y, bounce(p)), mix(n.rot + Math.sin(t * 34 + i) * 16 * shake * (1 - p), n.end, out(p)), Math.max(0, grow) * .95, grow > 0 ? 1 : 0)
    })
    leaves.forEach((l) => { const p = seg(t, l.at, l.at + 2); set(l.e, { transform: `translate(${l.x + Math.sin(p * 9 + l.w) * 20} ${mix(l.y, GY + 2, p)}) rotate(${Math.sin(p * 11 + l.w) * 80})`, opacity: p > 0 ? 1 - seg(p, .9, 1) : 0 }) })
  } }
}

export const SCENES: Record<'blender' | 'croissant' | 'tree', (svg: SVGElement, id: string) => Scene> = { blender, croissant, tree }
