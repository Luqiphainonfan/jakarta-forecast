// app/api/predict/route.ts
import { NextRequest, NextResponse } from "next/server";
import Papa from "papaparse";
import { preprocessPipeline, validateColumns } from "@/lib/preprocessing";
import { generateForecast } from "@/lib/forecast";

export const runtime = "nodejs";

/**
 * POST /api/predict
 * Body: multipart/form-data dengan field "file" berisi CSV (kolom: date, price)
 * Optional field "monthsAhead" (default 6)
 *
 * Response:
 * {
 *   "forecast": [{ "date": "YYYY-MM-DD", "predicted_price": number }, ...],
 *   "actual": [{ "date": "YYYY-MM-DD", "price": number }, ...],
 *   "model": { "slope": number, "intercept": number, "r2": number },
 *   "warnings": string[]
 * }
 */
export async function POST(req: NextRequest) {
  try {
    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return NextResponse.json(
        {
          error:
            "Request tidak valid. Kirim file sebagai multipart/form-data dengan field 'file' berisi CSV.",
        },
        { status: 400 }
      );
    }

    const file = formData.get("file");
    const monthsAheadRaw = formData.get("monthsAhead");
    const monthsAhead = monthsAheadRaw ? parseInt(String(monthsAheadRaw), 10) : 6;

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "File CSV tidak ditemukan. Sertakan field 'file' pada form-data." },
        { status: 400 }
      );
    }

    const text = await file.text();

    const parseResult = Papa.parse<Record<string, unknown>>(text, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: true,
    });

    if (parseResult.errors && parseResult.errors.length > 0) {
      // PapaParse kadang melaporkan error minor (mis. baris kosong terakhir), filter yang fatal saja
      const fatal = parseResult.errors.filter((e) => e.type !== "FieldMismatch");
      if (fatal.length > 0 && (!parseResult.data || parseResult.data.length === 0)) {
        return NextResponse.json(
          { error: "Gagal membaca CSV. Pastikan format file benar.", details: fatal },
          { status: 400 }
        );
      }
    }

    const rows = parseResult.data.filter((r) => r && Object.keys(r).length > 0);

    const validation = validateColumns(rows);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const { monthly, warnings } = preprocessPipeline(rows);

    if (monthly.length === 0) {
      return NextResponse.json(
        { error: "Tidak ada data valid setelah preprocessing. Periksa kembali isi kolom date dan price." },
        { status: 400 }
      );
    }

    const safeMonthsAhead = Number.isFinite(monthsAhead) && monthsAhead > 0 ? Math.min(monthsAhead, 36) : 6;

    const { actual, forecast, model } = generateForecast(monthly, safeMonthsAhead);

    return NextResponse.json({
      forecast,
      actual,
      model,
      warnings,
    });
  } catch (err) {
    console.error("Error in /api/predict:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan internal saat memproses dataset.", details: String(err) },
      { status: 500 }
    );
  }
}
