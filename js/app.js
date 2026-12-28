{
/* ---------- Hasil ---------- */
const hasilMode = {}; // hasil terakhir tiap mode, agar tidak hilang saat pindah tab
let kendaliFoto = 'pilih';
let mode = 'foto', urutan = 0, pilihan = null; // pilihan = aksara yang sedang dikoreksi

function gambarHasil() {
  const kotak = $('hasil'), h = hasilMode[mode];
  if (!h) {
    kotak.replaceChildren(el('div', { class: 'kosong' }, jw('ꦲ'), el('p', {}, {
      foto: kendaliFoto === 'potong' ? 'Tarik sudut kotak sampai pas di sekitar aksara, lalu pilih Baca aksara.' : 'Pilih atau ambil foto untuk melihat bacaannya.',
      tulis: 'Tulis aksara di kertas, lalu pilih Kenali tulisan.',
      ketik: 'Ketik sesuatu, hasilnya langsung muncul di sini.',
    }[mode])));
    return;
  }
  if (h.status === 'proses') return kotak.replaceChildren(el('div', { class: 'kosong' }, jw('ꦲꦤꦕ'), el('p', {}, 'Membaca aksara…')));
  if (h.status === 'galat') {
    kotak.replaceChildren(el('div', { class: 'kosong' }, el('p', {}, 'Gambar belum bisa dibaca. ' + h.pesan),
      el('button', { class: 'tombol', onclick: h.ulang }, 'Coba lagi')));
    return;
  }
  const keJawa = h.arah === 'latin';
  const utama = keJawa ? h.aksara : h.latin;
  const salin = el('button', { class: 'tombol utama', id: 'salin' }, 'Salin hasil');
  salin.onclick = async () => {
    try { await navigator.clipboard.writeText(utama); salin.textContent = 'Tersalin'; }
    catch { salin.textContent = 'Gagal menyalin'; }
    setTimeout(() => salin.textContent = 'Salin hasil', 1600);
  };
  const simpan = el('button', { class: 'tombol' }, 'Simpan');
  simpan.onclick = () => { tambahRiwayat(h); simpan.textContent = 'Tersimpan'; simpan.disabled = true; };

  const isi = [
    h.belumDibaca && el('p', { class: 'catatan' }, 'Ini hasil contoh. Model AI belum disambungkan, jadi gambar Anda belum dibaca.'),
    el('div', {}, el('h2', {}, keJawa ? 'Aksara Jawa' : 'Bacaan Latin'), el('div', { class: 'besar' + (keJawa ? ' jw' : '') }, utama)),
    el('div', {}, el('h2', {}, 'Arti dalam bahasa Indonesia'),
      h.arti ? el('p', { class: 'arti' }, h.arti) : el('p', {}, h.perluArti ? 'Bacaan sudah dikoreksi, jadi arti sebelumnya tidak dipakai lagi.' : 'Arti kalimat ini akan muncul setelah model AI disambungkan.')),
  ];
  if (h.karakter?.length) {
    const adaSkor = h.karakter[0].skor != null;
    isi.push(el('div', {}, el('h2', {}, adaSkor ? 'Keyakinan per aksara' + (h.contoh ? ' (angka contoh)' : '') : 'Aksara satu per satu'),
      adaSkor ? el('p', { class: 'kecil' }, 'Ada yang salah baca? Ketuk aksaranya untuk membetulkan.') : null,
      el('ul', { class: 'skor' }, ...h.karakter.map((k, i) => {
        if (!adaSkor) return el('li', {}, jw(k.aksara), el('b', {}, k.latin));
        const persen = Math.round(k.skor * 100);
        return el('li', {}, el('button', {
          'aria-expanded': pilihan === i, 'aria-label': `Betulkan ${k.latin}, keyakinan ${persen}%`, class: k.semula ? 'betul' : '',
          onclick: () => { pilihan = pilihan === i ? null : i; gambarHasil(); $('hasil').querySelectorAll('.skor button')[i]?.focus(); },
        }, jw(k.aksara), el('b', {}, k.latin), k.semula ? 'dikoreksi' : persen + '%', el('i', { style: `--n:${k.semula ? 100 : persen}%` })));
      })),
      adaSkor && h.karakter[pilihan] ? panelKoreksi(h, pilihan) : null));
  }
  if (h.kabarKoreksi) isi.push(el('p', { class: 'catatan' }, h.kabarKoreksi));
  if (h.catatan) isi.push(el('p', { class: 'kecil' }, h.catatan));
  isi.push(el('div', { class: 'baris aksi' }, salin, simpan));
  kotak.replaceChildren(...isi.filter(Boolean));
}

/* ---------- Koreksi ---------- */
function panelKoreksi(h, i) {
  const k = h.karakter[i];
  let kons, vok;
  // Aksara terakhir sebelum vokal yang ditandai; "nma" berarti pasangan ma pada na.
  function urai(t) {
    const u = t.normalize('NFC').toLowerCase().match(/(ng|ny|dh|th|[b-df-hj-np-tv-z])?([aiuéèeêěo])/);
    kons = u ? u[1] ?? 'h' : null; vok = u ? { 'è': 'é', 'ê': 'e', 'ě': 'e' }[u[2]] ?? u[2] : null;
  }
  const isian = el('input', { type: 'text', id: 'koreksi', maxlength: 8, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
  const lihat = jw('', 'lihat'), pesan = el('p', { class: 'kecil', role: 'status' });
  const terap = el('button', { class: 'tombol utama', onclick: () => terapkan(h, i, isian.value.trim().toLowerCase()) }, 'Terapkan');
  const grup = (nama, isi, pilih) => el('div', { class: 'pilih', role: 'group', 'aria-label': nama }, ...isi.map(([nilai, ...muka]) =>
    el('button', { 'data-nilai': nilai, onclick: () => { urai(isian.value); pilih(nilai); isian.value = (kons ?? 'h') + (vok ?? 'a'); segar(); } }, ...muka)));
  const aksara = grup('Aksara', DASAR.map(([l, a]) => [l.slice(0, -1), jw(a), el('small', {}, l)]), v => { kons = v; });
  const vokal = grup('Vokal', ['a', 'i', 'u', 'é', 'e', 'o'].map(v => [v, v]), v => { vok = v; });
  function segar() {
    urai(isian.value);
    const hasil = keAksara(isian.value), sah = pecahAksara(hasil).length === 1 && pecahAksara(hasil)[0] === hasil;
    lihat.textContent = hasil || '–'; terap.disabled = !sah;
    pesan.textContent = sah || !isian.value ? '' : 'Isi satu suku kata saja, misalnya “ja” atau “geng”.';
    for (const [g, v] of [[aksara, kons], [vokal, vok]]) for (const b of g.children) b.setAttribute('aria-pressed', b.dataset.nilai === v);
  }
  isian.value = k.latin; isian.oninput = segar;
  isian.onkeydown = e => { if (e.key === 'Enter' && !terap.disabled) terap.click(); };
  segar();
  return el('div', { class: 'koreksi' },
    el('div', { class: 'baris' }, el('label', { for: 'koreksi' }, 'Seharusnya'), isian, lihat), pesan, aksara, vokal,
    el('div', { class: 'baris' }, terap,
      k.semula ? el('button', { class: 'tombol', onclick: () => terapkan(h, i, null) }, 'Kembalikan') : null,
      el('button', { class: 'tombol', onclick: () => { pilihan = null; gambarHasil(); } }, 'Batal')));
}

// Ganti satu suku kata di bacaan Latin tanpa menghilangkan spasi antarkata.
function gantiLatin(h, i, baru) {
  const rapi = t => t.normalize('NFC').toLowerCase().replace(/[èéêě]/g, 'e');
  const huruf = [...h.latin].map((c, p) => [c, p]).filter(([c]) => !/\s/.test(c));
  if (rapi(huruf.map(x => x[0]).join('')) !== rapi(h.karakter.map(k => k.latin).join(''))) return null;
  const awal = h.karakter.slice(0, i).reduce((n, k) => n + k.latin.length, 0), panjang = h.karakter[i].latin.length;
  const p1 = huruf[awal][1], p2 = huruf[awal + panjang - 1][1] + 1, sela = h.latin.slice(p1, p2).search(/\s/);
  const isi = sela > 0 && sela < baru.length ? baru.slice(0, sela) + ' ' + baru.slice(sela) : baru;
  return h.latin.slice(0, p1) + isi + h.latin.slice(p2);
}

async function terapkan(h, i, baru) {
  const k = h.karakter[i], asli = k.semula ?? { aksara: k.aksara, latin: k.latin };
  const ganti = baru == null ? asli : { aksara: keAksara(baru), latin: baru };
  h.asli ??= { latin: h.latin, arti: h.arti };
  const latin = gantiLatin(h, i, ganti.latin);
  const kembali = ganti.aksara === asli.aksara;
  h.karakter[i] = { ...k, ...ganti, semula: kembali ? undefined : asli, idKoreksi: undefined };
  h.aksara = h.karakter.map(k => k.aksara).join('');
  h.latin = latin ?? keLatin(h.aksara);
  h.perluArti = h.karakter.some(k => k.semula);
  if (h.perluArti) h.arti = null; else Object.assign(h, h.asli);
  pilihan = null;
  h.kabarKoreksi = kembali ? '' : h.contoh ? 'Koreksi diterapkan. Karena ini hasil contoh, koreksinya tidak masuk dataset.' : 'Koreksi diterapkan.';
  gambarHasil();
  try {
    if (k.idKoreksi) await gudang.hapus(k.idKoreksi);
    if (kembali || h.contoh || !h.gambar) return;
    const png = await (await guntingAksara(h.gambar, k.kotak)).arrayBuffer();
    h.karakter[i].idKoreksi = await gudang.tambah({ jenis: 'koreksi', aksara: ganti.aksara, latin: ganti.latin, semula: asli.aksara, urutan: i + 1, cakupan: k.kotak ? 'aksara' : 'gambar utuh', waktu: Date.now(), png });
    h.kabarKoreksi = 'Koreksi diterapkan dan disimpan di Dataset.';
  } catch { h.kabarKoreksi = 'Koreksi diterapkan, tetapi gagal disimpan ke Dataset.'; }
  if (pilihan == null) gambarHasil();
}
async function guntingAksara(gambar, kotak) {
  if (!kotak) return gambar;
  const g = await createImageBitmap(gambar), [x, y, l, t] = kotak;
  const c = el('canvas'); c.width = Math.max(1, l * g.width); c.height = Math.max(1, t * g.height);
  c.getContext('2d').drawImage(g, -x * g.width, -y * g.height);
  return kePng(c);
}

async function jalankan(modeAsal, ambilGambar) {
  const nomor = ++urutan; pilihan = null;
  const pasang = h => { if (nomor === urutan) { hasilMode[modeAsal] = h; gambarHasil(); $('panggung').classList.toggle('pindai', modeAsal === 'foto' && h.status === 'proses'); } };
  $('panggung').classList.remove('pindai');
  // Proses lama yang dibatalkan jangan tertinggal dalam status "membaca".
  for (const m in hasilMode) if (hasilMode[m]?.status === 'proses') delete hasilMode[m];
  pasang({ status: 'proses' });
  try {
    const gambar = await ambilGambar(), h = await kenaliGambar(gambar);
    if (typeof h?.latin !== 'string' || typeof h.aksara !== 'string') throw new Error('Balasan server tidak sesuai format di js/api.js.');
    pasang({ ...structuredClone(h), gambar });
  }
  catch (e) { pasang({ status: 'galat', pesan: e.message, ulang: () => jalankan(modeAsal, ambilGambar) }); }
}

/* ---------- Tab ---------- */
const tab = [...document.querySelectorAll('[role=tab]')];
function pilihMode(m) {
  if (!tab.some(t => t.dataset.mode === m)) m = 'foto';
  mode = m; pilihan = null;
  if (m !== 'foto') tutupKamera();
  for (const t of tab) {
    const aktif = t.dataset.mode === m;
    t.setAttribute('aria-selected', aktif);
    t.tabIndex = aktif ? 0 : -1;
    $('p-' + t.dataset.mode).hidden = !aktif;
  }
  simpanan.taruh('mode', m);
  gambarHasil();
}
tab.forEach((t, i) => {
  t.onclick = () => pilihMode(t.dataset.mode);
  t.onkeydown = e => {
    const geser = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!geser) return;
    const n = tab[(i + geser + tab.length) % tab.length];
    n.focus(); pilihMode(n.dataset.mode);
  };
});

/* ---------- Foto ---------- */
function aturKendali(k) {
  kendaliFoto = k;
  for (const n of ['pilih', 'potong', 'kamera']) $('k-' + n).hidden = n !== k;
}
const LATAR = {
  jalan: `<svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="lg" x2="0" y2="1"><stop stop-color="#4fb6e6"/><stop offset="1" stop-color="#d5f0f5"/></linearGradient></defs><path fill="url(#lg)" d="M0 0h600v400H0z"/><circle cx="500" cy="70" r="34" fill="#fff6cf"/><path fill="#9fcfd6" d="M0 300q90-70 190-30t190-20 220 20v130H0z"/><path fill="#8c3b2c" d="M20 330q70-14 100-60l20-34h110l20 34q30 46 100 60z"/><path fill="#6e2a22" d="M195 236h55l20 34q30 46 100 60H195z"/><path fill="#5b2320" d="M60 330h270v70H60z"/><path fill="#f2c879" d="M90 345h40v55H90zm85 0h40v55h-40zm85 0h40v55h-40z"/><path fill="#2f7d4b" d="M430 400q-10-90 50-110 20-50 70-40 50-20 50 30v120z"/><path fill="#4a4f55" d="M292 150h16v250h-16z"/><path fill="#767c83" d="M292 150h5v250h-5z"/></svg>`,
  naskah: `<svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#7a3f22" d="M0 0h600v400H0z"/><path fill="none" stroke="#66321a" stroke-width="5" d="M0 60q150-20 300 0t300-6M0 135q180 24 330 4t270 8M0 270q140-26 290-2t310-8M0 345q200 18 330 0t270 6"/><path stroke="#532613" stroke-width="4" d="M0 100h600M0 210h600M0 310h600"/></svg>`,
  batu: `<svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#b4533a" d="M0 0h600v400H0z"/><g stroke="#8d3c2a" stroke-width="5">${[0, 1, 2, 3, 4, 5, 6, 7].map(b => `<path d="M0 ${b * 52}h600"/>` + [0, 1, 2, 3, 4, 5, 6].map(k => `<path d="M${k * 110 + (b % 2) * 55} ${b * 52}v52"/>`).join('')).join('')}</g><path fill="#5f8f45" d="M0 400v-46q50-30 90 6 60-26 100 40zM600 400v-60q-60-20-84 14-50-6-66 46z"/></svg>`,
};
const KULIT = { jalan: 'papan', naskah: 'lembar', batu: 'batu' };

function tampilContoh(id) {
  const c = CONTOH.find(c => c.id === id);
  urutan++; pilihan = null; // batalkan proses yang sedang berjalan
  tutupKamera(); aturKendali('pilih'); $('ubah-potongan').hidden = true;
  const adegan = el('div', { class: 'adegan', role: 'img', 'aria-label': `${c.nama} bertuliskan ${c.hasil.latin}` });
  adegan.innerHTML = LATAR[id];
  adegan.append(el('div', { class: KULIT[id] }, id === 'jalan' ? el('b', {}, 'Jl. Malioboro') : null,
    el('div', { class: 'tulisan jw' }, ...c.hasil.karakter.map(k => el('span', {}, k.aksara)))));
  $('panggung').classList.remove('pindai');
  $('panggung').replaceChildren(adegan);
  hasilMode.foto = structuredClone(c.hasil);
  tandaiContoh(id);
  gambarHasil();
}
function tandaiContoh(id) {
  for (const b of $('contoh').children) b.setAttribute('aria-pressed', b.dataset.id === id);
}
$('contoh').append(...CONTOH.map(c => el('button', { class: 'tombol', 'data-id': c.id, onclick: () => tampilContoh(c.id) }, c.nama)));

// Foto baru masuk ke pemotong dulu, baru dikirim ke model.
const PESAN_FOTO = $('pesan-foto').textContent;
const kanvasPotong = el('canvas', { class: 'potong', tabindex: 0, 'aria-label': 'Potong foto. Tombol panah menggeser kotak, Shift dan panah mengubah ukurannya.' });
const pemotong = buatPemotong(kanvasPotong);
let alamatGambar, alamatHasil, nomorBuka = 0, siapPotong = false;
function pesanFoto(t = PESAN_FOTO) { $('pesan-foto').textContent = t; }

async function bukaBerkas(berkas) {
  if (!berkas) return;
  const nomor = ++nomorBuka, alamat = URL.createObjectURL(berkas), citra = new Image();
  citra.src = alamat;
  try { await citra.decode(); if (!citra.naturalWidth) throw 0; }
  catch { URL.revokeObjectURL(alamat); if (nomor === nomorBuka) pesanFoto('Berkas itu tidak bisa dibuka. Gunakan gambar JPG, PNG, atau WebP.'); return; }
  if (nomor !== nomorBuka) return URL.revokeObjectURL(alamat);
  if (alamatGambar) URL.revokeObjectURL(alamatGambar);
  alamatGambar = alamat; siapPotong = true;
  pesanFoto(); aturMiring(0); bukaPemotong(); pemotong.muat(citra);
}
function bukaPemotong() {
  urutan++; pilihan = null;
  tutupKamera(); tandaiContoh(null); aturKendali('potong');
  $('panggung').classList.remove('pindai');
  $('panggung').replaceChildren(kanvasPotong);
  delete hasilMode.foto; gambarHasil(); pemotong.lukis();
}
function aturMiring(d) { $('miring').value = d; $('nilai-miring').textContent = d + '°'; }
$('putar-kiri').onclick = () => pemotong.putar(-1);
$('putar-kanan').onclick = () => pemotong.putar(1);
$('miring').oninput = e => { aturMiring(+e.target.value); pemotong.miring(+e.target.value); };
$('ulang-potong').onclick = () => { aturMiring(0); pemotong.ulang(); };
$('batal-potong').onclick = () => tampilContoh('jalan');
$('ubah-potongan').onclick = bukaPemotong;
$('baca').onclick = async () => {
  const nomor = ++urutan;
  let potongan;
  try { potongan = await pemotong.hasil(); } catch (e) { hasilMode.foto = { status: 'galat', pesan: e.message, ulang: () => $('baca').click() }; return gambarHasil(); }
  if (nomor !== urutan) return;
  if (alamatHasil) URL.revokeObjectURL(alamatHasil);
  alamatHasil = URL.createObjectURL(potongan);
  aturKendali('pilih'); $('ubah-potongan').hidden = false;
  $('panggung').replaceChildren(el('img', { src: alamatHasil, alt: 'Foto yang sudah dipotong' }));
  jalankan('foto', async () => potongan);
};

/* Kamera langsung */
let aliran = null, hadap = 'environment', nomorKamera = 0;
function tutupKamera() {
  nomorKamera++;
  aliran?.getTracks().forEach(t => t.stop());
  if (!aliran) return;
  aliran = null;
  if (kendaliFoto === 'kamera') { if (siapPotong && !$('ubah-potongan').hidden) bukaPemotong(); else tampilContoh('jalan'); }
}
async function bukaKamera() {
  if (!navigator.mediaDevices?.getUserMedia) return pesanFoto('Kamera hanya bisa dibuka lewat localhost atau alamat HTTPS.');
  aliran?.getTracks().forEach(t => t.stop()); aliran = null;
  const nomor = ++nomorKamera;
  pesanFoto('Menunggu izin kamera…');
  try {
    const baru = await navigator.mediaDevices.getUserMedia({ video: { facingMode: hadap, width: { ideal: 1920 } } });
    if (nomor !== nomorKamera) return baru.getTracks().forEach(t => t.stop());
    aliran = baru;
    const video = el('video', { class: hadap === 'user' ? 'cermin' : '', 'aria-label': 'Tampilan kamera langsung' });
    video.muted = video.playsInline = video.autoplay = true;
    video.srcObject = baru;
    urutan++; pilihan = null; delete hasilMode.foto;
    $('panggung').classList.remove('pindai');
    $('panggung').replaceChildren(video, el('span', { class: 'langsung' }, 'Kamera aktif'));
    tandaiContoh(null); aturKendali('kamera'); gambarHasil(); pesanFoto();
    video.play().catch(() => {});
  } catch (e) {
    if (nomor !== nomorKamera) return;
    const sebab = { NotFoundError: 'Kamera tidak ditemukan di perangkat ini.', NotReadableError: 'Kamera sedang dipakai aplikasi lain.' }[e.name] ?? 'Kamera tidak diizinkan atau tidak tersedia di sini. Anda tetap bisa memilih foto.';
    if (kendaliFoto === 'kamera') tampilContoh('jalan');
    pesanFoto(sebab);
  }
}
$('buka-kamera').onclick = bukaKamera;
$('balik-kamera').onclick = () => { hadap = hadap === 'user' ? 'environment' : 'user'; bukaKamera(); };
$('tutup-kamera').onclick = tutupKamera;
$('jepret').onclick = async () => {
  const v = $('panggung').querySelector('video');
  if (!v?.videoWidth) return;
  const c = el('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
  c.getContext('2d').drawImage(v, 0, 0);
  bukaBerkas(await kePng(c));
};
addEventListener('pagehide', tutupKamera);

$('berkas').onchange = e => { bukaBerkas(e.target.files[0]); e.target.value = ''; };
const areaFoto = $('p-foto');
areaFoto.ondragover = e => { e.preventDefault(); $('panggung').classList.add('seret'); };
areaFoto.ondragleave = () => $('panggung').classList.remove('seret');
areaFoto.ondrop = e => { e.preventDefault(); $('panggung').classList.remove('seret'); bukaBerkas(e.dataTransfer.files[0]); };
addEventListener('paste', e => {
  const berkas = [...(e.clipboardData?.files ?? [])].find(f => f.type.startsWith('image/'));
  if (berkas) { location.hash = 'terjemah'; pilihMode('foto'); bukaBerkas(berkas); }
});

/* ---------- Tulis tangan ---------- */
const kertas = buatKertas($('kanvas'), () => +$('tebal').value, n => { for (const id of ['kenali', 'urung', 'bersih']) $(id).disabled = !n; });
$('urung').onclick = kertas.urung;
const kosongkanTulisan = () => { if (hasilMode.tulis?.status === 'proses') urutan++; delete hasilMode.tulis; kertas.bersih(); gambarHasil(); };
$('bersih').onclick = kosongkanTulisan;
$('kenali').onclick = () => { const png = kertas.png(); jalankan('tulis', () => png); };
$('pilih-jiplak').append(el('option', { value: '' }, 'Tanpa contoh'), ...DASAR.map(([l, a]) => el('option', { value: a }, l)));
$('pilih-jiplak').onchange = e => { $('jiplak').textContent = e.target.value; };

/* ---------- Ketik ---------- */
let arah = simpanan.ambil('arah', 'latin');
$('teks').value = simpanan.ambil('teks', 'sugeng rawuh');
$('spasi').checked = simpanan.ambil('spasi', false);

function terjemahKetik() {
  const teks = $('teks').value;
  simpanan.taruh('teks', teks); simpanan.taruh('arah', arah); simpanan.taruh('spasi', $('spasi').checked);
  if (!teks.trim()) delete hasilMode.ketik;
  else {
    const aksara = arah === 'latin' ? keAksara(teks, $('spasi').checked) : teks;
    const latin = arah === 'latin' ? teks : keLatin(teks);
    const kunci = latin.trim().toLowerCase().replace(/\s+/g, ' ');
    const frasa = Object.keys(ARTI).find(f => f === kunci || (arah === 'aksara' && keAksara(f) === aksara.replace(/\s/g, '')));
    hasilMode.ketik = {
      arah, aksara, latin: arah === 'aksara' && frasa ? frasa : latin, arti: ARTI[frasa],
      karakter: pecahAksara(aksara).map(a => ({ aksara: a, latin: keLatin(a) })),
      catatan: arah === 'aksara' && !frasa && aksara.includes('ꦲ') ? 'ꦲ bisa dibaca “ha” atau “a”, dan aksara Jawa tidak memakai spasi. Periksa kembali sesuai konteks.' : '',
    };
    const catatan = hasilMode.ketik.catatan;
    if (!catatan) delete hasilMode.ketik.catatan;
  }
  if (mode === 'ketik') gambarHasil();
}
function aturArah() {
  const latin = arah === 'latin';
  $('dari').textContent = latin ? 'Latin' : 'Aksara Jawa';
  $('ke').textContent = latin ? 'Aksara Jawa' : 'Latin';
  $('teks').classList.toggle('jw', !latin);
  $('teks').placeholder = latin ? 'Ketik bahasa Jawa, misalnya matur nuwun' : 'Ketuk aksara di bawah';
  $('bantu-latin').hidden = !latin;
  $('papan-ketik').hidden = latin;
  terjemahKetik();
}
$('teks').oninput = $('spasi').onchange = terjemahKetik;
$('tukar').onclick = () => {
  const h = hasilMode.ketik;
  if (h) $('teks').value = arah === 'latin' ? h.aksara : h.latin;
  arah = arah === 'latin' ? 'aksara' : 'latin';
  aturArah();
};
$('frasa').append(...Object.keys(ARTI).map(f => el('button', { class: 'tombol', onclick: () => { $('teks').value = f; terjemahKetik(); } }, f)));

const TOMBOL = [
  ['Aksara', DASAR.concat([['re', PA_CEREK], ['le', NGA_LELET]])],
  ['Sandhangan', [['i', '\uA9B6'], ['u', '\uA9B8'], ['é', '\uA9BA'], ['e', '\uA9BC'], ['o', '\uA9BA\uA9B4'], ['-ng', CECAK], ['-r', LAYAR], ['-h', WIGNYAN], ['-ra-', CAKRA], ['-re-', KERET], ['-ya-', PENGKAL], ['pangkon', PANGKON]]],
  ['Angka dan tanda baca', [...'0123456789'].map((d, i) => [d, String.fromCharCode(0xA9D0 + i)]).concat([['koma', '\uA9C8'], ['titik', '\uA9C9']])],
];
function sisip(teks) {
  const t = $('teks'), a = t.selectionStart, b = t.selectionEnd;
  if (t.value.length - (b - a) + teks.length > t.maxLength) return;
  t.setRangeText(teks, a, b, 'end');
  terjemahKetik();
}
$('papan-ketik').append(
  ...TOMBOL.map(([nama, isi]) => el('div', { class: 'kisi', role: 'group', 'aria-label': nama },
    ...isi.map(([l, a]) => el('button', { 'aria-label': l, onclick: () => sisip(a) }, jw(nama === 'Sandhangan' ? '\u25CC' + a : a), el('small', {}, l))))),
  el('div', { class: 'baris' },
    el('button', { class: 'tombol', onclick: () => {
      const t = $('teks'), a = t.selectionStart, b = t.selectionEnd;
      if (a !== b) t.setRangeText('', a, b, 'end'); else if (a) t.setRangeText('', a - 1, a, 'end');
      terjemahKetik();
    } }, 'Hapus satu'),
    el('button', { class: 'tombol', onclick: () => { $('teks').value = ''; terjemahKetik(); } }, 'Kosongkan')));

/* ---------- Riwayat ---------- */
let riwayat = simpanan.ambil('riwayat', []);
function gambarRiwayat() {
  $('riwayat').hidden = !riwayat.length;
  $('daftar-riwayat').replaceChildren(...riwayat.map(r => el('li', {}, jw(r.aksara), el('div', {}, el('b', {}, r.latin)), r.arti ? el('div', {}, r.arti) : null)));
}
function tambahRiwayat({ aksara, latin, arti }) {
  riwayat = [{ aksara, latin, arti }, ...riwayat.filter(r => r.aksara !== aksara)].slice(0, 12);
  simpanan.taruh('riwayat', riwayat); gambarRiwayat();
}
$('hapus-riwayat').onclick = () => { riwayat = []; simpanan.taruh('riwayat', riwayat); gambarRiwayat(); gambarHasil(); };

/* ---------- Belajar ---------- */
const LARIK = ['Ada utusan', 'Saling berselisih', 'Sama kuatnya', 'Keduanya gugur'];
const SANDHANGAN = [['i', 'wulu'], ['u', 'suku'], ['é', 'taling'], ['e', 'pepet'], ['o', 'taling tarung']];
$('tabel').append(...LARIK.map((arti, b) => el('div', {}, el('p', {}, arti),
  el('div', { class: 'larik' }, ...DASAR.slice(b * 5, b * 5 + 5).map(([l, a]) =>
    el('button', { 'data-l': l, onclick: () => rinci(l, a) }, jw(a), el('small', {}, l)))))));
function rinci(l, a) {
  for (const b of $('tabel').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.l === l);
  const k = l.slice(0, -1);
  $('rinci').replaceChildren(
    jw(a, 'raksasa'), el('h3', {}, 'Aksara ' + l),
    el('ul', {}, el('li', {}, jw('\u25CC' + PANGKON + a), 'pasangan'),
      ...SANDHANGAN.map(([v, nama]) => el('li', {}, jw(keAksara(k + v)), k + v, el('br'), nama))),
    el('button', { class: 'tombol', onclick: () => {
      $('pilih-jiplak').value = a; $('jiplak').textContent = a;
      pilihMode('tulis'); kosongkanTulisan(); $('alat').scrollIntoView(); $('tab-tulis').focus({ preventScroll: true });
    } }, 'Latihan menulis ' + l));
}

/* ---------- Halaman ---------- */
function bukaHalaman() {
  const tujuan = location.hash.slice(1), v = ['dataset', 'model'].includes(tujuan) ? tujuan : 'terjemah';
  if (v !== 'terjemah') tutupKamera();
  for (const n of ['terjemah', 'dataset', 'model']) $('v-' + n).hidden = n !== v;
  for (const a of document.querySelectorAll('.menu a')) {
    if (a.hash === '#' + (tujuan === 'belajar' ? tujuan : v)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  if (tujuan === 'belajar') $('belajar').scrollIntoView(); else scrollTo({ top: 0, behavior: 'instant' });
}
addEventListener('hashchange', bukaHalaman);

/* ---------- Mulai ---------- */
$('salam').textContent = keAksara('matur nuwun');
tampilContoh('jalan');
aturArah();
gambarRiwayat();
rinci(...DASAR[12]);
pilihMode(simpanan.ambil('mode', 'foto'));
bukaHalaman();
}
