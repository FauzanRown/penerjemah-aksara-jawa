// ------------------------------------------------------------------
// SATU-SATUNYA tempat untuk menyambungkan model AI.
// Isi API_URL dengan alamat server Anda, misalnya 'http://localhost:8000/prediksi'.
// Selama masih kosong, aplikasi menampilkan hasil contoh.
//
// Permintaan : POST multipart/form-data, kolom "gambar" (berkas gambar)
// Balasan    : JSON
//   {
//     "aksara": "ꦱꦸꦒꦼꦁꦫꦮꦸꦃ",
//     "latin":  "sugeng rawuh",
//     "arti":   "Selamat datang",
//     "karakter": [ { "aksara": "ꦱꦸ", "latin": "su", "skor": 0.97, "kotak": [0.10, 0.20, 0.08, 0.30] } ]
//   }
// "kotak" boleh dikosongkan. Isinya [x, y, lebar, tinggi] sebagai pecahan 0 sampai 1
// dari ukuran gambar. Jika ada, koreksi menyimpan potongan aksaranya saja.
// ------------------------------------------------------------------
const API_URL = '';

function buatContoh(aksara, latin, arti, skor) {
  return {
    aksara, latin, arti, contoh: true,
    karakter: pecahAksara(aksara).map((a, i) => ({ aksara: a, latin: keLatin(a), skor: skor[i % skor.length] })),
  };
}

const CONTOH = [
  { id: 'jalan', nama: 'Papan jalan', hasil: buatContoh('ꦗꦭꦤ꧀ꦩꦭꦶꦪꦧꦫ', 'jalan maliabara', 'Jalan Malioboro', [.98, .96, .87, .94, .97, .91, .99]) },
  { id: 'naskah', nama: 'Naskah kertas', hasil: buatContoh(keAksara('aja dumèh'), 'aja dumèh', 'Jangan mentang-mentang', [.95, .97, .89, .93]) },
  { id: 'batu', nama: 'Ukiran batu', hasil: buatContoh(keAksara('sugeng rawuh'), 'sugeng rawuh', 'Selamat datang', [.92, .88, .96, .85]) },
];

async function kenaliGambar(gambar) {
  if (!API_URL) {
    await new Promise(r => setTimeout(r, 1400));
    return { ...CONTOH[2].hasil, belumDibaca: true };
  }
  const data = new FormData();
  data.append('gambar', gambar, 'aksara.png');
  const res = await fetch(API_URL, { method: 'POST', body: data });
  if (!res.ok) throw new Error('Server membalas dengan kode ' + res.status);
  return res.json();
}

// Arti untuk frasa pada tombol contoh. Kalimat lain menunggu model terjemahan.
const ARTI = {
  'sugeng rawuh': 'Selamat datang',
  'matur nuwun': 'Terima kasih',
  'sugeng enjing': 'Selamat pagi',
  'kula remen sinau': 'Saya senang belajar',
};
