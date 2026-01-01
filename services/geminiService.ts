
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const getMathExplanation = async (expression: string, result: string) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are a world-class math tutor. Explain the mathematical logic behind this calculation: ${expression} = ${result}. 
      Break it down for a student. Identify any specific mathematical properties or identities used (like order of operations, trig identities, etc.).`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            explanation: {
              type: Type.STRING,
              description: "A high-level conceptual explanation of the calculation."
            },
            steps: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Detailed step-by-step breakdown."
            },
            properties: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Mathematical laws or identities applied (e.g., PEMDAS, distributive property)."
            },
            context: {
              type: Type.STRING,
              description: "Interesting real-world application or historical context of this math."
            }
          },
          required: ["explanation", "steps", "properties"]
        }
      }
    });

    return JSON.parse(response.text.trim());
  } catch (error) {
    console.error("AI Explanation Error:", error);
    return null;
  }
};
