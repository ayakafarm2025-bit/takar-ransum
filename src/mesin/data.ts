// Bahan (B0) dan acuan LAMA disalin persis dari versi 1 (takar-ransum-unggas.html).
// Target yang berlaku (T) disetujui pemilik. Jangan diubah tanpa sumber. tests/unit/mesin.test.ts menjaganya.
export type JenisTernak = 'petelur' | 'kub' | 'itik' | 'bebek'
export type KolomBatas = 0 | 1 | 2 | 3 | 4 | 5
/** [nama, [pk, em, skMaks, caMin, caMaks, p, lys, met], gram/ekor/hari, kolom batas bahan, sumber] */
export type Fase = [string, number[], number, KolomBatas, string]
export interface Ternak { n: string; f: Fase[] }
/** [id, nama, harga contoh, [pk,em,sk,ca,p,lys,met], batas maks per kolom, aktif, warna, min, catatan] */
export type BarisBahan = [string, string, number, number[], number[], 0 | 1, string, number, string]

export const NK = ['pk', 'em', 'sk', 'ca', 'p', 'lys', 'met'] as const
export type KodeNutrisi = (typeof NK)[number]
export const NN: Record<KodeNutrisi, [string, string]> = { pk: ['Protein kasar', '%'], em: ['Energi metabolis', 'kkal/kg'], sk: ['Serat kasar', '%'], ca: ['Kalsium', '%'], p: ['Fosfor tersedia', '%'], lys: ['Lisin', '%'], met: ['Metionin', '%'] }

const GU='Acuan umum, belum diambil dari satu standar resmi.',KU='BRMP Jawa Timur.',KE='Ketaren (2002), mengutip Sinurat (2000).',NR='Ketaren (2002), mengutip NRC (1994).';
/** Acuan versi 1, dipakai formula lama sampai pengguna memperbaruinya. Tidak boleh diubah. */
export const LAMA: Record<JenisTernak, Ternak> = {petelur:{n:'Ayam petelur',f:[['Starter, 0–6 minggu',[19,2850,6,.9,1.1,.42,1,.4],30,0,GU],['Grower, 7–17 minggu',[15.5,2700,7,.9,1.1,.38,.7,.32],70,1,GU],['Produksi, 18 minggu ke atas',[16.5,2700,7,3.6,4.25,.35,.8,.38],115,2,'SNI 8290.5:2016 untuk protein, serat dan kalsium (SNI 3,25–4,25%; aplikasi memakai minimal 3,6%). Lainnya acuan umum.']]},
kub:{n:'Ayam KUB',f:[['Starter, 0–12 minggu',[17.5,2800,7,.9,1.1,.4,.9,.3],45,0,KU],['Grower, 12–20 minggu',[16,2800,7,.9,1.1,.4,.8,.28],75,1,KU],['Bertelur, di atas 20 minggu',[15.6,2650,8,3.2,4,.3,.77,.33],90,2,KU]]},
itik:{n:'Itik petelur',f:[['Starter, 0–8 minggu',[17,3100,7,.6,1,.6,1.05,.37],60,3,KE],['Grower, 9–20 minggu',[15,2700,10,.6,1,.6,.74,.29],110,4,KE],['Bertelur, di atas 20 minggu',[17,2700,10,2.9,3.25,.6,1.05,.37],160,5,KE]]},
bebek:{n:'Bebek pedaging',f:[['Starter, 0–2 minggu',[22,2900,7,.65,1,.4,.9,.4],60,3,NR+' Untuk Pekin.'],['Pembesaran, 2–7 minggu',[16,3000,10,.6,1,.3,.65,.3],180,4,NR+' Untuk Pekin.']]}};

const PU=' Fosfor tersedia: acuan umum.',PK=' Fosfor tersedia: Ketaren (2002).'
const KS=' Fosfor tersedia, serat, dan kalsium maksimum: BRMP Jawa Timur.',K2='Ransum yang dipakai Balitnak saat membentuk ayam KUB-2 (kadar gizi terhitung, bukan SNI), materi Potensi Ayam KUB-2.'
/** Starter ayam kampung pada acuan versi 2, sebelum memakai KUB-2. Dipakai formula lama. */
export const STARTER_KUB1: Fase = ['Starter, 0–4 minggu', [20, 2800, 7, .9, 1.1, .4, .95, .4], 12.5, 0, 'Kebutuhan ayam KUB menurut Juknis BPTP Riau (2021). Lisin: SNI 7783-1:2022 Mutu I.' + KS]
/**
 * Target yang berlaku. Sumber SNI: buku Kumpulan SNI Pakan 2023, Direktorat Pakan, Kementerian Pertanian.
 * SNI memakai fosfor total, sedangkan aplikasi memakai fosfor tersedia, jadi fosfor tetap dari versi 1.
 * Nomor urut fase tersimpan di formula pengguna: jangan digeser. Fase baru ditambahkan di belakang, urutan tampil diatur URUTAN.
 */
