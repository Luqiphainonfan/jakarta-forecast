"use client";

import { useState } from "react";
import UploadCard from "./components/UploadCard";
import ForecastChart from "./components/ForecastChart";
import ForecastTable from "./components/ForecastTable";

interface PredictResponse {
  forecast: { date: string; predicted_price: number }[];
  actual: { date: string; price: number }[];
  model: { slope: number; intercept: number; r2: number };
  warnings: string[];
}

export default function DashboardPage() {
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [previewRowCount, setPreviewRowCount] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PredictResponse | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  function handleFileSelected(selected: File, previewRows: Record<string, unknown>[]) {
    setFile(selected);
    setFileName(selected.name);
    setResult(null);
    setApiError(null);

    if (previewRows.length === 0) {
      setUploadError("File tidak dapat dibaca sebagai CSV.");
      setPreviewRowCount(null);
      return;
    }

    const cols = Object.keys(previewRows[0]).map((c) => c.trim().toLowerCase());
    if (!cols.includes("date") || !cols.includes("price")) {
      setUploadError("CSV harus memiliki kolom 'date' dan 'price'.");
      setPreviewRowCount(null);
      return;
    }

    setUploadError(null);
    setPreviewRowCount(previewRows.length);
  }

  async function handleForecast() {
    if (!file) return;
    setLoading(true);
    setApiError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("monthsAhead", "6");

      const res = await fetch("/api/predict", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        setApiError(data.error || "Gagal memproses dataset.");
        setLoading(false);
        return;
      }

      setResult(data as PredictResponse);
    } catch (err) {
      setApiError("Tidak dapat terhubung ke server. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  const lastActualPrice = result && result.actual.length > 0 ? result.actual[result.actual.length - 1].price : null;

  return (
    <main className="page">
      <header className="hero">
        <div className="hero__eyebrow">FORECASTING · JAKARTA</div>
        <h1 className="hero__title">
          Lihat arah harga rumah <span className="hero__title-accent">enam bulan</span> ke depan.
        </h1>
        <p className="hero__sub">
          Unggah riwayat harga, dan model regresi linear berbasis indeks waktu akan memproyeksikan tren
          berikutnya — diproses langsung di server, tanpa dependensi berat.
        </p>
      </header>

      <section className="grid">
        <div className="grid__left">
          <UploadCard
            onFileSelected={handleFileSelected}
            fileName={fileName}
            rowCount={previewRowCount}
            error={uploadError}
          />

          <button
            className="forecast-btn"
            onClick={handleForecast}
            disabled={!file || !!uploadError || loading}
          >
            {loading ? "Memproses…" : "Jalankan forecast"}
          </button>

          {apiError && <div className="api-error">{apiError}</div>}

          {result && result.warnings.length > 0 && (
            <div className="warnings">
              <div className="warnings__title">Catatan preprocessing</div>
              <ul>
                {result.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {result && (
            <div className="model-info">
              <div className="model-info__row">
                <span>Kecocokan model (R²)</span>
                <strong>{result.model.r2.toFixed(3)}</strong>
              </div>
              <div className="model-info__row">
                <span>Tren per bulan</span>
                <strong className={result.model.slope >= 0 ? "is-up" : "is-down"}>
                  {result.model.slope >= 0 ? "+" : ""}
                  Rp {Math.round(result.model.slope).toLocaleString("id-ID")}
                </strong>
              </div>
            </div>
          )}
        </div>

        <div className="grid__right">
          {!result && !loading && (
            <div className="empty-state">
              <span className="empty-state__mark" aria-hidden="true">
                ⌁
              </span>
              <p>Grafik dan hasil prediksi akan muncul di sini setelah dataset diproses.</p>
            </div>
          )}

          {loading && (
            <div className="empty-state">
              <p>Memproses dataset dan melatih model…</p>
            </div>
          )}

          {result && (
            <>
              <div className="panel">
                <div className="panel__eyebrow">002 — Visualisasi</div>
                <h2 className="panel__title">Harga aktual vs. prediksi</h2>
                <ForecastChart actual={result.actual} forecast={result.forecast} />
              </div>

              <div className="panel">
                <div className="panel__eyebrow">003 — Proyeksi</div>
                <h2 className="panel__title">Enam bulan ke depan</h2>
                <ForecastTable forecast={result.forecast} lastActualPrice={lastActualPrice} />
              </div>
            </>
          )}
        </div>
      </section>

      <footer className="footer">
        Model: regresi linear atas indeks waktu bulanan. Hasil bersifat indikatif, bukan saran investasi.
      </footer>

      <style jsx>{`
        .page {
          max-width: 1180px;
          margin: 0 auto;
          padding: 56px 24px 80px;
        }
        .hero {
          max-width: 720px;
          margin-bottom: 48px;
        }
        .hero__eyebrow {
          font-family: var(--font-mono);
          font-size: 12px;
          letter-spacing: 0.14em;
          color: var(--clay);
          margin-bottom: 14px;
        }
        .hero__title {
          font-family: var(--font-display);
          font-size: clamp(32px, 5vw, 52px);
          line-height: 1.08;
          font-weight: 600;
          margin: 0 0 16px 0;
          color: var(--ink);
        }
        .hero__title-accent {
          color: var(--clay);
          font-style: italic;
        }
        .hero__sub {
          font-size: 16px;
          line-height: 1.6;
          color: #5c5648;
          margin: 0;
        }
        .grid {
          display: grid;
          grid-template-columns: 360px 1fr;
          gap: 28px;
          align-items: start;
        }
        @media (max-width: 860px) {
          .grid {
            grid-template-columns: 1fr;
          }
        }
        .grid__left {
          display: flex;
          flex-direction: column;
          gap: 16px;
          position: sticky;
          top: 24px;
        }
        @media (max-width: 860px) {
          .grid__left {
            position: static;
          }
        }
        .grid__right {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        .forecast-btn {
          background: var(--clay);
          color: var(--paper);
          border: none;
          padding: 16px 20px;
          font-size: 15px;
          font-weight: 600;
          font-family: var(--font-body);
          cursor: pointer;
          transition: background-color 0.15s ease;
        }
        .forecast-btn:hover:not(:disabled) {
          background: var(--clay-deep);
        }
        .forecast-btn:disabled {
          background: var(--line-strong);
          color: #8a8470;
          cursor: not-allowed;
        }
        .api-error {
          padding: 12px 14px;
          background: #f8e9e5;
          border-left: 3px solid var(--danger);
          color: var(--danger);
          font-size: 13.5px;
          line-height: 1.5;
        }
        .warnings {
          background: #faf3e3;
          border-left: 3px solid var(--gold);
          padding: 14px 16px;
          font-size: 13px;
        }
        .warnings__title {
          font-family: var(--font-mono);
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: #8a6d1f;
          margin-bottom: 8px;
        }
        .warnings ul {
          margin: 0;
          padding-left: 18px;
          color: #5c5648;
          line-height: 1.6;
        }
        .model-info {
          border: 1px solid var(--line-strong);
          background: var(--paper);
          padding: 16px 18px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .model-info__row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 13.5px;
          color: #5c5648;
        }
        .model-info__row strong {
          font-family: var(--font-mono);
          color: var(--ink);
          font-size: 14px;
        }
        .is-up {
          color: var(--teal) !important;
        }
        .is-down {
          color: var(--danger) !important;
        }
        .empty-state {
          border: 1.5px dashed var(--line-strong);
          padding: 64px 24px;
          text-align: center;
          color: #8a8470;
          font-size: 14px;
        }
        .empty-state__mark {
          display: block;
          font-size: 28px;
          color: var(--clay);
          margin-bottom: 12px;
        }
        .panel {
          background: var(--paper);
          border: 1px solid var(--line-strong);
          padding: 28px;
        }
        .panel__eyebrow {
          font-family: var(--font-mono);
          font-size: 11px;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: var(--teal);
          margin-bottom: 10px;
        }
        .panel__title {
          font-family: var(--font-display);
          font-size: 22px;
          font-weight: 600;
          margin: 0 0 20px 0;
          color: var(--ink);
        }
        .footer {
          margin-top: 56px;
          padding-top: 20px;
          border-top: 1px solid var(--line);
          font-size: 12.5px;
          color: #8a8470;
          text-align: center;
        }
      `}</style>
    </main>
  );
}
