import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { z } from "zod";

const parseRequestSchema = z.object({
  text: z.string().min(3).max(300),
  powertrain: z.enum(["ICE", "HYBRID", "EV"]).default("ICE"),
  currentOdometerKm: z.number().nonnegative().default(0),
});

interface ParsedLog {
  volume: number | null;
  totalCost: number | null;
  odometerKm: number | null;
  isFullTank: boolean;
  energyLabel: string;
}

/**
 * Fallback parser lokal berbasis regex supaya fitur Quick Log tetap bisa dicoba
 * bahkan sebelum user mengisi GEMINI_API_KEY.
 */
function fallbackParse(text: string, powertrain: "ICE" | "HYBRID" | "EV"): ParsedLog {
  const lower = text.toLowerCase();

  // Ambil harga (contoh: 200rb, 200.000, 150k, 450000)
  let totalCost: number | null = null;
  const rbMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*(rb|ribu|k)\b/);
  const rpMatch = lower.match(/(?:rp\.?\s*)?(\d{2,3}(?:[.,]\d{3})+|\d{5,7})\b/);
  if (rbMatch) {
    totalCost = Math.round(parseFloat(rbMatch[1].replace(",", ".")) * 1000);
  } else if (rpMatch) {
    totalCost = Number(rpMatch[1].replace(/[.,]/g, ""));
  }

  // Ambil odometer (contoh: odo 45200, km 45.200)
  let odometerKm: number | null = null;
  const odoMatch = lower.match(/(?:odo|odometer|km)\s*[:=]?\s*(\d{3,6}(?:[.,]\d{3})?)/);
  if (odoMatch) {
    odometerKm = Number(odoMatch[1].replace(/[.,]/g, ""));
  }

  // Ambil volume (liter / kwh)
  let volume: number | null = null;
  const volMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*(l|liter|ltr|kwh)\b/);
  if (volMatch) {
    volume = parseFloat(volMatch[1].replace(",", "."));
  }

  const isFullTank = /full|penuh|100%/.test(lower);

  let energyLabel = powertrain === "EV" ? "Home Charging PLN" : "Pertamax";
  if (lower.includes("pertalite")) energyLabel = "Pertalite";
  else if (lower.includes("turbo")) energyLabel = "Pertamax Turbo";
  else if (lower.includes("shell")) energyLabel = "Shell Super";
  else if (lower.includes("spklu")) energyLabel = "SPKLU DC Fast";
  else if (lower.includes("solar") || lower.includes("dex")) energyLabel = "Dexlite";

  // Estimasi volume kalau hanya total harga yang diberikan
  if (!volume && totalCost) {
    const unitEstimate = powertrain === "EV" ? 1700 : energyLabel === "Pertalite" ? 10000 : 12950;
    volume = Number((totalCost / unitEstimate).toFixed(2));
  }

  return { volume, totalCost, odometerKm, isFullTank, energyLabel };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = parseRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Input tidak valid" }, { status: 400 });
    }

    const { text, powertrain, currentOdometerKm } = parsed.data;
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json({
        source: "local-parser",
        data: fallbackParse(text, powertrain),
      });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash",
      generationConfig: { responseMimeType: "application/json" },
    });

    const prompt = `Ekstrak data pengisian energi kendaraan dari kalimat user berikut menjadi JSON valid.
Powertrain: ${powertrain}
Odometer terakhir: ${currentOdometerKm} km
Kalimat user: "${text}"

Kembalikan HANYA JSON dengan struktur:
{
  "volume": number | null,
  "totalCost": number | null,
  "odometerKm": number | null,
  "isFullTank": boolean,
  "energyLabel": string
}`;

    const result = await model.generateContent(prompt);
    const raw = result.response.text();
    const json = JSON.parse(raw) as ParsedLog;

    return NextResponse.json({
      source: "gemini",
      data: json,
    });
  } catch (err) {
    console.error("AI Parse Log Error:", err);
    return NextResponse.json(
      { error: "Gagal memproses teks log." },
      { status: 500 }
    );
  }
}
