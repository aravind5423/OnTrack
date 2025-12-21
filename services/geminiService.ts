import { GoogleGenAI, Type } from "@google/genai";
import { Trainset, AIAction, SchedulePlan, ServiceStatus, Line, GroundingChunk } from '../types';

/**
 * Strictly follows the @google/genai SDK guidelines for client initialization.
 * The apiKey is injected at build-time by Vite's 'define' configuration.
 */
function createAiClient(): GoogleGenAI {
  return new GoogleGenAI({ apiKey: process.env.API_KEY as string });
}

// Basic/General tasks use gemini-3-flash-preview (Free Tier optimized)
const MODEL_NAME = "gemini-3-flash-preview";

const systemInstruction = `You are OnTrack, an elite AI fleet assistant for Kochi Metro.
You manage a fleet of trainsets.

FLEET RULES & ENUMS:
1. ServiceStatus: "Revenue Service", "Standby", "Maintenance".
2. Line: "Blue Line", "Green Line", "Red Line".
3. Depot: "Aluva", "Muttom".
4. If a user asks to move a train to a specific line, you must update the "line" property AND change "status" to "Revenue Service".
5. Trains with active Alerts (Open Job Cards, Expired Certs) CANNOT be moved to "Revenue Service". Return an ERROR action instead.

Always use the full string values for Enums (e.g. "Revenue Service" not "revenue").
If the user asks a general question, use the "CHAT" action.`;

export interface AIResponse {
  action: AIAction;
  confirmationText: string;
  trainId?: string;
  sources?: GroundingChunk[];
}

function extractAndParseJSON(input: any) {
  const text = input ? String(input) : "";
  if (!text) throw new Error("No text content returned from the model.");

  try {
    return JSON.parse(text);
  } catch (e) {
    // Fallback: look for JSON blocks if standard parsing fails
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start !== -1 && end !== -1) {
      const jsonSnippet = text.substring(start, end + 1);
      try {
        return JSON.parse(jsonSnippet);
      } catch (innerError) {
        console.error("Malformed JSON snippet:", jsonSnippet);
        throw new Error("AI returned malformed JSON.");
      }
    }
    console.error("Raw response text:", text);
    throw new Error("No valid JSON found in AI response.");
  }
}

export const getAIAction = async (prompt: string, trainsets: Trainset[]): Promise<AIResponse> => {
  try {
    const ai = createAiClient();
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Current Fleet State: ${JSON.stringify(trainsets)}\n\nUser Order: ${prompt}`,
      config: {
        responseMimeType: "application/json",
        systemInstruction: systemInstruction,
        temperature: 0.1,
        tools: [{ googleSearch: {} }],
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            action: {
              type: Type.OBJECT,
              properties: {
                action: { type: Type.STRING, description: "One of: UPDATE_TRAIN, APPLY_FILTER, CLEAR_FILTER, CHAT, SHOW_FORM, ERROR" },
                payload: { 
                  type: Type.OBJECT,
                  description: "Parameters for the action",
                  properties: {
                    trainId: { type: Type.STRING },
                    updates: { 
                      type: Type.OBJECT, 
                      properties: { 
                        status: { type: Type.STRING }, 
                        line: { type: Type.STRING } 
                      } 
                    },
                    text: { type: Type.STRING },
                    message: { type: Type.STRING },
                    field: { type: Type.STRING },
                    value: { type: Type.STRING },
                    formType: { type: Type.STRING }
                  }
                }
              },
              required: ["action", "payload"]
            },
            confirmationText: { type: Type.STRING },
            trainId: { type: Type.STRING }
          },
          required: ["action", "confirmationText"]
        }
      },
    });

    if (!response || !response.text) {
      throw new Error("The AI service returned an empty response.");
    }

    const parsed = extractAndParseJSON(response.text);
    const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

    return { ...parsed, sources };
  } catch (error: any) {
    console.error("Gemini Service Error Detail:", error);
    let message = error.message || "Unknown communication fault.";
    
    if (message.includes("429") || message.includes("RESOURCE_EXHAUSTED")) {
      message = "Quota Exceeded: The free tier limit has been reached. Please check your Vercel Environment Variables or wait a few minutes.";
    } else if (message.includes("API key not valid")) {
      message = "Invalid API Key: Please verify the GEMINI_API_KEY set in your Vercel project environment.";
    }

    return {
      action: { action: 'ERROR', payload: { message } },
      confirmationText: "Intelligence core communication error."
    };
  }
};

export const generateSchedule = async (trainsets: Trainset[]): Promise<SchedulePlan> => {
  try {
    const ai = createAiClient();
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Fleet Data: ${JSON.stringify(trainsets)}`,
      config: {
        responseMimeType: "application/json",
        systemInstruction: "Generate a Kochi Metro induction schedule. Resolve all expired alerts.",
        temperature: 0.2,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            plan: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  trainId: { type: Type.STRING },
                  status: { type: Type.STRING },
                  line: { type: Type.STRING }
                },
                required: ["trainId", "status"]
              }
            },
            reasoning: { type: Type.STRING }
          },
          required: ["plan", "reasoning"]
        }
      },
    });
    
    if (!response || !response.text) throw new Error("No schedule data received.");
    return extractAndParseJSON(response.text);
  } catch (error: any) {
    console.error("Schedule Generation Error:", error);
    return { plan: [], reasoning: `Failed to generate plan: ${error.message}` };
  }
};
