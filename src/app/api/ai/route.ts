import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { ACTIVE_SDG_CONFIG, ACTIVE_SDG_STATS as sdgStats, NIGERIA_LOCATIONS } from "@/config/sdg";


const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { mode } = body;

    // MODE 1: MULTILINGUAL VOICE-TO-REPORT (Hausa, Yoruba, Igbo, Pidgin, English)
    if (mode === "voice_report") {
      const { audioBase64, mimeType = "audio/webm" } = body;
      if (!audioBase64) {
        return NextResponse.json({ error: "No audio provided" }, { status: 400 });
      }

      const validStates = NIGERIA_LOCATIONS.map((s) => `${s.name} (${s.lgas.map((l) => l.name).join(", ")})`).join("; ");

      const response = await ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents: [
          {
            inlineData: {
              data: audioBase64,
              mimeType,
            },
          },
          {
            text: `You are an inclusive community intake AI for Nigeria (${ACTIVE_SDG_CONFIG.fullTitle}).
Listen to this community member's voice report. They may speak in Hausa, Yoruba, Igbo, Nigerian Pidgin, or English.
1. Transcribe exactly what they said in their original language (original_transcript).
2. Identify the language spoken (detected_language).
3. Translate and summarize the issue clearly into English so an NGO engineer can act on it (title and description).
4. Map it to the closest category from: ${ACTIVE_SDG_CONFIG.categories.join(", ")}.
5. Extract the Nigerian State and LGA if mentioned (known locations: ${validStates}). If not mentioned, return empty strings for state/lga.`,
          },
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              original_transcript: { type: Type.STRING },
              detected_language: { type: Type.STRING },
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              category: { type: Type.STRING },
              state: { type: Type.STRING },
              lga: { type: Type.STRING },
            },
            required: ["original_transcript", "detected_language", "title", "description", "category"],
          },
        },
      });

      const parsed = JSON.parse(response.text || "{}");
      return NextResponse.json({ success: true, data: parsed });
    }

    // MODE 2: MULTILINGUAL GROUNDED SDG ASSISTANT
    const { message, language = "English" } = body;
    if (!message) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const systemPrompt = `You are ImpactHub Assistant, a local Nigerian SDG advisor focused on ${ACTIVE_SDG_CONFIG.fullTitle}.
Respond warmly and practically in ${language} (supports English, Nigerian Pidgin, Hausa, Yoruba, and Igbo).
Ground your statistics strictly in this verified dataset: ${JSON.stringify(sdgStats)}.
Keep answers concise, actionable for community members or NGOs, and encourage peer verification.`;

    const chatResponse = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: message,
      config: {
        systemInstruction: systemPrompt,
      },
    });

    return NextResponse.json({ reply: chatResponse.text });
  } catch (error) {
    console.error("AI Route Error:", error);
    return NextResponse.json({ error: "Failed to process AI request" }, { status: 500 });
  }
}
