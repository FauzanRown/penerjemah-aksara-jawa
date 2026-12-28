// Alat bantu yang dipakai semua halaman.
const $ = id => document.getElementById(id);

// Pembuat elemen kecil; teks selalu masuk sebagai teks, bukan HTML.
function el(tag, atribut = {}, ...anak) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(atribut)) {
    if (v == null) continue;
    k.startsWith('on') ? e.addEventListener(k.slice(2), v) : e.setAttribute(k, v);
  }
  e.append(...anak.filter(a => a != null));
  return e;
}
const jw = (teks, kelas = '') => el('span', { class: 'jw ' + kelas, lang: 'jv-Java' }, teks);

const simpanan = {
  ambil(k, bawaan) { try { return JSON.parse(localStorage.getItem('carakan-' + k)) ?? bawaan; } catch { return bawaan; } },
  taruh(k, v) { try { localStorage.setItem('carakan-' + k, JSON.stringify(v)); } catch { /* penyimpanan tidak tersedia */ } },
};

const kePng = kanvas => new Promise((ya, tidak) => kanvas.toBlob(b => b ? ya(b) : tidak(new Error('Gambar gagal dibuat.')), 'image/png'));

// Tombol yang meminta satu ketukan lagi sebelum menghapus.
function duaKali(tombol, aksi) {
  const asli = tombol.textContent;
  let jeda;
  const pulih = () => { clearTimeout(jeda); jeda = null; tombol.textContent = asli; };
  tombol.onclick = () => {
    if (jeda) { pulih(); aksi(); } else { tombol.textContent = 'Ketuk lagi untuk menghapus'; jeda = setTimeout(pulih, 3000); }
  };
}

/* Area menulis. Titik dan tebal disimpan relatif terhadap ukuran kanvas. */
function buatKertas(kanvas, ambilTebal, saatBerubah) {
  const kuas = kanvas.getContext('2d');
  let goresan = [], aktif = null;
  function lukis(k, l, t) {
    k.lineCap = k.lineJoin = 'round';
    k.strokeStyle = '#35092c';
    for (const g of goresan) {
      const p = g.titik.map(([x, y]) => [x * l, y * t]);
      k.lineWidth = g.tebal * l;
      k.beginPath(); k.moveTo(...p[0]);
      if (p.length === 1) k.lineTo(p[0][0] + .1, p[0][1]);
      for (let i = 1; i < p.length; i++) k.quadraticCurveTo(...p[i - 1], (p[i - 1][0] + p[i][0]) / 2, (p[i - 1][1] + p[i][1]) / 2);
      if (p.length > 1) k.lineTo(...p.at(-1));
      k.stroke();
    }
  }
  function segarkan() {
    const r = devicePixelRatio || 1, l = kanvas.clientWidth, t = kanvas.clientHeight;
    kuas.setTransform(r, 0, 0, r, 0, 0);
    kuas.clearRect(0, 0, l, t);
    lukis(kuas, l, t);
    saatBerubah(goresan.length);
  }
  function ukur() {
    const r = devicePixelRatio || 1;
    if (!kanvas.clientWidth) return;
    kanvas.width = kanvas.clientWidth * r; kanvas.height = kanvas.clientHeight * r;
    segarkan();
  }
  const pengamat = new ResizeObserver(ukur);
  pengamat.observe(kanvas);
  const titik = e => { const b = kanvas.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; };
  kanvas.onpointerdown = e => {
    if (aktif || e.button) return;
    kanvas.setPointerCapture(e.pointerId);
    aktif = { id: e.pointerId, tebal: ambilTebal() / kanvas.clientWidth, titik: [titik(e)] };
    goresan.push(aktif); segarkan();
  };
  kanvas.onpointermove = e => { if (aktif?.id === e.pointerId) { aktif.titik.push(titik(e)); segarkan(); } };
  kanvas.onpointerup = kanvas.onpointercancel = e => { if (aktif?.id === e.pointerId) aktif = null; };
  return {
    urung() { goresan.pop(); segarkan(); },
    bersih() { goresan = []; aktif = null; segarkan(); },
    // PNG berlatar putih, tanpa garis bantu dan huruf jiplakan.
    png(l = kanvas.clientWidth, t = kanvas.clientHeight) {
      const c = el('canvas'); c.width = l; c.height = t;
      const k = c.getContext('2d');
      k.fillStyle = '#fff'; k.fillRect(0, 0, l, t);
      lukis(k, l, t);
      return kePng(c);
    },
  };
}

