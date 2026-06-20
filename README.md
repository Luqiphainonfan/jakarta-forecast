# Forecasting Harga Rumah Jakarta

Aplikasi web untuk memproyeksikan harga rumah Jakarta 6 bulan ke depan, menggunakan model regresi linear ringan berbasis time index. Dibangun dengan Next.js 14 (App Router) dan siap deploy ke Vercel.

## ⚠️ Catatan penting soal dataset

Aplikasi ini butuh CSV dengan **dua kolom**: `date` dan `price` (satu titik harga per periode waktu — time series).

File `jakarta_house.csv` yang awalnya diberikan **bukan time series** — itu data listing 10.000 unit rumah (kolom: `index, price, district, city, bed_rooms, ...`) tanpa kolom tanggal sama sekali. Dataset semacam itu tidak bisa langsung dipakai untuk forecasting time series.

Sebagai contoh untuk testing, sudah disediakan `sample-data/jakarta_house_timeseries_sample.csv` — 36 bulan data **sintetis** (rata-rata harga per bulan, dengan tren naik + noise, dan beberapa missing value yang sengaja diselipkan) hasil agregasi dari dataset asli. Gunakan file ini untuk mencoba aplikasi, lalu ganti dengan data time series harga rumah Jakarta yang sesungguhnya saat sudah tersedia (misalnya rata-rata harga transaksi/listing per bulan dari sumber Anda).

## Fitur

1. Upload dataset CSV (kolom `date`, `price`) lewat dashboard.
2. Preprocessing otomatis di server:
   - Parsing `date` ke datetime
   - Sorting berdasarkan tanggal
   - Handle missing value (interpolasi linear / forward-backward fill)
   - Resampling ke rata-rata bulanan
3. Model forecasting: **regresi linear** dengan fitur time index (`x = 0, 1, 2, ...` per bulan) — murni TypeScript, tanpa dependency native, sehingga ringan dan kompatibel dengan Vercel Serverless Functions.
4. API endpoint `POST /api/predict` menerima file CSV, mengembalikan JSON forecast.
5. Dashboard: upload CSV → tombol **Jalankan forecast** → grafik harga aktual vs prediksi (Recharts) → tabel prediksi 6 bulan ke depan.

## Struktur proyek

```
jakarta-forecast/
├── app/
│   ├── api/predict/route.ts     # POST /api/predict
│   ├── components/
│   │   ├── UploadCard.tsx       # UI upload + preview CSV (PapaParse)
│   │   ├── ForecastChart.tsx    # Grafik aktual vs prediksi (Recharts)
│   │   └── ForecastTable.tsx    # Tabel hasil prediksi 6 bulan
│   ├── layout.tsx
│   ├── page.tsx                 # Halaman dashboard utama
│   └── globals.css
├── lib/
│   ├── preprocessing.ts         # parsing, sorting, missing value, resampling bulanan
│   └── forecast.ts              # model regresi linear + generate forecast
├── sample-data/
│   └── jakarta_house_timeseries_sample.csv
├── package.json
├── tsconfig.json
├── next.config.js
└── vercel.json
```

## Menjalankan secara lokal

Prasyarat: Node.js 18.18+ atau 20+.

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

## Build production

```bash
npm run build
npm run start
```

## Deploy ke Vercel

### Opsi 1 — Vercel CLI
```bash
npm install -g vercel
vercel
```
Ikuti prompt (login, pilih scope, konfirmasi direktori project). Untuk deploy ke production:
```bash
vercel --prod
```

### Opsi 2 — Lewat GitHub
1. Push folder ini ke repository GitHub.
2. Buka [vercel.com/new](https://vercel.com/new), import repository tersebut.
3. Framework preset otomatis terdeteksi sebagai **Next.js** — tidak perlu ubah build command (`next build`) atau output directory.
4. Klik **Deploy**.

Tidak ada environment variable yang dibutuhkan untuk fitur dasar ini.

## Cara pakai API langsung (tanpa UI)

```bash
curl -X POST https://<domain-anda>/api/predict \
  -F "file=@data.csv" \
  -F "monthsAhead=6"
```

Response:
```json
{
  "forecast": [
    { "date": "2026-07-01", "predicted_price": 4499959449 },
    { "date": "2026-08-01", "predicted_price": 4518682042 }
  ],
  "actual": [ { "date": "2023-07-01", "price": 3816877997 } ],
  "model": { "slope": 18722593.4, "intercept": 3825946085.8, "r2": 0.76 },
  "warnings": []
}
```

- `forecast` — sesuai spesifikasi yang diminta (`date`, `predicted_price`).
- `actual` — data historis bulanan hasil preprocessing (untuk menggambar grafik).
- `model` — `slope`/`intercept` regresi linear, dan `r2` (kecocokan model, 0–1).
- `warnings` — catatan dari tahap preprocessing (mis. jumlah missing value yang diisi).

## Catatan model

Model ini sengaja sederhana (regresi linear satu fitur: indeks waktu bulanan) agar:
- Tidak butuh native binary / Python runtime → aman di Vercel Serverless Functions (Node.js runtime).
- Cepat dilatih ulang setiap request (cocok untuk dataset bulanan, biasanya puluhan titik data).
- Mudah dijelaskan: `harga = slope × bulan_ke-n + intercept`.

Untuk akurasi lebih tinggi pada pola musiman/non-linear, model bisa dikembangkan lebih lanjut (mis. menambahkan fitur musiman, regresi polinomial, atau exponential smoothing) tanpa mengubah arsitektur API.
