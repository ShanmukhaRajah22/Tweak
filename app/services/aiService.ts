import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export const refineText = async (prompt: string) => {
  try {
    const getGroqChatCompletion = async () => {
      return groq.chat.completions.create({
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
        model: "openai/gpt-oss-120b",
      });
    };
    const completion = await getGroqChatCompletion();
    return completion.choices[0]?.message?.content || "";
  } catch (e) {
    console.error("Error while refining text!", e);
  }
};

export const refineTextStream = async (prompt: string) => {
  try {
    const stream = await groq.chat.completions.create({
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      model: "openai/gpt-oss-120b",
      stream: true,
    });
    return stream;
  } catch (e) {
    console.error("Error while streaming text!", e);
    throw e;
  }
};