/* Unduhan: lewat izin halaman di claude.ai, atau tautan biasa di server sendiri. */
const izinUnduh = window.claude?.use ? window.claude.use('downloads').catch(() => null) : null;
async function unduh(nama, blob) {
  if (izinUnduh) {
    const d = await izinUnduh;
    if (!d) throw new Error('Unduhan tidak tersedia di tampilan ini. Buka aplikasi dari komputer Anda.');
    try { await d.save({ filename: nama, data: blob }); }
    catch (e) { throw new Error(e.code === 'declined' ? 'Unduhan dibatalkan.' : 'Unduhan gagal. Coba lagi sebentar.'); }
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = el('a', { href: url, download: nama });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/* ZIP tanpa kompresi (PNG memang sudah terkompresi). */
const TABEL_CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n; });
function buatZip(berkas) {
  const bagian = [], pusat = [];
  let posisi = 0;
  const kini = new Date();
  const jam = kini.getHours() << 11 | kini.getMinutes() << 5 | kini.getSeconds() >> 1;
  const tgl = (kini.getFullYear() - 1980) << 9 | (kini.getMonth() + 1) << 5 | kini.getDate();
  for (const { nama, data } of berkas) {
    const isi = typeof data === 'string' ? new TextEncoder().encode(data) : new Uint8Array(data);
    const n = new TextEncoder().encode(nama);
    let crc = 0xFFFFFFFF;
    for (const b of isi) crc = TABEL_CRC[(crc ^ b) & 255] ^ (crc >>> 8);
    crc = (crc ^ 0xFFFFFFFF) >>> 0;
    const umum = v => { // 26 byte yang sama di kepala lokal dan pusat
      const d = new DataView(new ArrayBuffer(26));
      [[0, 20], [2, 0x0800], [4, 0], [6, jam], [8, tgl]].forEach(([o, x]) => d.setUint16(o, x, true));
      d.setUint32(10, crc, true); d.setUint32(14, isi.length, true); d.setUint32(18, isi.length, true);
      d.setUint16(22, n.length, true);
      return new Uint8Array(d.buffer);
    };
    bagian.push(Uint8Array.of(0x50, 0x4B, 3, 4), umum(), n, isi);
    const ekor = new DataView(new ArrayBuffer(14));
    ekor.setUint32(10, posisi, true);
    pusat.push(Uint8Array.of(0x50, 0x4B, 1, 2, 20, 0), umum(), new Uint8Array(ekor.buffer), n);
    posisi += 30 + n.length + isi.length;
  }
  const besar = pusat.reduce((s, p) => s + p.length, 0);
  const akhir = new DataView(new ArrayBuffer(22));
  akhir.setUint32(0, 0x06054B50, true);
  akhir.setUint16(8, berkas.length, true); akhir.setUint16(10, berkas.length, true);
  akhir.setUint32(12, besar, true); akhir.setUint32(16, posisi, true);
  return new Blob([...bagian, ...pusat, akhir.buffer], { type: 'application/zip' });
}

/* Gudang data latih di IndexedDB. Jika tidak tersedia, simpan di memori saja. */
const gudang = (() => {
  let memori = null, nomor = 0;
  const janji = r => new Promise((ya, tidak) => { r.onsuccess = () => ya(r.result); r.onerror = () => tidak(r.error); });
  const buka = new Promise(ya => {
    try {
      const r = indexedDB.open('carakan', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('data', { keyPath: 'id', autoIncrement: true });
      r.onsuccess = () => ya(r.result);
      r.onerror = () => { memori = new Map(); ya(null); };
    } catch { memori = new Map(); ya(null); }
  });
  const toko = async (cara = 'readonly') => (await buka)?.transaction('data', cara).objectStore('data');
  const kabari = () => dispatchEvent(new Event('gudang'));
  return {
    async sementara() { await buka; return !!memori; },
    async semua() { const t = await toko(); return t ? janji(t.getAll()) : [...memori.values()]; },
    async tambah(isi) {
      const t = await toko('readwrite');
      let id;
      if (t) id = await janji(t.add(isi)); else memori.set(id = ++nomor, { ...isi, id });
      kabari(); return id;
    },
    async hapus(id) { const t = await toko('readwrite'); if (t) await janji(t.delete(id)); else memori.delete(id); kabari(); },
    async kosongkan() { const t = await toko('readwrite'); if (t) await janji(t.clear()); else memori.clear(); kabari(); },
  };
})();
