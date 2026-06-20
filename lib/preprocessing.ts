// lib/preprocessing.ts
// Preprocessing utilities untuk data time series harga rumah Jakarta

export interface RawRow {
  date: string;
  price: number | string;
}

export interface CleanPoint {
  date: Date;
  price: number;
}

export interface MonthlyPoint {
  date: Date;
  /** label "YYYY-MM-01" */
  label: string;
  price: number;
  /** true jika nilai ini hasil interpolasi (missing value yang diisi) */
  imputed: boolean;
}

/**
 * Validasi bahwa data hasil parse CSV memiliki kolom date & price.
 */
export function validateColumns(rows: Record<string, unknown>[]): {
  valid: boolean;
  error?: string;
} {
  if (!rows || rows.length === 0) {
    return { valid: false, error: "Dataset kosong atau tidak terbaca." };
  }
  const cols = Object.keys(rows[0]).map((c) => c.trim().toLowerCase());
  if (!cols.includes("date")) {
    return {
      valid: false,
      error: "Kolom 'date' tidak ditemukan di CSV. Pastikan header memiliki kolom 'date' dan 'price'.",
    };
  }
  if (!cols.includes("price")) {
    return {
      valid: false,
      error: "Kolom 'price' tidak ditemukan di CSV. Pastikan header memiliki kolom 'date' dan 'price'.",
    };
  }
  return { valid: true };
}

/**
 * Konversi raw rows (hasil PapaParse) menjadi array {date: Date, price: number}.
 * Baris dengan date tidak valid akan dibuang. Baris dengan price tidak valid
 * akan ditandai sebagai NaN agar bisa di-handle pada tahap missing-value.
 */
export function parseRows(rows: Record<string, unknown>[]): CleanPoint[] {
  const cols = Object.keys(rows[0]);
  const dateKey = cols.find((c) => c.trim().toLowerCase() === "date")!;
  const priceKey = cols.find((c) => c.trim().toLowerCase() === "price")!;

  const result: CleanPoint[] = [];

  for (const row of rows) {
    const rawDate = row[dateKey];
    const rawPrice = row[priceKey];

    if (rawDate === undefined || rawDate === null || rawDate === "") continue;

    const date = new Date(String(rawDate));
    if (isNaN(date.getTime())) continue; // skip baris dengan tanggal tidak valid

    let price = NaN;
    if (typeof rawPrice === "number") {
      price = rawPrice;
    } else if (typeof rawPrice === "string") {
      const cleaned = rawPrice.replace(/[^0-9.\-]/g, "");
      price = cleaned === "" ? NaN : parseFloat(cleaned);
    }

    result.push({ date, price });
  }

  return result;
}

/**
 * Sort ascending berdasarkan tanggal.
 */
export function sortByDate(points: CleanPoint[]): CleanPoint[] {
  return [...points].sort((a, b) => a.date.getTime() - b.date.getTime());
}

/**
 * Handle missing value (NaN) dengan linear interpolation.
 * Jika NaN ada di awal/akhir, gunakan nilai valid terdekat (forward/backward fill).
 */
export function handleMissingValues(points: CleanPoint[]): CleanPoint[] {
  if (points.length === 0) return points;

  const result = points.map((p) => ({ ...p }));
  const n = result.length;

  // Forward/backward fill untuk leading/trailing NaN, lalu interpolasi untuk NaN di tengah
  // 1. cari index pertama & terakhir yang valid
  let firstValidIdx = -1;
  let lastValidIdx = -1;
  for (let i = 0; i < n; i++) {
    if (!isNaN(result[i].price)) {
      if (firstValidIdx === -1) firstValidIdx = i;
      lastValidIdx = i;
    }
  }

  if (firstValidIdx === -1) {
    // semua NaN, tidak bisa diapa-apakan
    return result;
  }

  // backward fill leading NaN
  for (let i = 0; i < firstValidIdx; i++) {
    result[i].price = result[firstValidIdx].price;
  }
  // forward fill trailing NaN
  for (let i = lastValidIdx + 1; i < n; i++) {
    result[i].price = result[lastValidIdx].price;
  }

  // interpolasi linear untuk NaN di tengah
  let i = firstValidIdx;
  while (i < lastValidIdx) {
    if (isNaN(result[i + 1].price)) {
      // cari titik valid berikutnya
      let j = i + 1;
      while (j <= lastValidIdx && isNaN(result[j].price)) j++;
      const startVal = result[i].price;
      const endVal = result[j].price;
      const gap = j - i;
      for (let k = 1; k < gap; k++) {
        result[i + k].price = startVal + ((endVal - startVal) * k) / gap;
      }
      i = j;
    } else {
      i++;
    }
  }

  return result;
}

