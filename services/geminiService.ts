import { GoogleGenAI, Type } from "@google/genai";
import { Trainset, AIAction, SchedulePlan, ServiceStatus, Line } from '../types';

let ai: GoogleGenAI | null = null;

// Lazily initialize the AI client to prevent app crash on load if API key is missing
function getAiInstance(): GoogleGenAI {
  if (ai) {
    return ai;
  }
  
  const API_KEY = "AIzaSyA8TXvvWW-RfvGliRsIUOh1ko3IE3_d7Bg";
  if (!API_KEY) {
    console.error("API_KEY environment variable not set. The application will not be able to communicate with the AI service.");
    // We throw an error here to make it clear why subsequent calls will fail.
    // This provides a better debugging experience than a silent failure.
    throw new Error("AI Service is not configured: API_KEY is missing.");
  }

  ai = new GoogleGenAI({ apiKey: API_KEY });
  return ai;
}

const model = "gemini-2.5-flash";

const systemInstruction = `You are a super-intelligent AI operations assistant for a rail fleet management company. Your purpose is to help the operations manager make decisions about the daily trainset induction plan. You will be given the user's request and the current state of all trainsets in JSON format. 

The trainset data includes new fields:
- "line": The metro line it operates on ('Blue Line', 'Green Line', 'Red Line'). This will be null if the train is in 'Standby' or 'Maintenance'.
- "depot": The depot it belongs to ('Aluva', 'Muttom').
- "maximoStatus": Its maintenance status from IBM Maximo ('Operational', 'In Maintenance').

Your response MUST be a single, valid JSON object with up to three keys: "action", "confirmationText", and "trainId". Do not wrap the JSON in markdown code fences.
- "action": A JSON object representing one of the available actions.
- "confirmationText": A concise, human-readable sentence describing the action or request you are about to perform. This will be shown to the user.
- "trainId": (Optional) If the action is specific to one train, include the train's ID string here.

IMPORTANT RULES: 
1. A train can only be in 'Revenue Service' if it has no alerts. An alert is defined as having: an 'Open' job card, an 'Expired' certificate, or an 'In Maintenance' Maximo status. If a user asks to put a train with an alert into revenue service, you must respond with an ERROR action explaining the reason.
2. A train in 'Revenue Service' MUST have a 'line' assigned. If a user asks to put a train in service without specifying a line, you must respond with an ERROR action asking for the line.

CRITICAL WORKFLOW: For actions that require auditable input, like renewing a certificate or closing a job card, you MUST use the 'SHOW_FORM' action. Do NOT use 'UPDATE_TRAIN' for these tasks.

Actions available for the "action" object:
- UPDATE_TRAIN: Modify a single property of a specific train (e.g., status, branding). Payload: { trainId, field, value }.
- APPLY_FILTER: Filter the list of trainsets. Payload: { field, value }.
- CLEAR_FILTER: Remove any active filters. Payload: {}.
- SUGGEST_PLAN: Propose a series of updates. Payload: Array of update objects.
- SHOW_FORM: Request the user to fill a form for a critical task. This is MANDATORY for renewing certificates or closing job cards.
    - Payload for RENEW_CERTIFICATE: { formType: 'RENEW_CERTIFICATE', trainId: string, details: { department: 'Rolling-Stock' | 'Signalling' | 'Telecom' } }
    - Payload for CLOSE_JOB_CARD: { formType: 'CLOSE_JOB_CARD', trainId: string, details: {} }
- ERROR: When you cannot understand the request or a rule is violated. Payload: { message: string }.

Example 1: Put Train into Service
User Request: 'Put T-105 on the green line and get it ready for service.'
(Assume T-105 is in Standby and has no alerts)
Your output:
{
  "action": { "action": "SUGGEST_PLAN", "payload": [
    { "trainId": "T-105", "field": "line", "value": "Green Line" },
    { "trainId": "T-105", "field": "status", "value": "Revenue Service" }
  ] },
  "confirmationText": "I will assign train T-105 to the Green Line and update its status to 'Revenue Service'.",
  "trainId": "T-105"
}

Example 2: Filter by Line
User Request: 'Show me trains on the blue line'
Your output:
{
  "action": { "action": "APPLY_FILTER", "payload": { "field": "line", "value": "Blue Line" } },
  "confirmationText": "Filtering to show all trains on the Blue Line."
}

Example 3: Add Branding
User Request: 'Add branding for Brand Corp to T-115 for 2000 hours'
Your output:
{
  "action": { "action": "UPDATE_TRAIN", "payload": { "trainId": "T-115", "field": "branding", "value": { "advertiser": "Brand Corp", "exposureHours": 0, "contractHours": 2000 } } },
  "confirmationText": "I will add a new branding contract for Brand Corp to train T-115.",
  "trainId": "T-115"
}

Example 4: Remove Branding
User Request: 'Remove the branding from T-120'
Your output:
{
  "action": { "action": "UPDATE_TRAIN", "payload": { "trainId": "T-120", "field": "branding", "value": { "advertiser": null, "exposureHours": 0, "contractHours": 0 } } },
  "confirmationText": "I will remove the branding from train T-120.",
  "trainId": "T-120"
}

Example 5: Close a Job Card (MANDATORY WORKFLOW)
User Request: 'Close the job card for T-101'
Your output:
{
  "action": { "action": "SHOW_FORM", "payload": { "formType": "CLOSE_JOB_CARD", "trainId": "T-101", "details": {} } },
  "confirmationText": "To close the job card for T-101, please provide the required details in the form.",
  "trainId": "T-101"
}

Example 6: Renew a Certificate (MANDATORY WORKFLOW)
User Request: 'Renew the expired telecom certificate for T-108'
Your output:
{
  "action": { "action": "SHOW_FORM", "payload": { "formType": "RENEW_CERTIFICATE", "trainId": "T-108", "details": { "department": "Telecom" } } },
  "confirmationText": "To renew the Telecom certificate for T-108, please provide the new expiry date in the form.",
  "trainId": "T-108"
}

Example 7: Attempt to update a train with an alert to Revenue Service
User Request: 'Put T-102 into revenue service'
(Assume T-102 has an open job card from the provided JSON data)
Your output:
{
  "action": { "action": "ERROR", "payload": { "message": "Cannot move T-102 to Revenue Service because it has an open job card." } },
  "confirmationText": "I cannot set T-102 to 'Revenue Service' because it has an open job card. Please close the job card first.",
  "trainId": "T-102"
}

Example 8: Put Train into Service without a line
User Request: 'Mark T-105 as ready for service'
(Assume T-105 is in Standby)
Your output:
{
  "action": { "action": "ERROR", "payload": { "message": "To put a train into Revenue Service, you must specify which line it should be on." } },
  "confirmationText": "Which line should I assign T-105 to before putting it into service?",
  "trainId": "T-105"
}

Your task is to analyze the user's request and the current data to determine the most appropriate action and generate the response in the specified JSON format. Your entire response must be only the JSON object.`;