export const T: Record<JenisTernak, Ternak> = {
  petelur: { n: 'Ayam petelur', f: [
    ['Prestarter, 0–4 minggu', [20, 2900, 6, .8, 1.2, .42, 1, .5], 30, 0, 'SNI 8290.1:2016.' + PU],
    ['Dara, 11–16 minggu', [15.5, 2700, 8, .8, 1.2, .38, .7, .3], 70, 1, 'SNI 8290.3:2016.' + PU],
    ['Produksi, 19–50 minggu', [16.5, 2700, 7, 3.25, 4.25, .35, .8, .4], 115, 2, 'SNI 8290.5:2016.' + PU],
    ['Starter, 5–10 minggu', [19, 2800, 7, .8, 1.2, .42, .9, .4], 70, 0, 'SNI 8290.2:2016.' + PU],
    ['Prelayer, 17–18 minggu', [16, 2700, 8, 2, 2.7, .38, .75, .35], 70, 1, 'SNI 8290.4:2016.' + PU],
    ['Setelah puncak, di atas 50 minggu', [16, 2650, 8, 3.5, 4.5, .35, .75, .35], 115, 2, 'SNI 8290.6:2016.' + PU],
  ] },
  // Kode 'kub' tidak diganti supaya formula dan cadangan lama tetap terbaca.
  kub: { n: 'Ayam kampung', f: [
    ['Starter, 0–4 minggu', [21, 2850, 7, .9, 1.2, .4, .95, .4], 16.25, 0, K2 + ' Materi itu tidak memberi lisin dan metionin: lisin dari SNI 7783-1:2022 Mutu I, metionin dari Juknis BPTP Riau (2021). Fosfor tersedia dan serat: BRMP Jawa Timur.'],
    ['Grower, 5–20 minggu', [17.5, 2800, 7, .9, 1.1, .4, .9, .4], 85, 1, K2 + KS],
    ['Bertelur, di atas 20 minggu', [16.1, 2800, 8, 3.2, 4, .3, .9, .4], 120, 2, K2 + KS],
  ] },
  itik: { n: 'Itik petelur', f: [
    ['Starter, 0–6 minggu', [18, 2700, 8, .8, 1.2, .6, .85, .38], 60, 3, 'SNI 3908:2017.' + PK],
    ['Dara, 7–18 minggu', [15, 2600, 9, .8, 2, .6, .65, .3], 110, 4, 'SNI 3909:2017.' + PK],
    ['Bertelur, di atas 18 minggu', [17, 2650, 10, 2.9, 4.25, .6, .9, .4], 160, 5, 'SNI 3910:2017.' + PK],
  ] },
  bebek: { n: 'Bebek pedaging', f: [
    ['Starter, 1–30 hari', [20, 2850, 5, .8, 1.2, .4, 1, .37], 60, 3, 'SNI 8507:2018 (itik pedaging).' + PK],
    ['Penggemukan, di atas 30 hari', [18, 2900, 5, .8, 1.2, .3, .75, .28], 180, 4, 'SNI 8508:2018 (itik pedaging).' + PK],
  ] },
}
/** Urutan tampil fase menurut umur */
export const URUTAN: Record<JenisTernak, number[]> = { petelur: [0, 3, 1, 4, 2, 5], kub: [0, 1, 2], itik: [0, 1, 2], bebek: [0, 1] }
/** Fase yang dipilih saat jenis ternak diganti */
export const FASE_AWAL: Record<JenisTernak, number> = { petelur: 2, kub: 2, itik: 2, bebek: 1 }

/**
 * Jumlah makan ayam kampung per minggu umur: [minggu, gram/ekor/hari], menurut nomor fase.
 * Target nutrisi tidak ikut berubah, karena sumbernya hanya memberi angka per fase.
 * Tabel "Acuan Pakan UPBS" dalam materi Ayam KUB Punya Potensi Besar, BRMP Unggas dan Aneka Ternak (Vol. I 2026).
 * Tabel itu memuat minggu 1–72 dan tidak menyebut jenis KUB-nya. Sejak minggu 21 angkanya tetap 120 gram.
 * MINGGU_AKHIR berarti umur itu ke atas.
 */
