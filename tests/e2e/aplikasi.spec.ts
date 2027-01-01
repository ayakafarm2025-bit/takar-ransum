import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'

const buka = async (page: Page, h = 'hitung') => { await page.goto('/#/' + h); await expect(page.getByRole('heading', { level: 1 })).toBeVisible() }
const tab = (page: Page, n: string) => page.getByRole('navigation').getByRole('link', { name: n }).click()
const simpan = async (page: Page, nama: string) => {
  await page.getByRole('button', { name: /^Simpan (formula|sebagai baru)$/ }).click()
  await page.getByLabel('Nama formula').fill(nama)
  await page.getByRole('dialog').getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Formula tersimpan di HP ini.')).toBeVisible()
}

/** Tidak ada geseran samping dan semua sasaran sentuh minimal 44 px. */
async function periksaTataLetak(page: Page) {
  const hasil = await page.evaluate(() => {
    const kecil: string[] = []
    for (const e of document.querySelectorAll<HTMLElement>('#layar :is(button,a,input,select,textarea,summary)')) {
      if (!e.checkVisibility()) continue
      const r = (e.matches('[type=checkbox]') ? e.closest('label')! : e).getBoundingClientRect()
      if (r.height < 43.99 || r.width < 43.99) kecil.push(`${e.tagName} ${e.textContent || e.getAttribute('aria-label')} ${r.width}x${r.height}`)
    }
    const luar = [...document.querySelectorAll('#layar *')].filter((e) => e.checkVisibility() && !e.closest('svg') && !e.matches('.sr-only, dialog:not([open]) *') && e.getBoundingClientRect().right > innerWidth + 0.5).map((e) => e.outerHTML.slice(0, 90))
    return { kecil, luar, lebar: document.documentElement.scrollWidth, layar: innerWidth }
  })
  expect(hasil.kecil).toEqual([])
  expect(hasil.luar).toEqual([])
  expect(hasil.lebar).toBeLessThanOrEqual(hasil.layar)
}

test('semua halaman pas di 360 px dan tombol minimal 44 px', async ({ page }) => {
  await buka(page)
  await periksaTataLetak(page)
  await page.getByRole('button', { name: 'Atur sendiri' }).click()
  await page.getByText('Ubah target nutrisi').click()
  await periksaTataLetak(page)
  await simpan(page, 'KandangDenganNamaPanjangSekaliTanpaSpasiSamaSekaliUntukUji')
  for (const h of ['formula', 'belanja', 'bandingkan', 'lainnya', 'panduan', 'data', 'bahan']) {
    await buka(page, h)
    if (h === 'bahan') { await page.getByRole('button', { name: 'Rincian Jagung giling' }).click(); await page.getByRole('button', { name: 'Rincian Tepung batu' }).click() }
    await periksaTataLetak(page)
  }
})

