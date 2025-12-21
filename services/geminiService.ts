import { GoogleGenAI, Type } from "@google/genai";
import { Trainset, AIAction, SchedulePlan, ServiceStatus, Line, GroundingChunk } from '../types';

/**
 * Creates a fresh instance of the AI client.
 * Guidelines suggest creating this per-request to ensure the most up-to-date API key is used.
 */
function createAiClient(): GoogleGenAI {
  const apiKey = process.env.API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    throw new Error("API_KEY is missing. Please ensure it is set in your environment variables (e.g., Vercel Dashboard).");
  }
  return new GoogleGenAI({ apiKey });
}

const MODEL_NAME = "gemini-3-flash-preview";

const systemInstruction = `You are OnTrack, an elite AI fleet assistant for Kochi Metro.
You manage a fleet of trainsets.

FLEET RULES & ENUMS:
1. ServiceStatus: "Revenue Service", "Standby", "Maintenance".
2. Line: "Blue Line", "Green Line", "Red Line".
3. Depot: "Aluva", "Muttom".
4. If a user asks to move a train to a specific line, you must update the "line" property AND change "status" to "Revenue Service".
5. Trains with active Alerts (Open Job Cards, Expired Certs) CANNOT be moved to "Revenue Service". Return an ERROR action instead.

RESPONSE FORMAT:
You must return a raw JSON object with this exact structure:
{
  "action": {
    "action": "UPDATE_TRAIN",
    "payload": {
      "trainId": "T-101",
      "updates": {
        "status": "Revenue Service",
        "line": "Blue Line"
      }
    }
  },
  "confirmationText": "T-101 successfully scheduled for Blue Line induction.",
  "trainId": "T-101"
}

OTHER ACTIONS:
- "APPLY_FILTER": payload { "field": "status", "value": "Maintenance" }
- "CLEAR_FILTER": payload {}
- "SHOW_FORM": payload { "formType": "RENEW_CERTIFICATE", "trainId": "T-101", "details": { "department": "Rolling-Stock" } }
- "CHAT": payload { "text": "Explanation of rail logic" }
- "ERROR": payload { "message": "Why the action was blocked" }

Always use the full string values for Enums (e.g. "Revenue Service" not "revenue").`;

export interface AIResponse {
  action: AIAction;
  confirmationText: string;
  trainId?: string;
  sources?: GroundingChunk[];
}

/**
 * Robustly extracts and parses JSON from a string that might contain markdown or conversational filler.
 */
function extractAndParseJSON(input: any) {
  // Ensure we are working with a string
  const text = input ? String(input) : "";
  
  if (!text) {
    throw new Error("Empty or invalid input for JSON parsing.");
  }

  try {
    // Attempt direct parse first
    return JSON.parse(text);
  } catch (e) {
    // Try to find the first '{' and last '}'
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    
    if (start !== -1 && end !== -1) {
      const jsonSnippet = text.substring(start, end + 1);
      try {
        return JSON.parse(jsonSnippet);
      } catch (innerError) {
        throw new Error("Extracted JSON snippet is malformed.");
      }
    }
    throw new Error("No JSON structure found in response text.");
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
        tools: [{ googleSearch: {} }],
        temperature: 0.1,
      },
    });

    if (!response) {
      throw new Error("No response received from the Gemini API.");
    }

    // Access the text property carefully
    const responseText = response.text;
    if (!responseText) {
      throw new Error("The AI model returned an empty text response.");
    }

    const parsed = extractAndParseJSON(responseText);
    const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

    return { ...parsed, sources };
  } catch (error: any) {
    console.error("getAIAction failed:", error);
    
    const errorMessage = error.message?.includes("API_KEY") 
      ? "Authentication Error: API Key is missing or invalid."
      : `Intelligence Core Error: ${error.message || "Unknown error"}`;

    return {
      action: { action: 'ERROR', payload: { message: errorMessage } },
      confirmationText: "The system encountered a communication error."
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
        systemInstruction: "Generate a Kochi Metro induction schedule. Priorities: 1. Maximize Revenue Service. 2. Balance mileage. 3. Resolve all expired alerts. Return JSON {plan: [], reasoning: ''}",
        temperature: 0.2,
      },
    });
    
    if (!response || !response.text) {
      throw new Error("Empty or missing response during schedule generation.");
    }

    return extractAndParseJSON(response.text);
  } catch (error: any) {
    console.error("generateSchedule failed:", error);
    return { 
      plan: [], 
      reasoning: "Automated induction planning is currently unavailable: " + (error.message || "Unknown fault")
    };
  }
};