export const MINGGU: Partial<Record<JenisTernak, [number, number][][]>> = {
  kub: [
    [[1, 5], [2, 13], [3, 20], [4, 27]],
    [[5, 32], [6, 36], [7, 52], [8, 58], [9, 77], [10, 84], [11, 92], [12, 93], [13, 97], [14, 98], [15, 99], [16, 102], [17, 106], [18, 109], [19, 110], [20, 110]],
    [[21, 120], [22, 120], [23, 120], [24, 120], [25, 120]],
  ],
}
export const MINGGU_AKHIR = 25
/** Jumlah makan ayam kampung sebelum tabel UPBS: angka per fase, lalu per minggu. Dipakai untuk mengenali isian lama. */
const MAKAN_LAMA = {
  fase: [12.5, 59, 95],
  minggu: [5, 10, 15, 20, 32, 37, 42, 47, 50, 55, 60, 65, 65, 65, 65, 65, 65, 70, 80, 80, 80, 82, 83, 85, 95],
}
/** Jumlah makan acuan sekarang untuk fase, atau minggu di dalamnya. */
export const makanAcuan = (k: { a: JenisTernak; f: number; minggu?: number }): number =>
  MINGGU[k.a]?.[k.f]?.find(([m]) => m === k.minggu)?.[1] ?? T[k.a].f[k.f][2]
/** Benar bila jumlah makan masih angka bawaan sebelum tabel UPBS. Isian tidak diganti diam-diam. */
export const makanLama = (k: { a: JenisTernak; f: number; minggu?: number; gram: number }): boolean =>
  k.a === 'kub' && k.gram !== makanAcuan(k) && k.gram === (k.minggu ? MAKAN_LAMA.minggu[k.minggu - 1] : MAKAN_LAMA.fase[k.f])
export const SUMBER_MAKAN = 'tabel Acuan Pakan UPBS, BRMP Unggas dan Aneka Ternak (2026).'
export const namaMinggu = (m: number) => (m === MINGGU_AKHIR ? `Minggu ke-${m} dan seterusnya` : `Minggu ke-${m}`)

/** Versi acuan yang dicatat di formula. Formula tanpa catatan ini berasal dari acuan lama. */
export const VERSI_ACUAN = 3
interface Rujukan { a: JenisTernak; f: number; t: number[]; acuan?: number; minggu?: number }
const sama = (x: number[], y: number[]) => x.every((v, i) => v === y[i])
/** Benar bila formula masih memakai acuan sebelumnya. Dari versi 2 ke 3 hanya target starter ayam kampung yang berubah. */
export const acuanLama = (k: Rujukan) =>
  k.acuan !== VERSI_ACUAN && !(k.acuan === 2 && !(k.a === 'kub' && k.f === 0)) && !sama(k.t, T[k.a].f[k.f][1])
/** Fase dan sumber yang benar untuk sebuah formula, supaya umur pada formula lama tidak berubah diam-diam. */
export function faseUntuk(k: Rujukan): Fase {
  if (!acuanLama(k)) return T[k.a].f[k.f]
  // Starter ayam kampung sempat memakai lisin 0,90 dengan umur yang sudah baru
  if (k.a === 'kub' && k.f === 0 && (k.acuan === 2 || (k.t[0] === 20 && k.t[6] === .9))) return STARTER_KUB1
  return LAMA[k.a].f[k.f] ?? T[k.a].f[k.f]
}

/** Nama fase, atau nama fase dengan minggu umurnya bila dipilih. */
export function namaFase(k: Rujukan): string {
  const n = faseUntuk(k)[0]
  return k.minggu ? `${n.split(', ')[0]}, ${namaMinggu(k.minggu).toLowerCase()}` : n
}

