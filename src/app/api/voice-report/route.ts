import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { ACTIVE_SDG_CONFIG } from "@/config/sdg";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const audioFile = formData.get("audio") as File | null;
    const state = String(formData.get("state") || "Kano");
    const lga = String(formData.get("lga") || "Nassarawa");

    if (!audioFile) {
      return NextResponse.json(
        { error: "No audio file provided" },
        { status: 400 }
      );
    }

    // 1. Live Multilingual Transcription & Translation via @google/genai
    if (process.env.GEMINI_API_KEY) {
      const arrayBuffer = await audioFile.arrayBuffer();
      const base64Audio = Buffer.from(arrayBuffer).toString("base64");

      const aiResult = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          {
            inlineData: {
              mimeType: audioFile.type || "audio/webm",
              data: base64Audio,
            },
          },
          `Listen to this community water/sanitation voice report from ${lga}, ${state}, Nigeria.
The speaker may speak in Hausa, Yoruba, Igbo, Nigerian Pidgin, or English.
Categories: ${ACTIVE_SDG_CONFIG.categories.join(", ")}
Extract:
- detected_language (e.g., Hausa, Yoruba, Igbo, Nigerian Pidgin, English)
- transcript (exact transcription in the original spoken language)
- title (short clear English title, max 8 words)
- translated_summary (clear English description of the issue and community impact)
- category (closest match from the provided categories)`,
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detected_language: { type: Type.STRING },
              transcript: { type: Type.STRING },
              title: { type: Type.STRING },
              translated_summary: { type: Type.STRING },
              category: { type: Type.STRING },
            },
            required: [
              "detected_language",
              "transcript",
              "title",
              "translated_summary",
              "category",
            ],
          },
        },
      });

      const parsed = JSON.parse(aiResult.text || "{}");
      return NextResponse.json(parsed);
    }

    // 2. Demo Fallback (If GEMINI_API_KEY isn't configured yet)
    return NextResponse.json({
      detected_language: "Hausa (Demo Fallback)",
      transcript: `Fanfon tuka-tuka na unguwar ${lga} ya daina aiki tun makonni biyu da suka wuce.`,
      title: `Broken Community Borehole in ${lga}`,
      translated_summary: `Community members in ${lga}, ${state} report that the main hand-pump borehole has been non-functional for two weeks, forcing residents to walk far for clean water.`,
      category: ACTIVE_SDG_CONFIG.categories[0],
    });
  } catch (err) {
    console.error("Voice Report Error:", err);
    return NextResponse.json(
      { error: "Failed to process voice recording" },
      { status: 500 }
    );
  }
}
