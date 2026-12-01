import { NextResponse } from "next/server";
import Groq from "groq-sdk";

export const dynamic = "force-dynamic";

const GAME_COVERS = [
  "https://unsplash.com",
  "https://unsplash.com",
  "https://unsplash.com",
  "https://unsplash.com",
  "https://unsplash.com",
  "https://unsplash.com",
];

export async function GET() {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json({ items: [], error: "GROQ_API_KEY не знайдено" });
  }

  try {
    const groq = new Groq({ apiKey });

    let selectedModel = "openai/gpt-oss-120b";
    try {
      const modelsList = await groq.models.list();
      const textModels = (modelsList.data || [])
        .map((m) => m.id)
        .filter(
          (id) =>
            !id.includes("whisper") &&
            !id.includes("guard") &&
            !id.includes("tts") &&
            !id.includes("safeguard")
        );

      const preferred =
        textModels.find((id) => id.includes("gpt-oss-120b")) ||
        textModels.find((id) => id.includes("70b")) ||
        textModels.find((id) => id.includes("qwen")) ||
        textModels.find((id) => id.includes("8b")) ||
        textModels.at(0);

      if (preferred) {
        selectedModel = preferred;
      }
    } catch {
      // fallback
    }

    const completion = await groq.chat.completions.create({
      model: selectedModel,
      temperature: 0.85,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            'You are a senior gaming news editor. Return ONLY valid JSON with key "items" containing an array of 6 realistic, engaging gaming & geek news stories (covering PC, PlayStation, Steam, Xbox, Nintendo, Esports, or Game Dev). Each object must have: "title" (catchy English headline), "description" (detailed 2-3 sentence summary in English), and "source" (e.g. "IGN", "PC Gamer", "Eurogamer", "Steam News", "PlayStation Blog").',
        },
        {
          role: "user",
          content: `Generate 6 fresh gaming news pitches for ${new Date().toISOString().slice(0, 10)}.`,
        },
      ],
    });

    const rawText = completion.choices.at(0)?.message?.content || "{}";
    const parsed = JSON.parse(rawText);
    const list = Array.isArray(parsed.items) ? parsed.items : [];

    const items = list.map((it: Record<string, unknown>, idx: number) => ({
      title: String(it.title || "Gaming Industry Update").trim(),
      link: "",
      description: String(it.description || "").trim(),
      image: GAME_COVERS.at(idx % GAME_COVERS.length) || GAME_COVERS.at(0)!,
      source: String(it.source || "Gaming Desk").trim(),
    }));

    return NextResponse.json({ items, model: selectedModel });
  } catch (err) {
    return NextResponse.json({
      items: [],
      error: err instanceof Error ? err.message : "Groq SDK error",
    });
  }
}