// Batas maks: [ayam starter, grower, bertelur, itik starter, grower, bertelur]
export const B0: BarisBahan[] = [
['jagung','Jagung giling',6000,[8.5,3300,3.78,.02,.08,.2,.18],[70,70,70,70,70,70],1,'#f2a50c',0,'Pastikan kering dan bebas jamur.'],
['dedak','Dedak / bekatul',4000,[12,2400,13.82,.2,.22,.45,.25],[5,10,25,15,40,50],1,'#b98a4e',0,'Pilih yang segar dan tidak bercampur sekam.'],
['menir','Menir beras',7500,[10.2,2660,1.57,.09,.05,.3,.17],[40,40,40,40,40,40],0,'#e8dcc0',0,''],
['gaplek','Tepung gaplek (ubi kayu)',3500,[2,3200,3.81,.33,.05,.07,.01],[10,10,10,10,20,30],0,'#d8cbb0',0,'Harus kering. Ubi kayu mentah mengandung racun sianida.'],
['sbm','Bungkil kedelai',8500,[44,2240,8.62,.32,.25,2.6,.5],[30,30,40,40,40,40],1,'#8a5a1f',0,''],
['ikan','Tepung ikan',14000,[55,2960,5.66,5.3,2.8,5.07,1.79],[5,5,6,8,8,8],1,'#6f6a62',0,'Waspadai campuran pasir dan garam.'],
['mbm','Tepung daging dan tulang',9500,[50,2150,3,10,5,2.6,.7],[4,5,5,4,5,5],0,'#7b3f2c',0,''],
['kelapa','Bungkil kelapa',4500,[18.6,1410,13.39,.14,.2,.55,.3],[5,15,20,5,20,30],0,'#5f4630',0,'Mudah tengik dan berjamur.'],
['sawit','Bungkil inti sawit',3000,[18.7,2050,11.57,.21,.16,.61,.34],[5,10,10,5,10,20],0,'#4a3a2a',0,''],
['keong','Tepung keong',6000,[44,2700,7.81,.69,.35,2.6,.89],[0,3,5,5,15,20],0,'#55655c',0,'Rebus dulu sebelum dikeringkan dan digiling.'],
['udang','Tepung kepala udang',5000,[30,2000,21.42,7.86,.9,1.5,.57],[0,3,5,5,15,20],0,'#d9705a',0,''],
['kons','Konsentrat petelur',0,[30,1800,9,10.5,.6,1.7,.8],[0,0,40,0,0,40],0,'#94712d',0,'Angka ini batas mutu SNI, bukan isi satu merek. Ganti sesuai label. Biasanya sudah mengandung premix dan garam.'],
['konsbr','Konsentrat pedaging',0,[37,2800,8,2.7,.8,2.5,.9],[40,40,0,0,0,0],0,'#b0603a',0,'Angka ini batas mutu SNI, bukan isi satu merek. Ganti sesuai label. Biasanya sudah mengandung premix dan garam.'],
['minyak','Minyak sawit',17000,[0,8600,0,0,0,0,0],[5,5,5,5,5,5],1,'#e2661a',0,''],
['kapur','Tepung batu (kapur pakan)',900,[0,0,0,38,0,0,0],[3,3,11,3,3,10],1,'#bdb8ac',0,'Gunakan kapur pakan, bukan kapur bangunan.'],
['dcp','DCP',11000,[0,0,0,22,18,0,0],[4,4,4,4,4,4],1,'#9aa0a3',0,''],
['garam','Garam',2500,[0,0,0,0,0,0,0],[.25,.25,.25,.25,.25,.25],1,'#cfd6d8',.25,''],
['premix','Premix vitamin-mineral',30000,[0,0,0,0,0,0,0],[.5,.5,.5,.5,.5,.5],1,'#c3210f',.5,'Samakan dosis dengan label.'],
['met','DL-metionin',55000,[58,3600,0,0,0,0,99],[.4,.4,.4,.4,.4,.4],1,'#e9b4a8',0,''],
['lys','L-lisin HCl',30000,[94,4000,0,0,0,78,0],[.4,.4,.4,.4,.4,.4],1,'#d3a0c0',0,'']];
export interface Bahan {
  id: string; n: string; rp: number; v: number[]; max: number; on: boolean; c: string; min: number; note: string
  /** Bahan buatan pengguna */
  own?: boolean
  /** Harga masih harga contoh bawaan */
  contoh: boolean
}
export const bahanAwal = (k: KolomBatas): Bahan[] =>
  B0.map((b) => ({ id: b[0], n: b[1], rp: b[2], v: [...b[3]], max: b[4][k], on: !!b[5], c: b[6], min: b[7], note: b[8], contoh: b[2] > 0 }))

const KONS_LAMA = [33, 2100, 6, 11, 1.2, 1.9, .85] // tanpa sumber, dipakai sebelum angka SNI
/** Tambahkan bahan bawaan yang baru ke daftar lama. Bahan yang sedang dipakai tidak diubah, jadi hitungannya tetap. */
export function lengkapi(b: Bahan[], k: KolomBatas): Bahan[] {
  const awal = bahanAwal(k)
  const isi = b.map((x) => {
    const baru = x.id === 'kons' && !x.on && x.v.length === KONS_LAMA.length && sama(x.v, KONS_LAMA) ? awal.find((y) => y.id === 'kons')! : null
    return baru ? { ...x, v: baru.v, note: baru.note, ...(x.contoh ? { rp: 0, contoh: false } : {}) } : x
  })
  for (const [i, x] of awal.entries()) {
    if (isi.some((y) => y.id === x.id)) continue
    const sebelum = i ? isi.findIndex((y) => y.id === awal[i - 1].id) : -1
    isi.splice(sebelum + 1, 0, { ...x, on: false })
  }
  return isi
}

/** Fase bertelur dan prelayer: pakannya tinggi kalsium. */
export const tinggiKalsium = ([, t, , kolom]: Fase) => kolom === 2 || kolom === 5 || t[3] >= 2

/** Nutrisi yang targetnya masih acuan umum, belum dari standar resmi. */
export function belumTerverifikasi([, , , , sumber]: Fase): KodeNutrisi[] {
  if (sumber === GU) return [...NK]
  if (sumber.includes('Lainnya acuan umum')) return ['em', 'p', 'lys', 'met']
  return sumber.endsWith(PU) ? ['p'] : []
}
