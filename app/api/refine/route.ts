import { NextRequest, NextResponse } from "next/server";
import { refineText, refineTextStream } from "@/app/services/aiService";
import { rateLimit } from "@/app/utils/rateLimit";

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, 5, 60000);

  if (limited) {
    return limited;
  }

  try {
    const { prompt, stream } = await req.json();

    if (stream) {
      const streamResponse = await refineTextStream(prompt);

      // Create a readable stream for the response
      const encoder = new TextEncoder();
      const readable = new ReadableStream({
        async start(controller) {
          try {
            for await (const chunk of streamResponse) {
              const content = chunk.choices[0]?.delta?.content || "";
              if (content) {
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: content })}\n\n`));
              }
            }
            controller.enqueue(encoder.encode("data: [DONE]\n\n"));
            controller.close();
          } catch (error) {
            console.error("Stream error:", error);
            controller.error(error);
          }
        },
      });

      return new Response(readable, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        },
      });
    }

    const text = await refineText(prompt);

    return NextResponse.json({ text });
  } catch (error) {
    return NextResponse.json(
      { message: "Error while refining text." },
      { status: 500 },
    );
  }
}
