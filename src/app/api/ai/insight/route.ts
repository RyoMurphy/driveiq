import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { z } from "zod";

const insightRequestSchema = z.object({
  vehicleName: z.string(),
  powertrain: z.enum(["ICE", "HYBRID", "EV"]),
  avgEfficiency: z.number().nullable(),
  recentEfficiency: z.number().nullable(),
  efficiencyUnit: z.string(),
  efficiencyDropPercent: z.number().nullable(),
  costPerKm: z.number().nullable(),
  monthlyAvgCost: z.number(),
  upcomingMaintenance: z.array(
    z.object({
      name: z.string(),
      status: z.string(),
      remainingKm: z.number(),
      remainingDays: z.number(),
    })
  ),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = insightRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Payload tidak valid", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const apiKey = process.env.GEMINI_API_KEY;

    // Fallback deterministik bila GEMINI_API_KEY belum diisi
    if (!apiKey) {
      const tips: string[] = [];
      if (data.efficiencyDropPercent && data.efficiencyDropPercent >= 12) {
        tips.push(
          `Efisiensi ${data.vehicleName} turun ${data.efficiencyDropPercent}% dari rata-rata historis (${data.avgEfficiency} → ${data.recentEfficiency} ${data.efficiencyUnit}). Cek tekanan ban, filter udara, dan hindari akselerasi agresif.`
        );
      } else if (data.avgEfficiency) {
        tips.push(
          `Efisiensi rata-rata ${data.vehicleName} stabil di ${data.avgEfficiency} ${data.efficiencyUnit}. Pertahankan jadwal servis dan tekanan angin ban ideal.`
        );
      }

      const urgent = data.upcomingMaintenance.filter(
        (m) => m.status === "overdue" || m.status === "soon"
      );
      if (urgent.length > 0) {
        tips.push(
          `Prioritas servis: ${urgent.map((u) => `${u.name} (${u.remainingKm <= 0 ? "lewat" : `sisa ${u.remainingKm} km`})`).join(", ")}.`
        );
      }

      if (data.costPerKm) {
        tips.push(
          `Biaya operasional rata-rata saat ini sekitar Rp ${data.costPerKm.toLocaleString("id-ID")}/km (≈ Rp ${data.monthlyAvgCost.toLocaleString("id-ID")}/bulan).`
        );
      }

      return NextResponse.json({
        source: "rule-engine",
        insight: tips.join(" "),
        note: "Mode lokal aktif. Isi GEMINI_API_KEY di .env.local untuk analisis penuh dari Gemini AI.",
      });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    const prompt = `Kamu adalah asisten mekanik & analis biaya otomotif berbahasa Indonesia di aplikasi DriveIQ.
Analisis data kendaraan berikut dalam 3-4 kalimat ringkas, tajam, dan actionable (tanpa markdown berlebihan):
${JSON.stringify(data, null, 2)}

Fokus pada:
1. Evaluasi efisiensi energi (${data.efficiencyUnit}).
2. Rekomendasi teknis jika ada penurunan efisiensi.
3. Prioritas servis terdekat berdasarkan km/hari.
4. Saran optimasi biaya kepemilikan.`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();

    return NextResponse.json({
      source: "gemini",
      insight: text,
    });
  } catch (err) {
    console.error("AI Insight Error:", err);
    return NextResponse.json(
      { error: "Gagal menghasilkan analisis AI. Coba lagi nanti." },
      { status: 500 }
    );
  }
}
