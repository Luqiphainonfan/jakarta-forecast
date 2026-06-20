"use client";

import {
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";

interface ChartPoint {
  date: string;
  actual?: number;
  predicted?: number;
}

interface ForecastChartProps {
  actual: { date: string; price: number }[];
  forecast: { date: string; predicted_price: number }[];
}

function formatRupiahShort(value: number): string {
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1)} M`;
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(0)} jt`;
  return value.toLocaleString("id-ID");
}

function formatMonthLabel(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("id-ID", { month: "short", year: "2-digit" });
}

export default function ForecastChart({ actual, forecast }: ForecastChartProps) {
  const merged: ChartPoint[] = [];

  actual.forEach((p) => {
    merged.push({ date: p.date, actual: p.price });
  });

  // Sambungkan garis prediksi dari titik aktual terakhir agar visual kontinu
  if (actual.length > 0 && forecast.length > 0) {
    const lastActual = actual[actual.length - 1];
    const bridgeIdx = merged.findIndex((m) => m.date === lastActual.date);
    if (bridgeIdx !== -1) {
      merged[bridgeIdx].predicted = lastActual.price;
    }
  }

  forecast.forEach((p) => {
    merged.push({ date: p.date, predicted: p.predicted_price });
  });

  const lastActualDate = actual.length > 0 ? actual[actual.length - 1].date : undefined;

  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height={360}>
        <ComposedChart data={merged} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="actualGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1f5c54" stopOpacity={0.18} />
              <stop offset="100%" stopColor="#1f5c54" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#d8d0c0" strokeDasharray="0" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={formatMonthLabel}
            tick={{ fontSize: 11, fill: "#5c5648", fontFamily: "var(--font-mono)" }}
            axisLine={{ stroke: "#b8ad95" }}
            tickLine={false}
            minTickGap={24}
          />
          <YAxis
            tickFormatter={formatRupiahShort}
            tick={{ fontSize: 11, fill: "#5c5648", fontFamily: "var(--font-mono)" }}
            axisLine={false}
            tickLine={false}
            width={56}
          />
          <Tooltip
            formatter={(value: number, name: string) => [
              `Rp ${value.toLocaleString("id-ID")}`,
              name === "actual" ? "Harga aktual" : "Prediksi",
            ]}
            labelFormatter={(label) =>
              new Date(label).toLocaleDateString("id-ID", { month: "long", year: "numeric" })
            }
            contentStyle={{
              background: "#f7f4ee",
              border: "1px solid #b8ad95",
              borderRadius: 0,
              fontSize: 13,
              fontFamily: "var(--font-body)",
            }}
          />
          <Legend
            formatter={(value) => (value === "actual" ? "Harga aktual" : "Prediksi forecast")}
            wrapperStyle={{ fontSize: 12.5, fontFamily: "var(--font-body)" }}
          />
          {lastActualDate && (
            <ReferenceLine
              x={lastActualDate}
              stroke="#c89b3c"
              strokeDasharray="4 4"
              label={{ value: "Awal forecast", position: "insideTopRight", fontSize: 10, fill: "#c89b3c" }}
            />
          )}
          <Line
            type="monotone"
            dataKey="actual"
            stroke="#1f5c54"
            strokeWidth={2.25}
            dot={{ r: 2.5, fill: "#1f5c54" }}
            connectNulls
            isAnimationActive={true}
          />
          <Line
            type="monotone"
            dataKey="predicted"
            stroke="#b5562f"
            strokeWidth={2.25}
            strokeDasharray="6 4"
            dot={{ r: 3, fill: "#b5562f" }}
            connectNulls
            isAnimationActive={true}
          />
        </ComposedChart>
      </ResponsiveContainer>
      <style jsx>{`
        .chart-wrap {
          width: 100%;
        }
      `}</style>
    </div>
  );
}