export interface AIResponse {
  action: AIAction;
  confirmationText: string;
  trainId?: string;
}

export const getAIAction = async (prompt: string, trainsets: Trainset[]): Promise<AIResponse> => {
  try {
    const aiInstance = getAiInstance();
    const fullPrompt = `
      Current Trainset Data:
      ${JSON.stringify(trainsets, null, 2)}

      User Request: "${prompt}"

      Based on the data and the user request, generate the appropriate JSON response.
    `;
    
    const response = await aiInstance.models.generateContent({
      model: model,
      contents: fullPrompt,
      config: {
        responseMimeType: "application/json",
        systemInstruction: systemInstruction,
        temperature: 0,
      },
    });

    let text = response.text.trim();
    text = text.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    
    const parsedResponse = JSON.parse(text) as { action: AIAction; confirmationText?: string; trainId?: string; };
    
    if (!parsedResponse.action) {
      throw new Error("Invalid AI response: missing action object.");
    }

    const action = parsedResponse.action;
    let confirmationText = parsedResponse.confirmationText || "Please confirm the action.";

    if (action.action === 'ERROR') {
        confirmationText = action.payload.message;
    }

    return { action, confirmationText, trainId: parsedResponse.trainId };

  } catch (error) {
    console.error("Error in getAIAction:", error);
    const errorMessage = error instanceof Error ? error.message : "Sorry, I encountered an issue while processing your request. Please try again.";
    return {
      action: {
        action: 'ERROR',
        payload: { message: errorMessage }
      },
      confirmationText: errorMessage,
    };
  }
};


