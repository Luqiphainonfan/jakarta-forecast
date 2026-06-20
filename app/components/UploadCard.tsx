"use client";

import { useRef, useState } from "react";
import Papa from "papaparse";

interface UploadCardProps {
  onFileSelected: (file: File, previewRows: Record<string, unknown>[]) => void;
  fileName: string | null;
  rowCount: number | null;
  error: string | null;
}

export default function UploadCard({ onFileSelected, fileName, rowCount, error }: UploadCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  function handleFile(file: File) {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      preview: 5,
      complete: (results) => {
        onFileSelected(file, results.data as Record<string, unknown>[]);
      },
      error: () => {
        onFileSelected(file, []);
      },
    });
  }

  function onDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }

  return (
    <div className="upload-card">
      <div className="upload-card__eyebrow">001 — Sumber Data</div>
      <h2 className="upload-card__title">Unggah riwayat harga</h2>
      <p className="upload-card__hint">
        File CSV dengan kolom <code>date</code> dan <code>price</code>. Satu baris untuk setiap transaksi atau titik harga.
      </p>

      <div
        className={`dropzone ${dragOver ? "dropzone--active" : ""} ${fileName ? "dropzone--filled" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
          }}
        />
        {fileName ? (
          <div className="dropzone__file">
            <span className="dropzone__filename">{fileName}</span>
            <span className="dropzone__meta">{rowCount !== null ? `${rowCount} baris terbaca` : ""}</span>
            <span className="dropzone__swap">Ganti file</span>
          </div>
        ) : (
          <div className="dropzone__empty">
            <span className="dropzone__icon" aria-hidden="true">
              ⌁
            </span>
            <span>Seret file CSV ke sini, atau klik untuk memilih</span>
          </div>
        )}
      </div>

      {error && <div className="upload-card__error">{error}</div>}

      <style jsx>{`
        .upload-card {
          background: var(--paper);
          border: 1px solid var(--line-strong);
          padding: 28px;
          position: relative;
        }
        .upload-card__eyebrow {
          font-family: var(--font-mono);
          font-size: 11px;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: var(--clay);
          margin-bottom: 10px;
        }
        .upload-card__title {
          font-family: var(--font-display);
          font-size: 26px;
          font-weight: 600;
          margin: 0 0 8px 0;
          color: var(--ink);
        }
        .upload-card__hint {
          font-size: 14px;
          color: #5c5648;
          line-height: 1.5;
          margin: 0 0 20px 0;
        }
        .upload-card__hint code {
          font-family: var(--font-mono);
          background: var(--paper-dim);
          padding: 1px 5px;
          border: 1px solid var(--line);
          font-size: 12.5px;
        }
        .dropzone {
          border: 1.5px dashed var(--line-strong);
          padding: 32px 20px;
          text-align: center;
          cursor: pointer;
          transition: border-color 0.15s ease, background-color 0.15s ease;
          background: var(--paper-dim);
        }
        .dropzone--active {
          border-color: var(--clay);
          background: #f1e4da;
        }
        .dropzone--filled {
          border-style: solid;
          border-color: var(--teal);
          background: #eaf0ee;
        }
        .dropzone__empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
          color: #6b6557;
          font-size: 14px;
        }
        .dropzone__icon {
          font-size: 24px;
          color: var(--clay);
        }
        .dropzone__file {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .dropzone__filename {
          font-family: var(--font-mono);
          font-size: 14px;
          font-weight: 600;
          color: var(--ink);
        }
        .dropzone__meta {
          font-size: 12.5px;
          color: var(--teal);
        }
        .dropzone__swap {
          font-size: 12px;
          color: var(--clay);
          margin-top: 6px;
          text-decoration: underline;
          text-underline-offset: 3px;
        }
        .upload-card__error {
          margin-top: 14px;
          padding: 12px 14px;
          background: #f8e9e5;
          border-left: 3px solid var(--danger);
          color: var(--danger);
          font-size: 13.5px;
          line-height: 1.5;
        }
      `}</style>
    </div>
  );
}
