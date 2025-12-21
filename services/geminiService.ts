import { GoogleGenAI, Type } from "@google/genai";
import { Trainset, AIAction, SchedulePlan, ServiceStatus, Line, GroundingChunk } from '../types';

let ai: GoogleGenAI | null = null;

function getAiInstance(): GoogleGenAI {
  if (ai) return ai;
  const API_KEY = process.env.API_KEY;
  if (!API_KEY) throw new Error("API_KEY is missing.");
  ai = new GoogleGenAI({ apiKey: API_KEY });
  return ai;
}

const model = "gemini-3-pro-preview";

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

export const getAIAction = async (prompt: string, trainsets: Trainset[]): Promise<AIResponse> => {
  try {
    const aiInstance = getAiInstance();
    const response = await aiInstance.models.generateContent({
      model: model,
      contents: `Current Fleet State: ${JSON.stringify(trainsets)}\n\nUser Order: ${prompt}`,
      config: {
        responseMimeType: "application/json",
        systemInstruction: systemInstruction,
        tools: [{ googleSearch: {} }],
        temperature: 0.1,
      },
    });

    const responseText = response.text || '{"action": {"action": "CHAT", "payload": {"text": "I received an empty response from the intelligence core."}}, "confirmationText": "Empty response received."}';
    const cleanText = responseText.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleanText);
    const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks;

    return { ...parsed, sources };
  } catch (error) {
    return {
      action: { action: 'ERROR', payload: { message: "AI Engine encountered a logical fault." } },
      confirmationText: "I'm having trouble processing that request. Please try again."
    };
  }
};

export const generateSchedule = async (trainsets: Trainset[]): Promise<SchedulePlan> => {
  const aiInstance = getAiInstance();
  const response = await aiInstance.models.generateContent({
    model: model,
    contents: `Fleet Data: ${JSON.stringify(trainsets)}`,
    config: {
      responseMimeType: "application/json",
      systemInstruction: "Generate a Kochi Metro induction schedule. Priorities: 1. Maximize Revenue Service. 2. Balance mileage. 3. Resolve all expired alerts. Return JSON {plan: [], reasoning: ''}",
      temperature: 0.2,
    },
  });
  
  const responseText = response.text || '{"plan": [], "reasoning": "Could not generate a plan due to empty model response."}';
  const cleanText = responseText.replace(/```json|```/g, '').trim();
  return JSON.parse(cleanText);
};