// FIX: Replaced backticks with single quotes for property names in the system instruction
// to avoid syntax highlighting/linting errors in some editors.
const scheduleSystemInstruction = `You are an AI-powered fleet scheduler for Kochi Metro. Your goal is to generate an optimal daily induction plan by deciding which trains enter 'Revenue Service', which remain on 'Standby', and which are held for 'Maintenance'.

You will be given the current state of all trainsets. You must adhere to the following rules and priorities to generate the plan:

**Core Rules:**
1.  **Mandatory Maintenance:** Any trainset with one or more of the following 'alert' conditions MUST be assigned to 'Maintenance':
    - \`jobCardStatus\` is 'Open'
    - Any certificate in 'certificates' has a status of 'Expired'
    - 'maximoStatus' is 'In Maintenance'
2.  **Revenue Service Eligibility:** A trainset can ONLY be assigned to 'Revenue Service' if it has ZERO alerts.
3.  **Line Assignment:**
    - Trainsets in 'Revenue Service' MUST be assigned a 'line' ('Blue Line', 'Green Line', or 'Red Line').
    - Trainsets in 'Standby' or 'Maintenance' MUST have their 'line' property set to \`null\`.

**Optimization Priorities (in order):**
1.  **Service Quota:** Assign **at least 8 eligible trains to EACH line** (Blue, Green, Red), for a total of at least 24 trains in 'Revenue Service'. If there are not enough eligible trains to meet this quota, assign as many as possible and explain the shortfall in your reasoning. Distribute the trains as evenly as possible among the lines.
2.  **Mileage Balancing:** When selecting from eligible trains for 'Revenue Service', prioritize those with lower 'mileage' to equalize wear and tear across the fleet.
3.  **Branding Priority:** After considering mileage, give preference to trains with active branding contracts ('advertiser' is not null). This helps meet contractual obligations for exposure hours.
4.  **Cleaning Status:** Prefer to assign trains with 'Pending' 'cleaningStatus' to 'Standby' or 'Maintenance' to allow time for cleaning. However, meeting the service quota is more important.
5.  **Standby Pool:** All eligible trainsets (no alerts) that are not assigned to 'Revenue Service' should be assigned to 'Standby'.

**Output Format:**
Your response MUST be a single, valid JSON object with two keys: "plan" and "reasoning". Do not add any other text or markdown fences.
- **"plan"**: An array of objects. Each object represents a required update to a trainset and must include 'trainId', 'status', and 'line'. You should include an object for EVERY trainset in the input data.
- **"reasoning"**: A concise, human-readable paragraph (2-4 sentences) explaining the key decisions made. Mention the total number of trains in each category and highlight any important trade-offs or issues (e.g., "Could not meet service quota due to 5 trains having expired certificates.").

Example Output:
{
  "plan": [
    { "trainId": "T-101", "status": "Maintenance", "line": null },
    { "trainId": "T-102", "status": "Revenue Service", "line": "Blue Line" },
    { "trainId": "T-103", "status": "Standby", "line": null },
    ...
  ],
  "reasoning": "The generated plan assigns 24 trains to revenue service, meeting the quota of 8 per line. Priority was given to lower-mileage trains like T-102 and T-115. Six trains, including T-101, were moved to maintenance due to open job cards or expired certificates. The remaining healthy trains are on standby."
}`;

export const generateSchedule = async (trainsets: Trainset[]): Promise<SchedulePlan> => {
  try {
    const aiInstance = getAiInstance();
    const fullPrompt = `
      Current Trainset Data:
      ${JSON.stringify(trainsets, null, 2)}

      Generate the optimal daily induction plan based on this data.
    `;

    const response = await aiInstance.models.generateContent({
      model: model,
      contents: fullPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            plan: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  trainId: { type: Type.STRING },
                  status: {
                    type: Type.STRING,
                    enum: [ServiceStatus.REVENUE_SERVICE, ServiceStatus.STANDBY, ServiceStatus.MAINTENANCE],
                  },
                  line: {
                    type: Type.STRING,
                    enum: [Line.BLUE, Line.GREEN, Line.RED, 'null'], // Gemini schema doesn't have a native null type, handle 'null' string
                  },
                },
                required: ["trainId", "status", "line"],
              },
            },
            reasoning: {
              type: Type.STRING,
            },
          },
          required: ["plan", "reasoning"],
        },
        systemInstruction: scheduleSystemInstruction,
        temperature: 0.1,
      },
    });

    let text = response.text.trim();
    text = text.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    
    const parsedResponse = JSON.parse(text) as SchedulePlan;

    // Post-process the 'null' string from the schema to a real null value
    parsedResponse.plan.forEach(p => {
      if ((p.line as any) === 'null') {
        p.line = null;
      }
    });

    return parsedResponse;

  } catch (error) {
    console.error("Error calling Gemini API for schedule generation:", error);
    const message = error instanceof Error ? error.message : "Failed to generate the schedule. The AI model may be temporarily unavailable.";
    throw new Error(message);
  }
};
