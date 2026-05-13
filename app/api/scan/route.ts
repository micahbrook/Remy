import { getAnthropicClient, SCAN_SYSTEM_PROMPT } from "@/lib/anthropic";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { images } = await request.json();

    if (!images || !Array.isArray(images) || images.length === 0) {
      return Response.json({ error: "No images provided" }, { status: 400 });
    }

    const anthropic = getAnthropicClient();

    const imageContent = images.map((img: string) => {
      const base64Data = img.replace(/^data:image\/\w+;base64,/, "");
      return {
        type: "image" as const,
        source: {
          type: "base64" as const,
          media_type: "image/jpeg" as const,
          data: base64Data,
        },
      };
    });

    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 2048,
      system: SCAN_SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: [
            ...imageContent,
            {
              type: "text" as const,
              text: "List every grocery/pantry item you can see in these images.",
            },
          ],
        },
      ],
    });

    const textBlock = response.content.find((block) => block.type === "text");
    const rawText = textBlock && "text" in textBlock ? textBlock.text : "[]";

    // Extract JSON array from response
    const jsonMatch = rawText.match(/\[[\s\S]*\]/);
    const items = jsonMatch ? JSON.parse(jsonMatch[0]) : [];

    // Log scan session
    await supabase.from("scan_sessions").insert({
      user_id: user.id,
      items_identified: items,
      items_confirmed: 0,
    });

    return Response.json({ items });
  } catch (error) {
    console.error("Scan error:", error);
    return Response.json({ error: "Scan failed" }, { status: 500 });
  }
}