test('formula bawaan memakai format Indonesia, tanda harga contoh, dan peringatan kalsium', async ({ page }) => {
  await buka(page)
  for (const bagian of ['Hasil hitungan', 'Saran campuran']) await expect(page.getByLabel(bagian).getByText('Rp6.287', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Protein minimal', { exact: true })).toHaveValue('16,5')
  await expect(page.getByTestId('status')).toContainText('Semua target nutrisi terpenuhi.')
  await expect(page.getByTestId('status')).toContainText('belum terverifikasi')
  await expect(page.getByTestId('total-persen')).toHaveText('100,00')
  await expect(page.getByText('harga contoh').first()).toBeVisible()
  await expect(page.getByText('Jangan diberikan ke ternak muda atau pedaging').first()).toBeVisible()
  await page.getByLabel('Jenis unggas').selectOption({ label: 'Bebek pedaging' })
  await expect(page.getByText('Jangan diberikan ke ternak muda atau pedaging')).toHaveCount(0)
})

test('isi campuran menampilkan persen dan berat yang ikut berubah', async ({ page }) => {
  await buka(page)
  const isi = page.getByTestId('komposisi')
  const jagung = isi.getByRole('row').filter({ hasText: 'Jagung giling' })
  await expect(jagung).toHaveText('Jagung giling44,81%44,81 kg')
  await expect(isi.getByRole('row').nth(6)).toHaveText('5 bahan lain2,51%2,51 kg')
  await expect(isi.getByRole('row').last()).toHaveText('Total100,00%100,00 kg')
  await page.getByLabel('Sekali campur (kg)').fill('250')
  await expect(jagung).toHaveText('Jagung giling44,81%112,03 kg')
  await expect(isi.getByRole('row').last()).toHaveText('Total100,00%250,00 kg')
  await page.getByLabel('Jenis unggas').selectOption({ label: 'Bebek pedaging' })
  await expect(jagung).not.toContainText('44,81%')
  await expect(isi.getByRole('row').last()).toHaveText('Total100,00%250,00 kg')
})

test('isian menerima koma dan titik; harga tercatat di riwayat', async ({ page }) => {
  await buka(page, 'bahan')
  const harga = page.getByLabel('Harga Jagung giling per kg')
  for (const x of ['6.500', '6500']) { await harga.fill(x); await harga.blur(); await expect(harga).toHaveValue('6.500') }
  await expect(page.getByRole('button', { name: 'Harga Jagung giling sudah sesuai' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Rincian Jagung giling' }).click()
  await expect(page.getByRole('listitem').filter({ hasText: /^\d+ \w+ \d{4}Rp6\.500$/ })).toBeVisible()
  const maks = page.getByLabel('Maksimum (%)')
  for (const x of ['62.5', '62,5']) { await maks.fill(x); await maks.blur(); await expect(maks).toHaveValue('62,5') }
  await maks.fill('abc')
  await expect(page.getByText('Isi dengan angka.')).toBeVisible()
})

test('bahan dipakai dan tidak dipakai terpisah, bahan baru tanpa harga tidak langsung dipakai', async ({ page }) => {
  await buka(page, 'bahan')
  await expect(page.getByRole('checkbox')).toHaveCount(11)
  await expect(page.getByText('11 dari 20 bahan dipakai')).toBeVisible()
  await page.getByRole('button', { name: 'Pakai Menir beras' }).click()
  await expect(page.getByRole('checkbox', { name: 'Menir beras' })).toBeChecked()
  await expect(page.getByText('12 dari 20 bahan dipakai')).toBeVisible()
  await page.getByRole('checkbox', { name: 'Menir beras' }).click()
  await expect(page.getByRole('button', { name: 'Pakai Menir beras' })).toBeVisible()
  // Harga konsentrat kosong, jadi belum dihitung sampai diisi
  await page.getByRole('button', { name: 'Pakai Konsentrat pedaging' }).click()
  await expect(page.getByRole('checkbox', { name: 'Konsentrat pedaging' })).not.toBeChecked()
  await expect(page.getByLabel('Protein kasar (%)')).toHaveValue('37')
  await page.getByRole('button', { name: 'Rincian Konsentrat pedaging' }).click()
  // Bahan baru: terbuka untuk diisi, belum ikut dihitung
  await page.getByLabel('Nama bahan baru').fill('Ampas tahu')
  await page.getByRole('button', { name: 'Tambah bahan' }).click()
  const baru = page.getByRole('checkbox', { name: 'Ampas tahu' })
  await expect(baru).not.toBeChecked()
  await expect(page.getByLabel('Maksimum (%)')).toBeVisible()
  await buka(page, 'hitung')
  await buka(page, 'bahan')
  await page.getByRole('button', { name: 'Pakai Ampas tahu' }).click()
  await expect(baru).not.toBeChecked()
  await page.getByLabel('Harga Ampas tahu per kg').fill('2000')
  await baru.click()
  await expect(baru).toBeChecked()
  await page.getByRole('button', { name: 'Hapus bahan' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Hapus' }).click()
  await expect(page.getByText('Ampas tahu', { exact: true })).toHaveCount(0)
})

test('nutrisi tampil per kotak dengan status, selisih, dan tanda belum terverifikasi', async ({ page }) => {
  await buka(page)
  await page.getByRole('button', { name: 'Atur sendiri' }).click()
  const kotak = page.locator('#nutrisi li')
  const isi = (n: string) => kotak.filter({ hasText: n }).first()
  const ringkasan = page.getByTestId('ringkasan-nutrisi')
  await expect(kotak).toHaveCount(8)
  await expect(ringkasan).toContainText('7 dari 7')
  await expect(ringkasan).toContainText('Semua nutrisi cukup')
  await expect(isi('Protein kasar')).toHaveText('Protein kasar16,5%min 16,5Cukup ')
  await expect(isi('Serat kasar')).toContainText('maks 7,0')
  await expect(isi('Kalsium')).toContainText('3,25–4,25')
  await expect(isi('Fosfor tersedia')).toContainText('belum terverifikasi')
  await expect(isi('Lisin')).not.toContainText('belum terverifikasi')
  const kg = { 'Jagung giling': '44,4', 'Dedak / bekatul': '24', 'Bungkil kedelai': '11,2', 'Minyak sawit': '2,8', 'Tepung batu (kapur pakan)': '10,2', DCP: '0,5', 'DL-metionin': '0,1', 'L-lisin HCl': '0,05' }
  for (const [n, x] of Object.entries(kg)) await page.getByLabel('Kg ' + n, { exact: true }).fill(x)
  await expect(isi('Protein kasar')).toContainText('Kurang 1,5%')
  await expect(isi('Kalsium')).toContainText('Berlebih 0,15%')
  await expect(ringkasan).toContainText('5 dari 7')
  await expect(ringkasan).toContainText('Kurang: protein kasar')
  await expect(ringkasan).toContainText('Berlebih: kalsium')
  for (const width of [360, 768, 941, 1198]) {
    await page.setViewportSize({ width, height: 755 })
    await periksaTataLetak(page)
    expect(await kotak.evaluateAll((x) => x.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent))).toEqual([])
  }
  await page.getByText('Ubah target nutrisi').click()
  await periksaTataLetak(page)
  await page.getByLabel('Kg Jagung giling', { exact: true }).fill('300')
  await expect(ringkasan).toContainText(/\d nutrisi kurang/)
  await periksaTataLetak(page)
})

test('target tidak tercapai menyebut nutrisinya, batas mustahil memberi pesan', async ({ page }) => {
  await buka(page, 'bahan')
  for (const b of ['Bungkil kedelai', 'Tepung ikan']) await page.getByRole('checkbox', { name: b }).click()
  await tab(page, 'Hitung')
  await expect(page.getByTestId('status')).toContainText(/Belum memenuhi target\. Kurang: .*protein kasar/)
  await expect(page.getByText('Semua target nutrisi terpenuhi')).toHaveCount(0)
  await tab(page, 'Bahan')
  await page.getByRole('checkbox', { name: 'Jagung giling' }).click()
  await tab(page, 'Hitung')
  await expect(page.getByTestId('status')).toContainText('Campuran tidak bisa mencapai 100%')
  await expect(page.getByRole('button', { name: 'Salin untuk WhatsApp' })).toBeDisabled()
})

test('simpan, ubah, gandakan, ganti nama, hapus, dan bandingkan', async ({ page }) => {
  await buka(page)
  await simpan(page, 'Kandang A')
  await page.getByLabel('Jumlah ternak (ekor)').fill('1.000')
  await page.getByRole('button', { name: 'Simpan perubahan' }).click()
  await expect(page.getByText('Perubahan tersimpan.')).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Jumlah ternak (ekor)')).toHaveValue('1.000')
  await tab(page, 'Formula')
  await page.getByText('Tindakan lain').click()
  await page.getByRole('button', { name: 'Gandakan' }).click()
  const salinan = page.getByTestId('formula').filter({ hasText: 'Kandang A (salinan)' })
  await salinan.getByText('Tindakan lain').click()
  await salinan.getByRole('button', { name: 'Ganti nama' }).click()
  await page.getByLabel('Nama formula').fill('Kandang B')
  await page.getByRole('dialog').getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Nama diganti.')).toBeVisible()
  await page.getByTestId('formula').filter({ hasText: 'Kandang B' }).getByRole('button', { name: 'Buka dan ubah' }).click()
  await page.getByLabel('Fase').selectOption('0')
  await page.getByRole('button', { name: 'Simpan perubahan' }).click()
  await buka(page, 'bandingkan')
  await page.getByLabel('Formula A').selectOption({ label: 'Kandang A' })
  await page.getByLabel('Formula B').selectOption({ label: 'Kandang B' })
  await expect(page.getByTestId('selisih')).toHaveText('Formula A lebih murah Rp873 per kg.')
  await expect(page.getByText('fasenya berbeda')).toBeVisible()
  await tab(page, 'Formula')
  await page.getByTestId('formula').filter({ hasText: 'Kandang B' }).getByText('Tindakan lain').click()
  await page.getByTestId('formula').filter({ hasText: 'Kandang B' }).getByRole('button', { name: 'Hapus' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Hapus' }).click()
  await expect(page.getByTestId('formula')).toHaveCount(1)
})

test('formula murah yang belum memenuhi target tidak disebut lebih murah begitu saja', async ({ page }) => {
  await buka(page)
  await simpan(page, 'Lengkap')
  await buka(page, 'bahan')
  for (const b of ['Bungkil kedelai', 'Minyak sawit']) await page.getByRole('checkbox', { name: b }).click()
  await buka(page, 'bandingkan')
  await expect(page.getByTestId('selisih')).toHaveText(/^Formula B lebih murah Rp[\d.]+ per kg, tetapi belum memenuhi target\.$/)
})

test('daftar belanja menurut hari dan kg', async ({ page }) => {
  await buka(page, 'belanja')
  await expect(page.getByTestId('belanja')).toContainText('Total 402,5 kg')
  await page.getByRole('button', { name: 'Untuk berapa kg' }).click()
  await page.getByLabel('Jumlah pakan (kg)').fill('1.000')
  await expect(page.getByTestId('belanja')).toContainText('Total 1.000,0 kg')
  await expect(page.getByTestId('belanja')).toContainText('448,10 kg')
})

test('cadangkan lalu pulihkan', async ({ page }) => {
  await buka(page)
  await simpan(page, 'Kandang A')
  await buka(page, 'data')
  const unduhan = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Simpan file cadangan' }).click()
  const d = await unduhan
  expect(d.suggestedFilename()).toMatch(/^cadangan-takar-ransum-\d{4}-\d\d-\d\d\.json$/)
  const isi = await readFile(await d.path())
  await buka(page, 'formula')
  await page.getByText('Tindakan lain').click()
  await page.getByRole('button', { name: 'Hapus' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Hapus' }).click()
  await expect(page.getByTestId('formula')).toHaveCount(0)
  await buka(page, 'data')
  const file = page.getByLabel('Pilih file cadangan')
  await file.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await expect(page.getByRole('alert')).toContainText('Data Anda tidak berubah')
  await file.setInputFiles({ name: 'c.json', mimeType: 'application/json', buffer: isi })
  await page.getByRole('dialog').getByRole('button', { name: 'Ganti semua data' }).click()
  await expect(page.getByText('Data berhasil dipulihkan.')).toBeVisible()
  await tab(page, 'Formula')
  await expect(page.getByTestId('formula')).toContainText('Kandang A')
})

test('salin WhatsApp dan cetak', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.addInitScript(() => { window.print = () => { (window as unknown as { judul: string }).judul = document.title } })
  await buka(page)
  await page.getByRole('button', { name: 'Salin untuk WhatsApp' }).click()
  await expect(page.getByText('Tersalin.')).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('*Ransum Ayam petelur*')
  await page.getByRole('button', { name: 'Cetak atau PDF' }).click()
  expect(await page.evaluate(() => (window as unknown as { judul: string }).judul)).toContain('Ayam petelur')
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('#layar')).toBeHidden()
  await expect(page.locator('.lembar-cetak')).toContainText('PERINGATAN')
  await expect(page.locator('.lembar-cetak')).toContainText('Jagung giling')
})

test('di tablet data ternak ada di atas hasil, dan keduanya muat satu layar', async ({ page }) => {
  await page.setViewportSize({ width: 1198, height: 755 })
  await buka(page)
  const hasil = page.getByLabel('Hasil hitungan')
  await page.getByLabel('Jenis unggas').selectOption({ label: 'Ayam kampung' })
  await page.getByLabel('Umur per minggu').selectOption('25')
  await expect(hasil).toContainText('Semua nutrisi cukup')
  const data = (await page.getByLabel('Jumlah ternak (ekor)').boundingBox())!
  const kotak = (await hasil.boundingBox())!
  expect(data.y + data.height).toBeLessThan(kotak.y)
  expect(kotak.y + kotak.height).toBeLessThanOrEqual(755)
  // Tulisan di dalam petak tidak boleh terpotong di ukuran mana pun, juga untuk nama terpanjang
  const terpotong = () => page.locator(':is(.petak, .butir) .isi').evaluateAll((x) => x.filter((e) => e.scrollWidth > e.clientWidth || e.scrollHeight > e.clientHeight).map((e) => e.textContent))
  await page.getByLabel('Jumlah ternak (ekor)').fill('125000')
  for (const [jenis, fase] of [['Ayam kampung', 'Starter, 0–4 minggu'], ['Ayam kampung', 'Bertelur, di atas 20 minggu'], ['Ayam petelur', 'Setelah puncak, di atas 50 minggu'], ['Bebek pedaging', 'Penggemukan, di atas 30 hari']]) {
    await page.getByLabel('Jenis unggas').selectOption({ label: jenis })
    await page.getByLabel('Fase umur').selectOption({ label: fase })
    for (const width of [360, 768, 941, 1100, 1198]) {
      await page.setViewportSize({ width, height: 755 })
      await periksaTataLetak(page)
      expect(await terpotong()).toEqual([])
    }
  }
  await hasil.getByRole('button', { name: 'Target nutrisi' }).click()
  await expect(page.locator('#nutrisi')).toBeInViewport()
})

/** Titik tengah pegangan penggeser. */
const pegangan = (page: Page, label: string) => page.getByLabel('Geser ' + label).evaluate((e) => {
  const r = e.nextElementSibling!.getBoundingClientRect()
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
})
const tarik = async (page: Page, label: string, dx: number) => {
  const { x, y } = await pegangan(page, label)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y, { steps: 8 })
  await page.mouse.up()
}

test('pilih persen nutrisi: saran campuran langsung mengikuti ketikan dan geseran', async ({ page }) => {
  await page.setViewportSize({ width: 1198, height: 755 })
  await buka(page)
  await page.getByLabel('Jenis unggas').selectOption({ label: 'Ayam kampung' })
  const saran = page.getByLabel('Saran campuran')
  const isian = (l: string) => page.getByLabel(l, { exact: true })
  const baris = (n: string) => saran.getByRole('row').filter({ hasText: n })
  const kembali = page.getByRole('button', { name: 'Kembali ke acuan' })
  await expect(isian('Protein minimal')).toHaveValue('16,1')
  await expect(baris('Jagung giling')).toHaveText('Jagung giling44,41%44,41 kg')
  await expect(baris('Total')).toHaveText('Total100,00%100,00 kg')
  await expect(kembali).toHaveCount(0)
  // Target dan seluruh saran terlihat bersamaan di tablet
  expect((await page.locator('#nutrisi').boundingBox())!.height).toBeLessThanOrEqual(755)
  await isian('Protein minimal').fill('18')
  await expect(saran).toContainText('Rp6.678 /kg')
  await expect(saran).toContainText('7 dari 7 target tercapai')
  await expect(baris('Jagung giling')).toHaveText('Jagung giling37,60%37,60 kg')
  await expect(baris('L-lisin HCl')).toHaveText('L-lisin HCltidak dipakai')
  await expect(page.getByLabel('Hasil hitungan').getByText('Rp6.678', { exact: true })).toBeVisible()
  await page.locator('#nutrisi').evaluate((e) => e.scrollIntoView())
  await tarik(page, 'Protein minimal', 41) // 387 px untuk 18 angka, jadi 41 px sama dengan 2%
  await expect(isian('Protein minimal')).toHaveValue('20')
  await expect(saran).toContainText('Rp6.949 /kg')
  await tarik(page, 'Protein minimal', -80) // berhenti tepat di acuan yang tidak bulat
  await expect(isian('Protein minimal')).toHaveValue('16,1')
  await expect(kembali).toHaveCount(0)
  // Mengetuk jalurnya memindahkan pegangan ke sana
  const jalur = (await page.locator('.geser').nth(1).boundingBox())!
  await page.mouse.click(jalur.x + 9 + ((jalur.width - 18) * 500) / 900, jalur.y + jalur.height / 2)
  await expect(isian('Energi minimal')).toHaveValue('2.900')
  // Minimal kalsium mendorong maksimalnya
  await page.getByLabel('Geser Kalsium minimal').focus()
  for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowRight')
  await expect(isian('Kalsium minimal')).toHaveValue('4,2')
  await expect(isian('Kalsium maksimal')).toHaveValue('4,2')
  await expect(page.getByText('Diubah sendiri: energi min, kalsium min, kalsium maks (semula 2.800; 3,2; 4).')).toBeVisible()
  await kembali.click()
  for (const [l, x] of [['Energi minimal', '2.800'], ['Kalsium minimal', '3,2'], ['Kalsium maksimal', '4']]) await expect(isian(l)).toHaveValue(x)
  await expect(saran).toContainText('Rp6.432 /kg')
  await isian('Protein minimal').fill('18')
  await page.waitForTimeout(300)
  await page.reload()
  await expect(isian('Protein minimal')).toHaveValue('18')
})

test('target yang tidak bisa dicapai menyebut batasnya dan menawarkan jalan keluar', async ({ page }) => {
  await buka(page)
  await page.getByLabel('Jenis unggas').selectOption({ label: 'Ayam kampung' })
  const saran = page.getByLabel('Saran campuran')
  const jalan = page.getByTestId('jalan-keluar')
  const isian = (l: string) => page.getByLabel(l, { exact: true })
  await isian('Protein minimal').fill('21')
  await expect(jalan).toHaveCount(0)
  await isian('Energi minimal').fill('3000')
  await expect(jalan).toContainText('Energi 3.000 kkal/kg belum bisa dicapai. Paling tinggi 2.974 kkal/kg dengan bahan yang dicentang.')
  await expect(saran).toContainText('Campuran terdekat')
  await expect(saran).toContainText('6 dari 7 target tercapai')
  await expect(page.getByTestId('status')).toContainText('Belum memenuhi target. Kurang: energi metabolis.')
  await expect(jalan.getByRole('button')).toHaveText(['Turunkan energi ke 2.974pakan jadi Rp7.793/kg', 'Tambah tepung daging dan tulangpakan jadi Rp7.618/kg', 'Tambah tepung keongpakan jadi Rp7.668/kg'])
  for (const width of [360, 768, 941, 1100, 1198]) {
    await page.setViewportSize({ width, height: 755 })
    await periksaTataLetak(page)
  }
  await jalan.getByRole('button', { name: 'Tambah tepung keong' }).click()
  await expect(jalan).toHaveCount(0)
  await expect(saran).toContainText('7 dari 7 target tercapai')
  await expect(saran).toContainText('Rp7.668 /kg')
  await expect(saran.getByRole('row').filter({ hasText: 'Tepung keong' })).toHaveText('Tepung keong5,00%5,00 kg')
  // Tidak ada satu bahan pun yang cukup: tinggal menurunkan targetnya
  await isian('Energi minimal').fill('3200')
  await expect(jalan.getByRole('button')).toHaveCount(1)
  await jalan.getByRole('button', { name: /^Turunkan energi ke/ }).click()
  await expect(jalan).toHaveCount(0)
  await expect(saran).toContainText('7 dari 7 target tercapai')
  // Beberapa target sekaligus, dan batas kalsium yang terbalik
  await isian('Protein minimal').fill('30')
  await isian('Energi minimal').fill('3300')
  await expect(jalan).toContainText('2 target belum bisa dicapai bersamaan dengan bahan yang dicentang: protein, energi.')
  await jalan.getByRole('button', { name: 'Pakai angka yang bisa dicapai' }).click()
  await expect(saran).toContainText('7 dari 7 target tercapai')
  await isian('Kalsium minimal').fill('5')
  await expect(jalan).toContainText('Kalsium minimal lebih besar dari maksimal.')
})

test('takaran yang diketik tidak hilang setelah melihat saran', async ({ page }) => {
  await buka(page)
  const jagung = page.getByLabel('Kg Jagung giling', { exact: true })
  const cara = (n: string) => page.getByRole('button', { name: n, exact: true }).click()
  await cara('Atur sendiri') // belum ada yang diketik, jadi langsung memakai saran
  await expect(jagung).toHaveValue('44,81')
  await jagung.fill('50')
  await cara('Pilih nutrisi')
  await page.getByLabel('Protein minimal', { exact: true }).fill('18')
  await cara('Atur sendiri')
  await page.getByRole('dialog').getByRole('button', { name: 'Takaran saya' }).click()
  await expect(jagung).toHaveValue('50')
  await cara('Pilih nutrisi')
  await cara('Atur sendiri')
  await page.getByRole('dialog').getByRole('button', { name: 'Saran campuran' }).click()
  await expect(jagung).not.toHaveValue('50')
  await expect(page.getByTestId('ringkasan-nutrisi')).toContainText('7 dari 7')
  // Saran yang belum diketik ulang boleh diganti tanpa bertanya
  await cara('Pilih nutrisi')
  await cara('Atur sendiri')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(jagung).toBeVisible()
})

test.describe('layar sentuh', () => {
  test.use({ hasTouch: true, viewport: { width: 1198, height: 755 } })
  test('menggulir dengan jari di atas penggeser tidak mengubah target', async ({ page }) => {
    await buka(page)
    const protein = page.getByLabel('Protein minimal', { exact: true })
    const keAtas = async () => { await page.locator('#nutrisi').evaluate((e) => e.scrollIntoView({ behavior: 'instant' })); return page.evaluate(() => scrollY) }
    const cdp = await page.context().newCDPSession(page)
    const usap = async (x: number, y: number, dx: number, dy: number) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
      for (let i = 1; i <= 10; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * i) / 10, y: y + (dy * i) / 10 }] })
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    }
    for (const geser of [0, -90, 90]) {
      const awal = await keAtas()
      const { x, y } = await pegangan(page, 'Protein minimal')
      await usap(x + geser, y, 2, -120)
      await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(awal + 50)
      await expect(protein).toHaveValue('16,5')
    }
    await keAtas()
    const { x, y } = await pegangan(page, 'Protein minimal')
    await usap(x, y, 62, 0)
    await expect(protein).toHaveValue('19,5')
  })
})

test('bahan di luar batas ditandai pada barisnya', async ({ page }) => {
  await page.setViewportSize({ width: 1198, height: 755 })
  await buka(page)
  await page.getByRole('button', { name: 'Atur sendiri' }).click()
  const baris = (n: string) => page.getByRole('row').filter({ has: page.getByLabel('Kg ' + n, { exact: true }) })
  await expect(baris('Tepung ikan')).toContainText('maks 6%')
  await page.getByLabel('Kg Tepung ikan', { exact: true }).fill('12')
  await expect(baris('Tepung ikan').getByText('di atas 6%').last()).toBeVisible()
  await expect(page.getByTestId('status')).toContainText('Di luar batas bahan: Tepung ikan (maks 6%)')
  await page.setViewportSize({ width: 360, height: 740 })
  await expect(baris('Tepung ikan').getByText('di atas 6%').first()).toBeVisible()
  await periksaTataLetak(page)
})

test('sekali campur bisa diubah saat takaran diatur sendiri, kg tiap bahan ikut', async ({ page }) => {
  await buka(page)
  await page.getByRole('button', { name: 'Atur sendiri' }).click()
  const campur = page.getByLabel('Sekali campur (kg)')
  const jagung = page.getByLabel('Kg Jagung giling', { exact: true })
  await jagung.fill('44,81')
  await expect(campur).toHaveValue('100')
  await campur.click()
  await campur.press('Backspace')
  await campur.blur()
  await expect(campur).toHaveValue('100')
  await campur.click()
  await campur.pressSequentially('250')
  await campur.blur()
  await expect(campur).toHaveValue('250')
  await expect(jagung).toHaveValue('112,025')
  await expect(page.getByTestId('total-persen')).toHaveText('100,00')
  await expect(page.getByLabel('Hasil hitungan').getByText('Rp6.287', { exact: true })).toBeVisible()
  await expect(page.getByText('Total sekarang 250,00 kg')).toBeVisible()
  await periksaTataLetak(page)
  await jagung.fill('122,025')
  await expect(campur).toHaveValue('260')
  await campur.fill('250')
  await page.getByRole('button', { name: 'Pilih nutrisi' }).click()
  await expect(campur).toHaveValue('250')
})

test('ayam kampung memakai acuan KUB dan asal angkanya disebutkan', async ({ page }) => {
  await buka(page)
  await page.getByLabel('Jenis unggas').selectOption({ label: 'Ayam kampung' })
  await expect(page.getByLabel('Hasil hitungan').getByText('Rp6.432', { exact: true })).toBeVisible()
  await expect(page.getByText('Angka target berasal dari acuan ayam KUB-2')).toBeVisible()
  await periksaTataLetak(page)
})

test('umur ayam kampung bisa dipilih per minggu dan hanya mengubah jumlah makan', async ({ page }) => {
  await buka(page)
  const minggu = page.getByLabel('Umur per minggu')
  const makan = page.getByLabel('Makan per ekor (gram/hari)')
  await expect(minggu).toHaveCount(0)
  await page.getByLabel('Jenis unggas').selectOption({ label: 'Ayam kampung' })
  await expect(minggu.locator('option')).toHaveCount(6)
  await expect(makan).toHaveValue('120')
  await expect(page.getByText('tabel Acuan Pakan UPBS')).toBeVisible()
  await page.getByLabel('Fase').selectOption('1')
  await expect(minggu.locator('option')).toHaveCount(17)
  await expect(page.getByLabel('Hasil hitungan').getByText('Rp6.613', { exact: true })).toBeVisible()
  await minggu.selectOption('9')
  await expect(makan).toHaveValue('77')
  await expect(page.getByLabel('Hasil hitungan').getByText('Rp6.613', { exact: true })).toBeVisible()
  const total = page.getByTestId('total-makan')
  await expect(total).toContainText('38,5 kg')
  await expect(page.getByLabel('Hasil hitungan')).toContainText('38,5 kg')
  await page.getByLabel('Jumlah ternak (ekor)').fill('1000')
  await expect(total).toContainText('77,0 kg')
  await page.getByLabel('Jumlah ternak (ekor)').fill('500')
  await expect(page.getByText('Umur 57–63 hari')).toBeVisible()
  await periksaTataLetak(page)
  await makan.fill('50')
  await expect(page.getByText('Isian Anda masih 50 gram, acuan baru 77 gram')).toBeVisible()
  await page.getByRole('button', { name: 'Pakai jumlah makan baru' }).click()
  await expect(makan).toHaveValue('77')
  await simpan(page, 'Grower M9')
  await page.reload()
  await expect(minggu).toHaveValue('9')
  await tab(page, 'Formula')
  await expect(page.getByTestId('formula')).toContainText('Ayam kampung, Grower, minggu ke-9')
  await tab(page, 'Hitung')
  await minggu.selectOption('0')
  await expect(makan).toHaveValue('85')
  await minggu.selectOption('5')
  await page.getByLabel('Fase').selectOption('0')
  await expect(minggu).toHaveValue('0')
  await expect(makan).toHaveValue('16,25')
})

test('strain bisa dipilih atau ditulis sendiri, tersimpan, dan tidak mengubah angka', async ({ page }) => {
  await buka(page)
  await page.getByLabel('Jenis unggas').selectOption({ label: 'Ayam kampung' })
  const jenis = page.getByLabel('Jenis ayam kampung')
  await jenis.selectOption('Joper (Jawa Super)')
  await expect(page.getByText('Jangan beri pakan fase Bertelur ke ayam pedaging')).toBeVisible()
  await expect(page.getByText('Belum ada angka khusus untuk Joper (Jawa Super)')).toBeVisible()
  await expect(page.getByLabel('Hasil hitungan').getByText('Rp6.432', { exact: true })).toBeVisible()
  await jenis.selectOption({ label: 'Lainnya, tulis sendiri' })
  await page.getByLabel('Tulis nama jenisnya').pressSequentially('Kedu Hitam')
  await periksaTataLetak(page)
  await page.getByLabel('Fase').selectOption('0')
  await page.waitForTimeout(300) // beri waktu penulisan ke IndexedDB selesai
  await page.reload()
  await expect(page.getByLabel('Tulis nama jenisnya')).toHaveValue('Kedu Hitam')
  await simpan(page, 'Kandang C')
  await tab(page, 'Formula')
  await expect(page.getByTestId('formula')).toContainText('Ayam kampung (Kedu Hitam), Starter')
  await tab(page, 'Hitung')
  await page.getByLabel('Jenis unggas').selectOption({ label: 'Ayam petelur' })
  await expect(page.getByLabel('Strain ayam petelur')).toHaveValue('')
})

test('warna bawaan gelap, dan pilihan terang tersimpan', async ({ page }) => {
  await buka(page, 'lainnya')
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'gelap')
  await page.getByRole('button', { name: 'Terang' }).click()
  await page.waitForTimeout(300) // beri waktu penulisan ke IndexedDB selesai
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'terang')
})

