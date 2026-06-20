// lib/forecast.ts
// Model forecasting ringan: Linear Regression dengan fitur time index (x = 0, 1, 2, ...).
// Murni TypeScript/JS tanpa dependency native -> aman & cepat untuk Vercel Serverless/Edge.

import { MonthlyPoint } from "./preprocessing";

export interface RegressionModel {
  slope: number;
  intercept: number;
  /** R-squared sebagai indikasi kecocokan model (0-1) */
  r2: number;
}

export interface ForecastPoint {
  date: string; // format YYYY-MM-DD
  predicted_price: number;
}

export interface ActualPoint {
  date: string;
  price: number;
}

/**
 * Fit simple linear regression: price = slope * x + intercept
 * dengan x = index waktu (0, 1, 2, ... per bulan).
 */
export function fitLinearRegression(monthly: MonthlyPoint[]): RegressionModel {
  const n = monthly.length;
  if (n === 0) {
    return { slope: 0, intercept: 0, r2: 0 };
  }
  if (n === 1) {
    return { slope: 0, intercept: monthly[0].price, r2: 0 };
  }

  const xs = monthly.map((_, i) => i);
  const ys = monthly.map((p) => p.price);

  const xMean = xs.reduce((a, b) => a + b, 0) / n;
  const yMean = ys.reduce((a, b) => a + b, 0) / n;

  let numerator = 0;
  let denominator = 0;
  for (let i = 0; i < n; i++) {
    numerator += (xs[i] - xMean) * (ys[i] - yMean);
    denominator += (xs[i] - xMean) ** 2;
  }

  const slope = denominator === 0 ? 0 : numerator / denominator;
  const intercept = yMean - slope * xMean;

  // R-squared
  let ssRes = 0;
  let ssTot = 0;
  for (let i = 0; i < n; i++) {
    const yPred = slope * xs[i] + intercept;
    ssRes += (ys[i] - yPred) ** 2;
    ssTot += (ys[i] - yMean) ** 2;
  }
  const r2 = ssTot === 0 ? 1 : 1 - ssRes / ssTot;

  return { slope, intercept, r2 };
}

/**
 * Tambah n bulan ke sebuah Date, mengembalikan tanggal awal bulan (day=1).
 */
function addMonths(date: Date, months: number): Date {
  const d = new Date(date.getFullYear(), date.getMonth() + months, 1);
  return d;
}

function formatDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}-01`;
}

/**
 * Generate forecast n bulan ke depan dari data bulanan historis.
 * Mengembalikan juga data aktual yang sudah diformat, dan model info.
 */
export function generateForecast(
  monthly: MonthlyPoint[],
  monthsAhead: number = 6
): {
  actual: ActualPoint[];
  forecast: ForecastPoint[];
  model: RegressionModel;
} {
  const model = fitLinearRegression(monthly);

  const actual: ActualPoint[] = monthly.map((p) => ({
    date: p.label,
    price: Math.round(p.price),
  }));

  const forecast: ForecastPoint[] = [];
  const lastDate = monthly.length > 0 ? monthly[monthly.length - 1].date : new Date();
  const n = monthly.length;

  for (let step = 1; step <= monthsAhead; step++) {
    const x = n - 1 + step; // lanjutkan index waktu
    const predicted = model.slope * x + model.intercept;
    const futureDate = addMonths(lastDate, step);
    forecast.push({
      date: formatDateISO(futureDate),
      predicted_price: Math.max(0, Math.round(predicted)),
    });
  }

  return { actual, forecast, model };
}
