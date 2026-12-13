#!/usr/bin/env node
/**
 * Generates the local SVG placeholder art referenced by src/data/*.
 *
 *   node scripts/generate-placeholders.mjs
 *
 * Output (committed):
 *   public/assets/products/{slug}-{1,2}.svg  — one pair per seed product
 *   public/assets/products/custom-upload.svg — admin "no image yet" fallback
 *   public/assets/categories/{slug}.svg      — category tiles
 *   public/assets/hero/hero-*.svg            — homepage slide art
 *
 * Every category gets its own palette + line-art glyph so placeholders still
 * "read" as the right product type in lists, cards and the hero carousel.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SRC = join(ROOT, 'src', 'data')
const OUT = join(ROOT, 'public', 'assets')

const PALETTES = {
  smartphones: { bg1: '#e0ecff', bg2: '#c2d6ff', fg: '#1d4ed8', ink: '#1e3a8a' },
  tablets: { bg1: '#e6e3ff', bg2: '#cec9ff', fg: '#4f46e5', ink: '#312e81' },
  laptops: { bg1: '#e2e8f0', bg2: '#cbd5e1', fg: '#475569', ink: '#0f172a' },
  audio: { bg1: '#f3e8ff', bg2: '#e4d0ff', fg: '#7c3aed', ink: '#4c1d95' },
  wearables: { bg1: '#d9f8ef', bg2: '#b5f0e0', fg: '#0d9488', ink: '#115e59' },
  'power-chargers': { bg1: '#fff1d6', bg2: '#ffe0a8', fg: '#d97706', ink: '#92400e' },
  accessories: { bg1: '#e0f2fe', bg2: '#bae6fd', fg: '#0284c7', ink: '#075985' },
  gaming: { bg1: '#ffe4e9', bg2: '#ffc9d6', fg: '#e11d48', ink: '#881337' },
  'smart-home': { bg1: '#d9fbe9', bg2: '#b5f5d2', fg: '#059669', ink: '#065f46' },
  'cameras-drones': { bg1: '#ffedd5', bg2: '#ffd9ab', fg: '#ea580c', ink: '#7c2d12' },
  default: { bg1: '#eef2f7', bg2: '#dbe3ee', fg: '#64748b', ink: '#334155' },
}

/** Category-keyed line glyphs drawn inside a 240×240 viewBox, stroke-based. */
const GLYPHS = {
  smartphones: `
    <rect x="82" y="26" width="76" height="150" rx="16" fill="none"/>
    <line x1="106" y1="44" x2="134" y2="44"/>
    <circle cx="120" cy="160" r="6"/>`,
  tablets: `
    <rect x="58" y="30" width="124" height="164" rx="14" fill="none"/>
    <circle cx="120" cy="180" r="5"/>`,
  laptops: `
    <rect x="52" y="40" width="136" height="88" rx="8" fill="none"/>
    <path d="M34 150 L206 150 L196 134 L44 134 Z" fill="none"/>`,
  audio: `
    <path d="M56 128 a64 64 0 0 1 128 0" fill="none"/>
    <rect x="44" y="120" width="28" height="52" rx="12" fill="none"/>
    <rect x="168" y="120" width="28" height="52" rx="12" fill="none"/>`,
  wearables: `
    <rect x="78" y="62" width="84" height="96" rx="22" fill="none"/>
    <path d="M94 62 L96 34 L144 34 L146 62" fill="none"/>
    <path d="M94 158 L96 186 L144 186 L146 158" fill="none"/>
    <circle cx="120" cy="110" r="18" fill="none"/>`,
  'power-chargers': `
    <rect x="62" y="48" width="116" height="152" rx="16" fill="none"/>
    <path d="M128 82 L104 126 L124 126 L112 164 L140 116 L118 116 Z" fill="none"/>`,
  accessories: `
    <path d="M60 150 C60 100 100 100 100 70 S150 60 150 92" fill="none"/>
    <rect x="138" y="88" width="28" height="36" rx="8" fill="none"/>
    <circle cx="60" cy="160" r="12" fill="none"/>`,
  gaming: `
    <rect x="40" y="76" width="160" height="84" rx="36" fill="none"/>
    <path d="M74 102 L74 134 M58 118 L90 118"/>
    <circle cx="162" cy="106" r="7"/>
    <circle cx="178" cy="126" r="7"/>`,
  'smart-home': `
    <path d="M48 116 L120 56 L192 116" fill="none"/>
    <path d="M66 108 L66 178 L174 178 L174 108" fill="none"/>
    <circle cx="120" cy="140" r="14" fill="none"/>`,
  'cameras-drones': `
    <rect x="46" y="78" width="148" height="100" rx="16" fill="none"/>
    <path d="M86 78 L96 56 L144 56 L154 78" fill="none"/>
    <circle cx="120" cy="128" r="30" fill="none"/>
    <circle cx="120" cy="128" r="14" fill="none"/>`,
  default: `
    <rect x="64" y="60" width="112" height="112" rx="14" fill="none"/>
    <path d="M64 96 L176 96"/>`,
}

const esc = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const svg = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">${body}</svg>\n`