/**
 * Resample data menjadi rata-rata bulanan (monthly).
 * Mengembalikan satu titik per bulan, diurutkan ascending.
 * Bulan yang tidak punya data sama sekali akan diinterpolasi secara linear
 * dari bulan-bulan tetangga (agar deret waktu tetap kontinu untuk modeling).
 */
export function resampleMonthly(points: CleanPoint[]): MonthlyPoint[] {
  if (points.length === 0) return [];

  const sorted = sortByDate(points);

  // Group by year-month
  const groups = new Map<string, number[]>();
  for (const p of sorted) {
    if (isNaN(p.price)) continue;
    const key = `${p.date.getFullYear()}-${String(p.date.getMonth() + 1).padStart(2, "0")}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(p.price);
  }

  if (groups.size === 0) return [];

  const keys = Array.from(groups.keys()).sort();
  const [firstY, firstM] = keys[0].split("-").map(Number);
  const [lastY, lastM] = keys[keys.length - 1].split("-").map(Number);

  // Bangun rentang bulan lengkap dari bulan pertama sampai terakhir
  const monthly: MonthlyPoint[] = [];
  let y = firstY;
  let m = firstM;
  while (y < lastY || (y === lastY && m <= lastM)) {
    const key = `${y}-${String(m).padStart(2, "0")}`;
    const date = new Date(y, m - 1, 1);
    const label = `${y}-${String(m).padStart(2, "0")}-01`;

    if (groups.has(key)) {
      const values = groups.get(key)!;
      const avg = values.reduce((s, v) => s + v, 0) / values.length;
      monthly.push({ date, label, price: avg, imputed: false });
    } else {
      // placeholder, akan diisi via interpolasi di bawah
      monthly.push({ date, label, price: NaN, imputed: true });
    }

    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }

  // Interpolasi linear untuk bulan kosong di tengah deret
  let i = 0;
  while (i < monthly.length) {
    if (isNaN(monthly[i].price)) {
      let j = i;
      while (j < monthly.length && isNaN(monthly[j].price)) j++;
      const prevVal = i > 0 ? monthly[i - 1].price : monthly[j]?.price ?? 0;
      const nextVal = j < monthly.length ? monthly[j].price : prevVal;
      const gap = j - (i - 1);
      for (let k = 0; k < j - i; k++) {
        const frac = (k + 1) / gap;
        monthly[i + k].price = prevVal + (nextVal - prevVal) * frac;
      }
      i = j;
    } else {
      i++;
    }
  }

  return monthly;
}

/**
 * Pipeline preprocessing lengkap: parse -> sort -> handle missing -> resample bulanan.
 */
export function preprocessPipeline(rawRows: Record<string, unknown>[]): {
  monthly: MonthlyPoint[];
  warnings: string[];
} {
  const warnings: string[] = [];

  const parsed = parseRows(rawRows);
  if (parsed.length === 0) {
    warnings.push("Tidak ada baris dengan tanggal valid yang ditemukan.");
    return { monthly: [], warnings };
  }

  const missingCount = parsed.filter((p) => isNaN(p.price)).length;
  if (missingCount > 0) {
    warnings.push(`${missingCount} baris memiliki price kosong/invalid, diisi otomatis (interpolasi).`);
  }

  const sorted = sortByDate(parsed);
  const filled = handleMissingValues(sorted);
  const monthly = resampleMonthly(filled);

  if (monthly.length < 3) {
    warnings.push("Data setelah resampling bulanan kurang dari 3 titik. Hasil forecast mungkin kurang akurat.");
  }

  return { monthly, warnings };
}
