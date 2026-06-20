"use client";

interface ForecastTableProps {
  forecast: { date: string; predicted_price: number }[];
  lastActualPrice: number | null;
}

export default function ForecastTable({ forecast, lastActualPrice }: ForecastTableProps) {
  return (
    <div className="forecast-table">
      <table>
        <thead>
          <tr>
            <th>Bulan</th>
            <th>Prediksi harga</th>
            <th>Δ vs sekarang</th>
          </tr>
        </thead>
        <tbody>
          {forecast.map((row, i) => {
            const delta = lastActualPrice ? ((row.predicted_price - lastActualPrice) / lastActualPrice) * 100 : null;
            return (
              <tr key={row.date}>
                <td className="forecast-table__month">
                  <span className="forecast-table__index">{String(i + 1).padStart(2, "0")}</span>
                  {new Date(row.date).toLocaleDateString("id-ID", { month: "long", year: "numeric" })}
                </td>
                <td className="forecast-table__price">Rp {row.predicted_price.toLocaleString("id-ID")}</td>
                <td className={`forecast-table__delta ${delta !== null && delta >= 0 ? "is-up" : "is-down"}`}>
                  {delta !== null ? `${delta >= 0 ? "▲" : "▼"} ${Math.abs(delta).toFixed(1)}%` : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <style jsx>{`
        .forecast-table {
          width: 100%;
          overflow-x: auto;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          font-size: 14px;
        }
        thead th {
          text-align: left;
          font-family: var(--font-mono);
          font-size: 11px;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #6b6557;
          font-weight: 500;
          padding: 0 12px 10px 0;
          border-bottom: 1px solid var(--line-strong);
        }
        tbody td {
          padding: 12px 12px 12px 0;
          border-bottom: 1px solid var(--line);
        }
        tbody tr:last-child td {
          border-bottom: none;
        }
        .forecast-table__month {
          color: var(--ink);
          font-weight: 500;
        }
        .forecast-table__index {
          font-family: var(--font-mono);
          color: var(--clay);
          font-size: 12px;
          margin-right: 10px;
        }
        .forecast-table__price {
          font-family: var(--font-mono);
          font-weight: 600;
          color: var(--ink);
        }
        .forecast-table__delta {
          font-family: var(--font-mono);
          font-size: 13px;
          white-space: nowrap;
        }
        .is-up {
          color: var(--teal);
        }
        .is-down {
          color: var(--danger);
        }
      `}</style>
    </div>
  );
}