test('tanpa internet: terbuka, menghitung, dan menyimpan', async ({ page, context }) => {
  await buka(page)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByLabel('Hasil hitungan').getByText('Rp6.287', { exact: true })).toBeVisible()
  await page.getByLabel('Jenis unggas').selectOption({ label: 'Itik petelur' })
  await expect(page.getByLabel('Hasil hitungan').getByText('Rp6.227', { exact: true })).toBeVisible()
  await simpan(page, 'Itik saat sinyal mati')
  await page.reload()
  await tab(page, 'Formula')
  await expect(page.getByTestId('formula')).toContainText('Itik saat sinyal mati')
  expect(await page.evaluate(() => document.fonts.check('700 16px Manrope'))).toBe(true)
})

test('kebijakan privasi terbuka, juga tanpa internet, dan bisa kembali', async ({ page, context }) => {
  await buka(page, 'lainnya')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('link', { name: 'Kebijakan privasi' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kebijakan privasi Takar Ransum Unggas')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.getByRole('link', { name: 'Kembali ke aplikasi' }).click()
  await expect(page.getByRole('heading', { name: 'Lainnya' })).toBeVisible()
})

test('syarat pemasangan: manifest dan ikon tersedia', async ({ page, request }) => {
  await buka(page)
  const m = await (await request.get((await page.locator('link[rel=manifest]').getAttribute('href'))!)).json()
  expect(m).toMatchObject({ lang: 'id', display: 'standalone', short_name: 'Takar Ransum' })
  for (const i of m.icons) expect((await request.get('/' + i.src)).headers()['content-type']).toBe('image/png')
})

test('formula lama tetap menyebut fase lamanya dan bisa diperbarui', async ({ page }) => {
  await buka(page)
  await page.getByRole('button', { name: 'Salin untuk WhatsApp' }).waitFor()
  await page.getByLabel('Jumlah ternak (ekor)').fill('700')
  await page.waitForTimeout(800)
  // Ubah pekerjaan tersimpan menjadi seperti buatan aplikasi sebelum SNI
  await page.evaluate(() => new Promise<void>((ya, tidak) => {
    const r = indexedDB.open('takar-ransum')
    r.onerror = () => tidak(r.error)
    r.onsuccess = () => {
      const x = r.result.transaction('lain', 'readwrite'); const s = x.objectStore('lain'); const g = s.get('meja')
      g.onsuccess = () => { const m = g.result; delete m.nilai.kerja.acuan; m.nilai.kerja.t = [16.5, 2700, 7, 3.6, 4.25, 0.35, 0.8, 0.38]; s.put(m) }
      x.oncomplete = () => { r.result.close(); ya() }
    }
  }))
  await page.reload()
  await expect(page.getByLabel('Jumlah ternak (ekor)')).toHaveValue('700')
  await expect(page.getByText('Formula ini masih memakai acuan lama: Produksi, 18 minggu ke atas')).toBeVisible()
  await expect(page.getByLabel('Fase').locator('option:checked')).toHaveText('Produksi, 18 minggu ke atas (acuan lama)')
  await expect(page.getByLabel('Hasil hitungan').getByText('Rp6.312', { exact: true })).toBeVisible()
  await periksaTataLetak(page)
  await page.getByRole('button', { name: 'Pakai target baru' }).click()
  await expect(page.getByText('masih memakai acuan lama')).toBeHidden()
  await expect(page.getByLabel('Fase').locator('option:checked')).toHaveText('Produksi, 19–50 minggu')
  await expect(page.getByLabel('Hasil hitungan').getByText('Rp6.287', { exact: true })).toBeVisible()
})

test('starter ayam kampung acuan KUB-1 bisa diganti ke KUB-2 tanpa kehilangan minggu yang dipilih', async ({ page }) => {
  await buka(page)
  await page.getByLabel('Jenis unggas').selectOption({ label: 'Ayam kampung' })
  await page.getByLabel('Fase').selectOption('0')
  await expect(page.getByLabel('Hasil hitungan').getByText('Rp7.131', { exact: true })).toBeVisible()
  await page.getByLabel('Umur per minggu').selectOption('3')
  await page.waitForTimeout(800)
  await page.evaluate(() => new Promise<void>((ya, tidak) => {
    const r = indexedDB.open('takar-ransum')
    r.onerror = () => tidak(r.error)
    r.onsuccess = () => {
      const x = r.result.transaction('lain', 'readwrite'); const s = x.objectStore('lain'); const g = s.get('meja')
      g.onsuccess = () => { const m = g.result; m.nilai.kerja.acuan = 2; m.nilai.kerja.t = [20, 2800, 7, .9, 1.1, .4, .95, .4]; s.put(m) }
      x.oncomplete = () => { r.result.close(); ya() }
    }
  }))
  await page.reload()
  await expect(page.getByLabel('Hasil hitungan').getByText('Rp6.946', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Umur per minggu')).toHaveValue('3')
  await periksaTataLetak(page)
  await page.getByRole('button', { name: 'Pakai target baru' }).click()
  await expect(page.getByLabel('Hasil hitungan').getByText('Rp7.131', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Umur per minggu')).toHaveValue('3')
  await expect(page.getByLabel('Makan per ekor (gram/hari)')).toHaveValue('20')
})

test('ayam petelur punya 6 fase urut umur, prelayer memberi peringatan kalsium', async ({ page }) => {
  await buka(page)
  const fase = page.getByLabel('Fase')
  await expect(fase.locator('option')).toHaveText(['Prestarter, 0–4 minggu', 'Starter, 5–10 minggu', 'Dara, 11–16 minggu', 'Prelayer, 17–18 minggu', 'Produksi, 19–50 minggu', 'Setelah puncak, di atas 50 minggu'])
  await fase.selectOption({ label: 'Prelayer, 17–18 minggu' })
  await expect(page.getByLabel('Hasil hitungan').getByText('Rp6.533', { exact: true })).toBeVisible()
  await expect(page.getByText('Jangan diberikan ke ternak muda atau pedaging')).toBeVisible()
  await fase.selectOption({ label: 'Dara, 11–16 minggu' })
  await expect(page.getByText('Jangan diberikan ke ternak muda atau pedaging')).toHaveCount(0)
  await page.getByLabel('Jenis unggas').selectOption({ label: 'Ayam kampung' })
  await fase.selectOption('0')
  await expect(page.getByLabel('Makan per ekor (gram/hari)')).toHaveValue('16,25')
})

/** Server sendiri supaya uji bisa menerbitkan versi berikutnya. */
async function serverVersi(uji: (alamat: string, terbitkan: () => void) => Promise<void>) {
  const jenis: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' }
  let akhiran = ''
  const server = createServer((q, r) => {
    const u = q.url!.split('?')[0]
    const f = u === '/' ? '/index.html' : u
    readFile(join('dist', f)).then((isi) => {
      r.setHeader('content-type', jenis[extname(f)] ?? 'application/octet-stream')
      r.end(f === '/sw.js' ? isi + akhiran : isi)
    }, () => { r.statusCode = 404; r.end() })
  })
  await new Promise<void>((ya) => server.listen(0, ya))
  try {
    await uji(`http://localhost:${(server.address() as { port: number }).port}/`, () => { akhiran += '\n// versi berikutnya' })
  } finally { server.closeAllConnections(); server.close() }
}

test('aplikasi yang dibuka kembali tanpa dimuat ulang menemukan versi baru, dan datanya tetap ada', async ({ page }) => {
  await serverVersi(async (alamat, terbitkan) => {
    await page.goto(alamat + '#/lainnya')
    await page.evaluate(() => navigator.serviceWorker.ready)
    await page.reload() // sejak ini halaman dilayani dari simpanan
    await page.getByRole('button', { name: 'Periksa versi baru' }).click()
    await expect(page.getByText('Aplikasi sudah versi terbaru.')).toBeVisible()
    await tab(page, 'Hitung')
    await page.getByLabel('Jumlah ternak (ekor)').fill('777')
    terbitkan()
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await expect(page.getByText('Versi baru aplikasi sudah siap.')).toBeVisible()
    await page.getByRole('button', { name: 'Nanti' }).click()
    await tab(page, 'Lainnya')
    await page.getByRole('button', { name: 'Periksa versi baru' }).click()
    await expect(page.getByText('Versi baru aplikasi sudah siap.')).toBeVisible()
    await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Perbarui', exact: true }).click()])
    await expect(page.getByText('Versi baru aplikasi sudah siap.')).toBeHidden()
    await tab(page, 'Hitung')
    await expect(page.getByLabel('Jumlah ternak (ekor)')).toHaveValue('777')
  })
})

test('versi baru terpasang sendiri saat aplikasi baru dibuka atau lama tidak disentuh, tetapi tidak saat dipakai', async ({ page }) => {
  await serverVersi(async (alamat, terbitkan) => {
    const menunggu = () => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting)
    const kembali = () => page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')) })
    const pesan = page.getByText('Versi baru aplikasi sudah siap.')
    await page.clock.install()
    await page.goto(alamat)
    await page.evaluate(() => navigator.serviceWorker.ready)
    await page.getByLabel('Jumlah ternak (ekor)').fill('777')
    await page.waitForTimeout(300)

    // Baru dibuka dan belum disentuh: langsung terpasang
    terbitkan()
    await Promise.all([page.waitForEvent('load'), page.reload()])
    await page.waitForEvent('load')
    await expect(page.getByLabel('Jumlah ternak (ekor)')).toHaveValue('777')
    await expect.poll(menunggu).toBe(false)

    // Sedang dipakai: hanya pesan
    await tab(page, 'Belanja')
    await page.getByLabel('Jumlah hari').fill('12')
    terbitkan()
    await kembali()
    await expect(pesan).toBeVisible()
    await page.getByRole('button', { name: 'Nanti' }).click()
    await page.clock.fastForward('10:00')
    await kembali()
    await expect(page.getByLabel('Jumlah hari')).toHaveValue('12')
    expect(await menunggu()).toBe(true)

    // Kembali ke Hitung lalu 5 menit tidak disentuh, walau tadi memilih Nanti
    await tab(page, 'Hitung')
    await page.getByLabel('Jumlah ternak (ekor)').fill('888')
    await kembali()
    expect(await menunggu()).toBe(true)
    await Promise.all([page.waitForEvent('load'), page.clock.fastForward('06:00')])
    await expect(page.getByLabel('Jumlah ternak (ekor)')).toHaveValue('888')
    await expect.poll(menunggu).toBe(false)
  })
})