function productSvg(name, categoryId, variant) {
  const p = PALETTES[categoryId] ?? PALETTES.default
  const glyph = GLYPHS[categoryId] ?? GLYPHS.default
  const gid = `g${Math.abs(hash(name))}`
  // Variant 2 = "back/alt angle": glyph mirrored + shifted, lighter ring.
  const deco =
    variant === 1
      ? `<circle cx="600" cy="120" r="180" fill="${p.bg2}" opacity="0.55"/><circle cx="120" cy="660" r="140" fill="${p.bg2}" opacity="0.4"/>`
      : `<circle cx="620" cy="600" r="200" fill="${p.bg2}" opacity="0.5"/><rect x="60" y="80" width="180" height="180" rx="36" fill="${p.bg2}" opacity="0.4"/>`
  const transform = variant === 1 ? 'translate(280,240)' : 'translate(280,240) scale(-1,1) translate(-240,0)'
  const title = esc(name.length > 34 ? `${name.slice(0, 31)}…` : name)
  return svg(
    800,
    800,
    `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.bg1}"/><stop offset="1" stop-color="${p.bg2}"/></linearGradient></defs>
<rect width="800" height="800" fill="url(#${gid})"/>${deco}
<g stroke="${p.fg}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" ${transform}>${glyph}</g>
<text x="400" y="700" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="34" font-weight="700" fill="${p.ink}">${title}</text>
<text x="400" y="740" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="18" letter-spacing="4" fill="${p.fg}">CEMAX</text>`,
  )
}

function categorySvg(name, id) {
  const p = PALETTES[id] ?? PALETTES.default
  const glyph = GLYPHS[id] ?? GLYPHS.default
  return svg(
    400,
    300,
    `<rect width="400" height="300" fill="${p.bg1}"/><circle cx="340" cy="40" r="90" fill="${p.bg2}" opacity="0.6"/>
<g stroke="${p.fg}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" transform="translate(64,10) scale(0.9)">${glyph}</g>
<text x="200" y="272" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="24" font-weight="700" fill="${p.ink}">${esc(name)}</text>`,
  )
}

function heroSvg(title, accent, glyph) {
  return svg(
    1200,
    600,
    `<defs><linearGradient id="hg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${accent}"/><stop offset="1" stop-color="#0f172a"/></linearGradient></defs>
<rect width="1200" height="600" fill="url(#hg)"/>
<circle cx="980" cy="120" r="220" fill="#ffffff" opacity="0.08"/><circle cx="880" cy="420" r="140" fill="#ffffff" opacity="0.06"/><circle cx="1120" cy="480" r="90" fill="#ffffff" opacity="0.07"/>
<g stroke="#ffffff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" opacity="0.85" transform="translate(770,180)">${glyph}</g>
<text x="80" y="300" font-family="Segoe UI, Arial, sans-serif" font-size="56" font-weight="800" fill="#ffffff">${esc(title)}</text>`,
  )
}

function hash(s) {
  let h = 0
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0
  return h
}

// ---------------------------------------------------------------------------

const productsSrc = readFileSync(join(SRC, 'products.ts'), 'utf8')
const categoriesSrc = readFileSync(join(SRC, 'categories.ts'), 'utf8')
const bannersSrc = readFileSync(join(SRC, 'banners.ts'), 'utf8')

// Product blocks: slug + name + categoryId + images() count.
const products = []
for (const match of productsSrc.matchAll(
  /slug: '([^']+)',[\s\S]*?name: '((?:[^'\\]|\\.)*)',[\s\S]*?categoryId: '([^']+)'[\s\S]*?images: images\('([^']+)'(?:, (\d+))?\)/g,
)) {
  products.push({
    slug: match[4],
    name: match[2].replaceAll("\\'", "'"),
    categoryId: match[3],
    count: match[5] ? Number(match[5]) : 2,
  })
}
// Explicit literal image paths (single-file overrides).
for (const match of productsSrc.matchAll(/images: \['\/assets\/products\/([^']+)'\]/g)) {
  products.push({ slug: match[1].replace(/-\d+\.svg$/, ''), name: match[1], categoryId: 'default', count: 1, literal: match[1] })
}

mkdirSync(join(OUT, 'products'), { recursive: true })
mkdirSync(join(OUT, 'categories'), { recursive: true })
mkdirSync(join(OUT, 'hero'), { recursive: true })

let written = 0
const seen = new Set()
for (const product of products) {
  for (let index = 1; index <= product.count; index += 1) {
    const file = product.literal ?? `${product.slug}-${index}.svg`
    if (seen.has(file)) continue
    seen.add(file)
    writeFileSync(join(OUT, 'products', file), productSvg(product.name, product.categoryId, index))
    written += 1
  }
}

// categories
for (const match of categoriesSrc.matchAll(/id: '([^']+)',[\s\S]*?name: '([^']+)'[\s\S]*?image: img\('([^']+)'\)/g)) {
  writeFileSync(join(OUT, 'categories', match[3]), categorySvg(match[2], match[1]))
  written += 1
}

// hero slides — glyph chosen by slide id/name.
const heroGlyphFor = (file) =>
  file.includes('iphone') ? GLYPHS.smartphones : file.includes('deals') ? GLYPHS['power-chargers'] : GLYPHS.audio
for (const match of bannersSrc.matchAll(/title: '([^']+)'[\s\S]*?image: '\/assets\/hero\/([^']+)'/g)) {
  writeFileSync(join(OUT, 'hero', match[2]), heroSvg(match[1], '#d9232e', heroGlyphFor(match[2])))
  written += 1
}

// admin "no image" fallback
writeFileSync(
  join(OUT, 'products', 'custom-upload.svg'),
  svg(
    800,
    800,
    `<rect width="800" height="800" fill="#eef2f7"/>
<g stroke="#94a3b8" stroke-width="10" fill="none" stroke-linecap="round" transform="translate(280,240)">${GLYPHS.default}</g>
<text x="400" y="700" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="30" font-weight="700" fill="#64748b">Product image</text>
<text x="400" y="740" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="18" letter-spacing="4" fill="#94a3b8">CEMAX</text>`,
  ),
)
written += 1

console.log(`Generated ${written} placeholder SVGs under public/assets/`)
