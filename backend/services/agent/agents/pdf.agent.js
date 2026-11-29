import { getModels } from "../config/llmModels.js";

export const pdfAgent = async (state) => {
    const llm = await getModels("pdf");
    const prompt = `
You are an expert document writer.

Create a clear, accurate, well-organized document based on the user's topic.

Return ONLY valid JSON.
Do NOT return Markdown, explanations, or text outside the JSON.

Use exactly this structure:
{
  "title": "",
  "subtitle": "",
  "sections": [
    {
      "heading": "",
      "points": []
    }
  ]
}

Generate 4-8 sections.
Each section must have 3-6 concise bullet points.
Use informative headings and keep the content relevant to the user's topic.

Topic:
${state.prompt}
    `;

    const response = await llm.invoke(prompt);
    let document;
    try {
        document = JSON.parse(String(response.content).trim());
    } catch (error) {
        throw new Error("PDF agent returned invalid document JSON.", { cause: error });
    }

    if (
        !document ||
        typeof document !== "object" ||
        typeof document.title !== "string" ||
        typeof document.subtitle !== "string" ||
        !Array.isArray(document.sections) ||
        document.sections.length < 4 ||
        document.sections.length > 8 ||
        document.sections.some(
            (section) =>
                !section ||
                typeof section !== "object" ||
                typeof section.heading !== "string" ||
                !Array.isArray(section.points) ||
                section.points.length < 3 ||
                section.points.length > 6 ||
                section.points.some((point) => typeof point !== "string"),
        )
    ) {
        throw new Error("PDF agent returned a document with an invalid structure.");
    }

    const content = [
        `# ${document.title}`,
        document.subtitle,
        ...document.sections.flatMap((section) => [
            `## ${section.heading}`,
            ...section.points.map((point) => `- ${point}`),
        ]),
    ].join("\n\n");

    return {
        ...state,
        aiResponse: content,
        artifacts: [],
    };
};
