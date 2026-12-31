import { B0 } from '../mesin/data'
import { PERINGATAN_KALSIUM } from '../mesin/ringkas'
import { Judul } from './Dasar'
import { useAplikasi } from './konteks'

const tautan = 'tautan'
export function HalPanduan() {
  const { buka, hasil: h } = useAplikasi()
  const kecil = h.on.filter((b, i) => h.pct[i] > 0.0004 && h.pct[i] < 2 && b.id !== 'minyak').map((b) => b.n)
  return (
    <>
      <Judul kembali={() => buka('lainnya')}>Panduan</Judul>
      <div className="lebar grid gap-4 py-4 md:py-6 [&>section]:panel [&_li]:mb-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6 [&>*]:max-w-[760px]">
        <p className="awas">{PERINGATAN_KALSIUM}</p>
        <section>
          <h2 className="mb-2">Cara mencampur</h2>
          <ol>
            <li>Timbang semua bahan. Giling jagung dan bahan yang masih kasar.</li>
            <li>{kecil.length ? `Campur dulu bahan sedikit (${kecil.join(', ')}) dengan 2 sampai 5 kg jagung atau dedak per 100 kg ransum.` : 'Campur dulu bahan yang jumlahnya di bawah 2 persen dengan sebagian jagung atau dedak.'}</li>
            <li>Aduk bahan berjumlah besar sampai rata, lalu masukkan campuran dari langkah sebelumnya.</li>
            <li>Tuang minyak terakhir, sedikit demi sedikit sambil diaduk.</li>
            <li>Simpan di atas palet, kering dan tertutup. Habiskan dalam 2 sampai 3 minggu.</li>
          </ol>
          <p>Pakai timbangan kecil untuk bahan yang ditulis dalam gram, seperti metionin dan lisin.</p>
        </section>
        <section>
          <h2 className="mb-2">Sebelum dipakai</h2>
          <ul>
            <li>Mutu dedak, tepung ikan, dan bungkil sangat berbeda antar pemasok. Ganti angka nutrisinya dengan hasil lab bila ada.</li>
            <li>Jangan pakai bahan berjamur, tengik, atau menggumpal.</li>
            <li>Ganti pakan bertahap 5 sampai 7 hari dan coba dulu pada sebagian kecil ternak.</li>
            <li>Ikuti dosis premix pada label merek yang Anda pakai.</li>
            <li>Beri tanda pada karung: jenis ternak, fase, dan tanggal campur, supaya pakan bertelur tidak tertukar.</li>
          </ul>
        </section>
        <section>
          <h2 className="mb-2">Keamanan setiap bahan</h2>
          <ul>{B0.filter((b) => b[8]).map((b) => <li key={b[0]}><b>{b[1]}.</b> {b[8]}</li>)}</ul>
        </section>
        <section>
          <h2 className="mb-2">Arti tanda di aplikasi</h2>
          <ul>
            <li><b>Harga contoh:</b> harga bawaan, bukan harga di tempat Anda. Tanda hilang setelah Anda mengisi harga.</li>
            <li><b>Belum terverifikasi:</b> target ini acuan umum, belum diambil dari satu standar resmi. Tanyakan ke penyuluh atau ahli nutrisi.</li>
            <li><b>Kurang atau berlebih:</b> campuran belum memenuhi target untuk nutrisi itu.</li>
          </ul>
          <p>Hasil hitungan adalah perkiraan di atas kertas. Produksi ternak juga dipengaruhi kesehatan, air minum, kandang, dan mutu bahan.</p>
        </section>
        <section>
          <h2 className="mb-2">Asal angka</h2>
          <p>Tautan berikut memerlukan internet.</p>
          <p>Target nutrisi ayam kampung memakai acuan ayam KUB-2: materi Potensi Ayam KUB-2, Balai Penelitian Ternak. Angkanya adalah kadar gizi ransum yang dipakai Balitnak, bukan batas minimum SNI. Protein starter ditulis 21–23% dan energinya 2.850–2.900 kkal/kg; aplikasi memakai angka terendahnya sebagai minimum. Metionin starter dari Juknis BPTP Riau (2021).</p>
          <p>Jumlah makan ayam kampung per minggu: tabel Acuan Pakan UPBS dalam materi Ayam KUB Punya Potensi Besar, BRMP Unggas dan Aneka Ternak (Vol. I 2026). Tabel itu tidak menyebut jenis KUB-nya. Angka satu fase adalah rata-rata minggunya. Sampai umur 10 minggu jumlahnya 2.828 gram. Dalam pengamatan Balitnak, KUB-2 menghabiskan sekitar 2.557 gram (Narayana) atau 2.950 gram (Janaka). Untuk masa bertelur tabel ini memakai 120 gram, sedangkan materi Potensi Ayam KUB-2 menulis 90–100 gram. Kurangi pemberiannya bila pakan sering tersisa.</p>
          <p>Fosfor, serat, dan kalsium maksimum ayam kampung, serta batas bahan ayam: <a className={tautan} href="https://jatim.brmp.pertanian.go.id/storage/assets/uploads/file/RGq9M04zJbCQXnvuJNfRHVlUCjEZkGgNTLNVDnfX.pdf" target="_blank" rel="noreferrer">materi pakan BRMP Jawa Timur</a></p>
          <p>Ayam petelur (SNI 8290:2016), itik petelur (SNI 3908, 3909, dan 3910:2017), bebek pedaging (SNI 8507 dan 8508:2018), dan lisin starter ayam kampung (SNI 7783-1:2022): buku Kumpulan SNI Pakan 2023, Direktorat Pakan, Kementerian Pertanian. SNI ayam petelur sudah punya edisi 2024 yang belum dipakai di sini.</p>
          <p>Konsentrat petelur (SNI 3148-3:2024) dan konsentrat pedaging (SNI 3148.5:2016): dikutip dari Dinas Peternakan Provinsi Lampung, untuk <a className={tautan} href="https://disnakkeswan.lampungprov.go.id/pages/kalkulator-pakan-ayam-petelur" target="_blank" rel="noreferrer">petelur</a> dan <a className={tautan} href="https://disnakkeswan.lampungprov.go.id/pages/kalkulator-pakan-ayam-pedaging-broiler" target="_blank" rel="noreferrer">pedaging</a>. Energi konsentrat petelur dan fosfor tersedia keduanya dari SNI edisi 2009. Ini batas mutu, bukan isi satu merek, jadi ganti dengan angka pada label. Batas pakai 40% adalah nilai umum, bukan angka SNI.</p>
          <p>Fosfor tersedia itik dan bebek, serta sebagian besar bahan: <a className={tautan} href="https://core.ac.uk/download/236128362.pdf" target="_blank" rel="noreferrer">Ketaren, Wartazoa 2002</a></p>
          <p className="mt-3 text-soft">SNI menulis fosfor total, sedangkan aplikasi menghitung fosfor tersedia. Karena itu target fosfor tidak diambil dari SNI.</p>
          <p className="mt-3 text-soft">Angka lain adalah nilai umum yang perlu diperiksa ahli nutrisi: fosfor tersedia ayam petelur dan bahan nabati, batas bahan itik muda, serta jumlah makan harian.</p>
        </section>
      </div>
    </>
  )
}
