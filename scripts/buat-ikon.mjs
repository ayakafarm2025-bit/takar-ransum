// Buat ikon PNG dari public/ikon.svg. Hanya perlu dijalankan bila gambar ikon berubah.
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const svg = readFileSync('public/ikon.svg', 'utf8')
const penuh = svg.replace('rx="96" ', '')
const p = await chromium.launch()
for (const [nama, ukuran, isi] of [['ikon-192', 192, svg], ['ikon-512', 512, svg], ['ikon-maskable-512', 512, penuh], ['apple-touch-icon', 180, penuh]]) {
  const h = await p.newPage({ viewport: { width: ukuran, height: ukuran } })
  await h.setContent(`<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${isi}`)
  await h.screenshot({ path: `public/${nama}.png`, omitBackground: true })
}
await p.close()
