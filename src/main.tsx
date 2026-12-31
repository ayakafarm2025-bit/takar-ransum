import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './gaya.css'
import { mejaAwal, muat } from './simpan/db'
import { App } from './tampilan/App'

const akar = createRoot(document.getElementById('root')!)
muat()
  .then((x) => ({ ...x, gagal: false }))
  .catch(() => ({ meja: mejaAwal(), tema: 'gelap' as const, gagal: true }))
  .then((awal) => akar.render(<StrictMode><App {...awal} /></StrictMode>))
