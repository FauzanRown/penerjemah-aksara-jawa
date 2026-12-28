// Halaman Dataset: mengumpulkan tulisan tangan berlabel dan mengunduhnya sebagai ZIP.
{
const KELOMPOK = {
  dasar: { nama: 'Aksara dasar', kelas: DASAR.map(([l, a]) => ({ label: l, latin: l, aksara: a })) },
  pasangan: { nama: 'Pasangan', kelas: DASAR.map(([l, a]) => ({ label: 'pas_' + l, latin: 'pasangan ' + l, aksara: '\u25CC' + PANGKON + a })) },
  angka: { nama: 'Angka', kelas: [...'0123456789'].map((d, i) => ({ label: 'angka_' + d, latin: 'angka ' + d, aksara: String.fromCharCode(0xA9D0 + i) })) },
};
for (const [id, g] of Object.entries(KELOMPOK)) $('d-kelompok').append(el('option', { value: id }, g.nama));
let kelompok = simpanan.ambil('d-kelompok', 'dasar');
if (!KELOMPOK[kelompok]) kelompok = 'dasar';
$('d-kelompok').value = kelompok;
$('d-target').value = simpanan.ambil('d-target', 20);
$('d-penulis').value = simpanan.ambil('d-penulis', 'P01');
$('d-contoh').checked = simpanan.ambil('d-contoh', true);

let data = [], kini = KELOMPOK[kelompok].kelas[0], alamat = [], sibuk = false;
const kertas = buatKertas($('d-kanvas'), () => +$('d-tebal').value, n => {
  $('d-simpan').disabled = sibuk || !n; $('d-urung').disabled = $('d-bersih').disabled = !n;
});
const jumlah = label => data.filter(d => d.jenis === 'tulisan' && d.label === label).length;
const target = () => Math.max(1, +$('d-target').value || 20);
const penulis = () => $('d-penulis').value.replace(/[^A-Za-z0-9-]/g, '').slice(0, 12) || 'P01';

function pilihKelas(k) { kini = k; kertas.bersih(); tampil(); }
function kelasBerikut() { // yang paling sedikit datanya, diacak bila sama
  const lain = KELOMPOK[kelompok].kelas.filter(k => k !== kini).map(k => ({ k, n: jumlah(k.label) + Math.random() * .9 }));
  return lain.sort((a, b) => a.n - b.n)[0].k;
}
function tampil() {
  $('d-minta').textContent = kini.latin;
  $('d-aksara').textContent = kini.aksara;
  $('d-aksara').hidden = !$('d-contoh').checked;
  const batas = target();
  $('d-kelas').replaceChildren(...KELOMPOK[kelompok].kelas.map(k => {
    const n = jumlah(k.label);
    return el('button', { 'aria-pressed': k === kini, 'aria-label': `${k.latin}, ${n} dari ${batas}`, onclick: () => pilihKelas(k) },
      jw(k.aksara), el('b', {}, `${n}/${batas}`), el('i', { style: `--n:${Math.min(100, n / batas * 100)}%` }));
  }));
  const tulisan = data.filter(d => d.jenis === 'tulisan'), koreksi = data.filter(d => d.jenis === 'koreksi');
  $('d-total').textContent = tulisan.length;
  $('d-koreksi').textContent = koreksi.length;
  $('d-orang').textContent = new Set(tulisan.map(d => d.penulis)).size;
  $('d-unduh').disabled = $('d-hapus').disabled = !data.length;

  alamat.forEach(URL.revokeObjectURL); alamat = [];
  const milik = tulisan.filter(d => d.label === kini.label).reverse();
  $('d-judul-galeri').textContent = `Tulisan “${kini.latin}” yang tersimpan`;
  $('d-galeri').replaceChildren(...milik.slice(0, 40).map(d => {
    const url = URL.createObjectURL(new Blob([d.png], { type: 'image/png' })); alamat.push(url);
    return el('li', {}, el('img', { src: url, alt: `Tulisan ${d.latin} oleh ${d.penulis}` }), el('span', {}, d.penulis),
      el('button', { 'aria-label': `Hapus tulisan ${d.latin} oleh ${d.penulis}`, onclick: () => gudang.hapus(d.id) }, 'Hapus'));
  }));
  $('d-kosong').hidden = milik.length > 0;
}
async function muat() {
  try { data = await gudang.semua(); } catch { kabar('Data tersimpan tidak bisa dibaca.'); }
  $('d-sementara').hidden = !await gudang.sementara();
  tampil();
}
const kabar = t => { $('d-kabar').textContent = t; };

$('d-simpan').onclick = async () => {
  if (sibuk) return;
  sibuk = true; $('d-simpan').disabled = true;
  const k = kini;
  try {
    const png = await (await kertas.png(256, 256)).arrayBuffer();
    await gudang.tambah({ jenis: 'tulisan', label: k.label, latin: k.latin, aksara: k.aksara, penulis: penulis(), waktu: Date.now(), png });
    data = await gudang.semua();
    kabar(`Tulisan “${k.latin}” tersimpan.`);
    pilihKelas(kelasBerikut());
  } catch { kabar('Gagal menyimpan. Ruang penyimpanan browser mungkin penuh.'); }
  sibuk = false;
};
$('d-lewati').onclick = () => pilihKelas(kelasBerikut());
$('d-urung').onclick = kertas.urung;
$('d-bersih').onclick = kertas.bersih;
$('d-kelompok').onchange = e => { kelompok = e.target.value; simpanan.taruh('d-kelompok', kelompok); pilihKelas(KELOMPOK[kelompok].kelas[0]); };
$('d-target').onchange = () => { $('d-target').value = target(); simpanan.taruh('d-target', target()); tampil(); };
$('d-penulis').onchange = () => { $('d-penulis').value = penulis(); simpanan.taruh('d-penulis', penulis()); };
$('d-contoh').onchange = e => { simpanan.taruh('d-contoh', e.target.checked); tampil(); };
duaKali($('d-hapus'), async () => { await gudang.kosongkan(); kabar('Semua data dihapus.'); });

const csv = baris => '\uFEFF' + baris.map(b => b.map(s => /[",\n]/.test(s ?? '') ? `"${String(s).replace(/"/g, '""')}"` : s ?? '').join(',')).join('\r\n');
$('d-unduh').onclick = async () => {
  $('d-unduh').disabled = true;
  try {
    const berkas = [], tulisan = [['berkas', 'label', 'aksara', 'penulis', 'waktu']], koreksi = [['berkas', 'aksara_benar', 'latin_benar', 'aksara_terbaca', 'urutan', 'cakupan', 'waktu']];
    for (const d of data) {
      const waktu = new Date(d.waktu).toISOString();
      if (d.jenis === 'tulisan') {
        const nama = `${d.label}/${d.label}_${d.penulis}_${d.waktu}_${d.id}.png`;
        berkas.push({ nama: 'tulisan/' + nama, data: d.png });
        tulisan.push([nama, d.label, d.aksara, d.penulis, waktu]);
      } else {
        const nama = `koreksi_${d.waktu}_${d.id}.png`;
        berkas.push({ nama: 'koreksi/' + nama, data: d.png });
        koreksi.push([nama, d.aksara, d.latin, d.semula, d.urutan, d.cakupan, waktu]);
      }
    }
    if (tulisan.length > 1) berkas.push({ nama: 'tulisan.csv', data: csv(tulisan) });
    if (koreksi.length > 1) berkas.push({ nama: 'koreksi.csv', data: csv(koreksi) });
    await unduh('dataset-aksara-jawa.zip', buatZip(berkas));
    kabar('Dataset siap diunduh.');
  } catch (e) { kabar(e.message); }
  $('d-unduh').disabled = !data.length;
};
addEventListener('gudang', muat);
muat();
}
