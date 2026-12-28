// Halaman Model: ringkasan, arsitektur, kurva pelatihan, dan confusion matrix.
{
const angka = (n, d = 0) => n.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
const persen = n => angka(n * 100, 1) + '%';
const KOSONG = 'Belum diisi';

// Angka rekaan, hanya untuk melihat bentuk halaman saat terisi.
function contohModel() {
  const label = DASAR.map(d => d[0]), mirip = { ha: 'la', la: 'ha', da: 'dha', dha: 'da', nya: 'ba', ba: 'nya', ga: 'ma', pa: 'ha', ta: 'nga', nga: 'ta', ka: 'na', wa: 'dha' };
  const confusion = label.map((a, i) => {
    const b = label.map(() => 0);
    const salah = mirip[a] ? 3 + i * 5 % 6 : 1;
    b[label.indexOf(mirip[a] ?? label[(i + 7) % 20])] = salah;
    b[(i * 3 + 4) % 20] += 1;
    b[i] += 50 - b.reduce((x, y) => x + y);
    return b;
  });
  const n = [...Array(25).keys()];
  const goyang = i => Math.sin(i * 2.7) * .012;
  return {
    nama: 'CNN 3 blok', masukan: '64 × 64 piksel, abu-abu', parameter: 1182420, optimizer: 'Adam, laju belajar 0,001',
    arsitektur: [['Masukan', '64 × 64 × 1'], ['Conv 3×3', '32 filter, ReLU, pooling'], ['Conv 3×3', '64 filter, ReLU, pooling'], ['Conv 3×3', '128 filter, ReLU, pooling'], ['Dense', '128 unit, dropout 0,4'], ['Softmax', '20 kelas']].map(([nama, detail]) => ({ nama, detail })),
    data: { latih: 7000, validasi: 2000, uji: 1000 },
    riwayat: {
      akurasi: n.map(i => .985 - .8 * Math.exp(-i / 4)), valAkurasi: n.map(i => .915 - .72 * Math.exp(-i / 4) + goyang(i)),
      loss: n.map(i => .06 + 2.6 * Math.exp(-i / 4)), valLoss: n.map(i => .31 + 2.3 * Math.exp(-i / 3.6) + goyang(i) * 3),
    },
    label, confusion,
  };
}

const tip = $('m-tip');
function tampilTip(e, ...isi) {
  tip.replaceChildren(...isi); tip.hidden = false;
  const b = tip.getBoundingClientRect();
  tip.style.left = Math.max(8, Math.min(innerWidth - b.width - 8, e.clientX + 14)) + 'px';
  tip.style.top = Math.max(8, e.clientY - b.height - 14) + 'px';
}
const tutupTip = () => { tip.hidden = true; };

function svg(tag, a, ...anak) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const k in a) e.setAttribute(k, a[k]);
  e.append(...anak); return e;
}
const SERI = [['Latih', 'var(--seri1)'], ['Validasi', 'var(--seri2)']];
function grafik(wadah, deret, bentuk, maks) {
  const L = wadah.clientWidth, T = 250, ki = 48, ka = 12, at = 12, ba = 34;
  if (!L) return;
  const ada = deret.some(d => d.length), n = Math.max(2, ...deret.map(d => d.length));
  const atas = maks ?? (ada ? Math.ceil(Math.max(...deret.flat()) * 2) / 2 : 1);
  const x = i => ki + i / (n - 1) * (L - ki - ka), y = v => at + (1 - v / atas) * (T - at - ba);
  const g = svg('svg', { width: L, height: T, role: 'img', 'aria-label': wadah.dataset.nama + ' per epoch' });
  for (let i = 0; i <= 4; i++) {
    const v = atas * i / 4;
    g.append(svg('line', { x1: ki, x2: L - ka, y1: y(v), y2: y(v), stroke: 'var(--garis)', 'stroke-width': i ? .6 : 1.4 }));
    if (ada) g.append(svg('text', { x: ki - 8, y: y(v) + 5, 'text-anchor': 'end' }, bentuk(v)));
  }
  if (!ada) g.append(svg('text', { x: (L + ki) / 2, y: T / 2 - 6, 'text-anchor': 'middle' }, KOSONG));
  else {
    for (const i of new Set([0, Math.round((n - 1) / 2), n - 1])) g.append(svg('text', { x: x(i), y: T - 10, 'text-anchor': i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle' }, 'Epoch ' + (i + 1)));
    deret.forEach((d, s) => d.length && g.append(svg('path', { d: 'M' + d.map((v, i) => x(i) + ' ' + y(v)).join('L'), fill: 'none', stroke: SERI[s][1], 'stroke-width': 2.4, 'stroke-linejoin': 'round' })));
    const garis = svg('line', { y1: at, y2: T - ba, stroke: 'var(--redup)', visibility: 'hidden' });
    g.append(garis);
    g.onpointermove = e => {
      const i = Math.max(0, Math.min(n - 1, Math.round((e.clientX - g.getBoundingClientRect().left - ki) / (L - ki - ka) * (n - 1))));
      garis.setAttribute('x1', x(i)); garis.setAttribute('x2', x(i)); garis.setAttribute('visibility', 'visible');
      tampilTip(e, el('b', {}, 'Epoch ' + (i + 1)), ...deret.map((d, s) => d[i] == null ? null : el('div', {}, el('i', { style: `background:${SERI[s][1]}` }), `${SERI[s][0]} ${bentuk(d[i], true)}`)).filter(Boolean));
    };
    g.onpointerleave = () => { garis.setAttribute('visibility', 'hidden'); tutupTip(); };
  }
  wadah.replaceChildren(g);
}

let info = INFO_MODEL, contoh = false;
function gambarGrafik() {
  const r = info.riwayat;
  grafik($('m-akurasi'), [r.akurasi, r.valAkurasi], (v, teliti) => teliti ? persen(v) : angka(v * 100) + '%', 1);
  grafik($('m-loss'), [r.loss, r.valLoss], (v, teliti) => angka(v, teliti ? 3 : 2));
}
function tampil() {
  const { label, confusion: m } = info, terisi = m.length > 0;
  document.body.classList.toggle('angka-contoh', contoh);
  $('m-spanduk').hidden = !contoh;
  $('m-alih').textContent = contoh ? 'Tutup angka contoh' : 'Lihat dengan angka contoh';
  $('m-alih').hidden = INFO_MODEL.confusion.length > 0;

  const jumlahBaris = m.map(b => b.reduce((x, y) => x + y, 0)), jumlahKolom = m.map((_, j) => m.reduce((s, b) => s + b[j], 0));
  const total = jumlahBaris.reduce((x, y) => x + y, 0);
  const kelas = m.map((b, i) => {
    const presisi = jumlahKolom[i] ? b[i] / jumlahKolom[i] : 0, recall = jumlahBaris[i] ? b[i] / jumlahBaris[i] : 0;
    return { nama: label[i], presisi, recall, f1: presisi + recall ? 2 * presisi * recall / (presisi + recall) : 0, n: jumlahBaris[i] };
  });
  const rata = k => kelas.reduce((s, c) => s + c[k], 0) / kelas.length;
  const jumlahData = Object.values(info.data).reduce((x, y) => x + (y ?? 0), 0);
  $('m-angka').replaceChildren(...[
    ['Akurasi data uji', total ? persen(m.reduce((s, b, i) => s + b[i], 0) / total) : null],
    ['F1 rata-rata', total ? persen(rata('f1')) : null],
    ['Jumlah gambar', jumlahData ? angka(jumlahData) : null],
    ['Parameter model', info.parameter ? angka(info.parameter) : null],
  ].map(([n, v]) => el('div', { class: v ? '' : 'belum' }, el('dt', {}, n), el('dd', {}, v ?? KOSONG))));

  $('m-rincian').replaceChildren(...[['Model', info.nama], ['Gambar masukan', info.masukan], ['Optimizer', info.optimizer], ['Epoch', info.riwayat.akurasi.length || null]]
    .map(([n, v]) => el('div', { class: v ? '' : 'belum' }, el('dt', {}, n), el('dd', {}, String(v ?? KOSONG)))));
  $('m-lapis').replaceChildren(...(info.arsitektur.length ? info.arsitektur : ['Masukan', 'Ekstraksi fitur', 'Klasifikasi', 'Keluaran'].map(nama => ({ nama, detail: KOSONG, belum: true })))
    .map(l => el('li', { class: l.belum ? 'belum' : '' }, el('b', {}, l.nama), el('span', {}, l.detail))));
  $('m-data').replaceChildren(...[['Latih', 'latih'], ['Validasi', 'validasi'], ['Uji', 'uji']].map(([n, k]) => {
    const v = info.data[k], p = jumlahData && v ? v / jumlahData : 0;
    return el('div', {}, el('span', {}, n), el('i', { style: `--n:${p * 100}%` }), el('b', {}, v ? `${angka(v)} (${angka(p * 100)}%)` : KOSONG));
  }));
  gambarGrafik();

  // Confusion matrix
  const nama = terisi ? label : DASAR.map(d => d[0]);
  const tajuk = n => el('th', { scope: 'col' }, jw(DASAR.find(d => d[0] === n)?.[1] ?? ''), n);
  $('m-matriks').replaceChildren(
    el('thead', {}, el('tr', {}, el('td', {}), ...nama.map(tajuk))),
    el('tbody', {}, ...nama.map((a, i) => {
      const kepala = tajuk(a); kepala.scope = 'row';
      return el('tr', {}, kepala, ...nama.map((_, j) => {
        const v = m[i]?.[j], p = v && jumlahBaris[i] ? v / jumlahBaris[i] : 0;
        return el('td', { 'data-i': i, 'data-j': j, class: (i === j ? 'diagonal ' : '') + (p > .45 ? 'pekat' : ''), style: p ? `--p:${Math.round(Math.sqrt(p) * 100)}%` : null }, v ? String(v) : '');
      }));
    })));
  $('m-matriks').onpointermove = e => {
    const s = e.target.closest('td[data-i]');
    if (!s || !terisi) return tutupTip();
    const { i, j } = s.dataset, v = m[i][j];
    tampilTip(e, el('b', {}, `${label[i]} ditebak ${label[j]}`), el('div', {}, `${v} dari ${jumlahBaris[i]} gambar (${persen(jumlahBaris[i] ? v / jumlahBaris[i] : 0)})`));
  };
  $('m-matriks').onpointerleave = tutupTip;

  const tertukar = m.flatMap((b, i) => b.map((v, j) => ({ i, j, v }))).filter(t => t.i !== t.j && t.v).sort((a, b) => b.v - a.v).slice(0, 5);
  $('m-tertukar').replaceChildren(...(tertukar.length ? tertukar.map(t => el('li', {},
    jw(DASAR.find(d => d[0] === label[t.i])?.[1] ?? label[t.i]), el('span', {}, `${label[t.i]} ditebak ${label[t.j]}`),
    jw(DASAR.find(d => d[0] === label[t.j])?.[1] ?? label[t.j]), el('b', {}, t.v + ' kali'))) : [el('li', { class: 'belum' }, el('span', {}, terisi ? 'Tidak ada yang tertukar.' : KOSONG))]));
  $('m-perkelas').hidden = !terisi;
  $('m-kelas').replaceChildren(...kelas.map(k => el('tr', {}, el('th', { scope: 'row' }, k.nama), ...['presisi', 'recall', 'f1'].map(x => el('td', {}, persen(k[x]))), el('td', {}, angka(k.n)))));
}
$('m-alih').onclick = () => { contoh = !contoh; info = contoh ? contohModel() : INFO_MODEL; tampil(); };
const pengamatGrafik = new ResizeObserver(gambarGrafik);
pengamatGrafik.observe($('m-akurasi'));
tampil();
}
