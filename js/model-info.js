// Isi setelah model selesai dilatih. Nilai null atau [] tampil sebagai "Belum diisi".
// Contoh skrip Python untuk membuat berkas ini otomatis ada di README.md.
const INFO_MODEL = {
  nama: null,            // 'CNN 4 blok'
  masukan: null,         // '64 × 64 piksel, abu-abu'
  parameter: null,       // 1250000
  optimizer: null,       // 'Adam, laju belajar 0,001'
  arsitektur: [],        // [ { nama: 'Conv 3×3', detail: '32 filter, ReLU' }, ... ]
  data: { latih: null, validasi: null, uji: null },   // jumlah gambar
  riwayat: { akurasi: [], valAkurasi: [], loss: [], valLoss: [] }, // satu nilai per epoch, akurasi 0 sampai 1
  label: [],             // ['ha', 'na', ...] sesuai urutan matriks
  confusion: [],         // baris = aksara sebenarnya, kolom = tebakan model
};
