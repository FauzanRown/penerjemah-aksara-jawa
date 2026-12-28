# Carakan: penerjemah aksara Jawa

![Tampilan aplikasi](preview/1-foto.png)

Tampilan web tanpa proses build. Buka `index.html` di browser, atau jalankan:

```bash
python3 -m http.server 8080
```

| Berkas | Isi |
| --- | --- |
| `index.html`, `css/style.css` | Tampilan |
| `js/app.js` | Interaksi: foto, kanvas, ketik, riwayat, belajar aksara |
| `js/alat.js`, `js/potong.js` | Kanvas tulis, penyimpanan, ZIP, pemotong foto |
| `js/dataset.js` | Pengumpul dataset tulisan tangan |
| `js/model.js`, `js/model-info.js` | Halaman model; **isi hasil pelatihan di `model-info.js`** |
| `js/aksara.js` | Alih aksara Latin ↔ Jawa berbasis aturan (bukan AI) |
| `js/api.js` | **Tempat menyambungkan model AI** |

## Menyambungkan model

Isi `API_URL` di `js/api.js`. Format permintaan dan balasan tertulis di berkas itu.
Server di alamat lain perlu mengizinkan CORS. Selama `API_URL` kosong, pengenalan
foto dan tulisan tangan menampilkan hasil contoh. Terjemahan arti pada tab Ketik
baru tersedia untuk frasa contoh (`ARTI`).

## Kamera

Kamera hanya berjalan lewat `http://localhost` atau HTTPS.

## Dataset

ZIP dari halaman Dataset berisi `tulisan/<label>/*.png`, `tulisan.csv`, dan bila ada
koreksi, `koreksi/*.png` serta `koreksi.csv`. Data tersimpan di browser masing-masing
perangkat; nama berkas unik, jadi folder dari beberapa perangkat bisa digabung bila
kode penulisnya berbeda. Pisahkan data latih dan uji berdasarkan kode penulis.

```python
train = keras.utils.image_dataset_from_directory("tulisan", color_mode="grayscale", image_size=(64, 64))
```

## Mengisi halaman model

```python
import json
from sklearn.metrics import confusion_matrix

info = {
    "nama": "CNN 3 blok",
    "masukan": "64 × 64 piksel, abu-abu",
    "parameter": int(model.count_params()),
    "optimizer": "Adam, laju belajar 0,001",
    "arsitektur": [{"nama": "Conv 3×3", "detail": "32 filter, ReLU"}],
    "data": {"latih": len(y_train), "validasi": len(y_val), "uji": len(y_test)},
    "riwayat": {
        "akurasi": [float(v) for v in history.history["accuracy"]],
        "valAkurasi": [float(v) for v in history.history["val_accuracy"]],
        "loss": [float(v) for v in history.history["loss"]],
        "valLoss": [float(v) for v in history.history["val_loss"]],
    },
    "label": class_names,
    "confusion": confusion_matrix(y_test, y_pred, labels=range(len(class_names))).tolist(),
}
with open("js/model-info.js", "w", encoding="utf-8") as f:
    f.write("const INFO_MODEL = " + json.dumps(info, ensure_ascii=False) + ";")
```
