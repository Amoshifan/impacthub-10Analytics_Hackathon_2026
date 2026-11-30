import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { supabase } from "@/lib/supabase";
import { ACTIVE_SDG_CONFIG, resolveCoordinates } from "@/config/sdg";

function fallbackParseSMS(rawText: string) {
  const cleaned = rawText.trim();
  const tokens = cleaned.split(/\s+/);

  let state = "Kano";
  let lga = "Nassarawa";
  let issueText = cleaned;

  if (tokens.length >= 4 && tokens[0].toUpperCase() === "REPORT") {
    state = tokens[1].charAt(0).toUpperCase() + tokens[1].slice(1).toLowerCase();
    if (state.toLowerCase() === "fct") state = "FCT";
    lga = tokens[2].charAt(0).toUpperCase() + tokens[2].slice(1).toLowerCase();
    if (lga.toLowerCase() === "amac") lga = "AMAC";
    issueText = tokens.slice(3).join(" ");
  }

  const lower = issueText.toLowerCase();
  let detected_language = "English";
  let title = `Community Water/Sanitation Report in ${lga}`;
  let description = issueText;
  let category = ACTIVE_SDG_CONFIG.categories[0];

  if (lower.includes("fanfo") || lower.includes("ruwa") || lower.includes("lalace") || lower.includes("kasuwa")) {
    detected_language = "Hausa";
    title = `Broken Community Borehole / Handpump (${lga})`;
    description = `Translated from Hausa SMS: "${issueText}" — Community handpump/borehole reported non-functional.`;
    category = "Broken Borehole / Handpump";
  } else if (lower.includes("omi") || lower.includes("kangi") || lower.includes("bàjẹ́") || lower.includes("baje")) {
    detected_language = "Yorùbá";
    title = `Damaged Water Point / Tank (${lga})`;
    description = `Translated from Yorùbá SMS: "${issueText}" — Community water infrastructure damaged.`;
    category = "Broken Borehole / Handpump";
  } else if (lower.includes("mmiri") || lower.includes("emebi")) {
    detected_language = "Igbo";
    title = `Broken Water Source (${lga})`;
    description = `Translated from Igbo SMS: "${issueText}" — Community water issue reported.`;
    category = "Broken Borehole / Handpump";
  } else if (lower.includes("don ") || lower.includes("dey ") || lower.includes("abeg") || lower.includes("salty")) {
    detected_language = "Pidgin";
    title = `Water / Drainage Issue Reported (${lga})`;
    description = `Translated from Nigerian Pidgin SMS: "${issueText}"`;
    category = lower.includes("gutter") || lower.includes("drain")
      ? "Blocked Drainage / Flooding"
      : "Contaminated / Unsafe Water";
  }

  return { detected_language, state, lga, title, description, category };
}

export async function POST(req: NextRequest) {
  try {
    let sender = "SMS-User";
    let rawText = "";

    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const body = await req.json();
      sender = body.from || body.From || "FeaturePhone-User";
      rawText = body.text || body.Body || "";
    } else {
      const formData = await req.formData();
      sender = String(formData.get("from") || formData.get("From") || "SMS-User");
      rawText = String(formData.get("text") || formData.get("Body") || "");
    }

    if (!rawText.trim()) {
      return NextResponse.json({ error: "Empty SMS body" }, { status: 400 });
    }

    let parsed = fallbackParseSMS(rawText);

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey !== "your_gemini_api_key") {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const aiResult = await ai.models.generateContent({
          model: "gemini-3.8-flash",
          contents: `Parse this incoming Nigerian community SMS report into structured English JSON.
Raw SMS: "${rawText}"
Categories: ${ACTIVE_SDG_CONFIG.categories.join(", ")}
Extract:
- detected_language (e.g., Hausa, Yoruba, Igbo, Pidgin, English)
- state (Nigerian State, default "Kano" if unclear)
- lga (Local Government Area, default "Nassarawa" if unclear)
- title (short clear English title)
- description (clear English translation of the issue)
- category (closest match from categories)`,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                detected_language: { type: Type.STRING },
                state: { type: Type.STRING },
                lga: { type: Type.STRING },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                category: { type: Type.STRING },
              },
              required: ["detected_language", "state", "lga", "title", "description", "category"],
            },
          },
        });

        if (aiResult.text) {
          parsed = JSON.parse(aiResult.text);
        }
      } catch (aiErr) {
        console.warn("Gemini SMS fallback triggered:", aiErr);
      }
    }

    const coords = resolveCoordinates(parsed.state, parsed.lga);

    const maskedSender =
      sender.length > 6
        ? `${sender.slice(0, 6)}***${sender.slice(-4)}`
        : "SMS Citizen";

    const { data, error } = await supabase
      .from("reports")
      .insert({
        sdg_code: ACTIVE_SDG_CONFIG.code,
        title: parsed.title,
        description: parsed.description,
        original_transcript: rawText,
        detected_language: parsed.detected_language,
        submission_channel: "sms_feature_phone",
        category: parsed.category,
        state: parsed.state,
        lga: parsed.lga,
        latitude: coords.lat,
        longitude: coords.lng,
        status: "pending",
        verification_count: 1,
        reporter_alias: `SMS (${maskedSender})`,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        { error: `Database error: ${error.message}` },
        { status: 500 }
      );
    }

    const replyMessage = `ImpactHub: Mun gode / Thank you! Your report in ${parsed.lga}, ${parsed.state} is live for neighbor verification. Ref: ${data.id.slice(0, 6).toUpperCase()}`;

    if (contentType.includes("application/json")) {
      return NextResponse.json({ success: true, message: replyMessage, report: data });
    }

    return new NextResponse(replyMessage, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to process SMS report";
    console.error("SMS Webhook Error:", err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
