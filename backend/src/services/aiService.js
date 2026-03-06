const { GoogleGenerativeAI } = require("@google/generative-ai");

const getModel = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') return null;
  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
};

// ── Feature 1: Classify a new issue ──────────────────────────────────────────
const classifyIssue = async (description, imageUrl = null) => {
  try {
    const model = getModel();
    if (!model) {
      console.warn("⚠️ Gemini API Key is missing. Falling back to default classification.");
      return null;
    }

    const prompt = `
      You are an automated infrastructure classification engine for a smart campus maintenance system.
      Your job is to analyze the following maintenance issue description and classify it strictly into exactly ONE of the following precise categories:
      "Electrical", "Plumbing", "Furniture", "Cleaning", "Internet", "Hardware", or "Other".
      
      You must also determine the priority level: "High", "Medium", or "Low".
      You must also determine the responsible department. Examples: "Electrical Maintenance", "Plumbing Team", "IT Support", "Housekeeping", "Facilities Management".

      Issue Description: "${description}"

      Return ONLY a raw, complete JSON object. Do not include markdown code blocks, explanation, or conversational text. It must be strictly parseable by JSON.parse().
      Example output format:
      {
        "category": "Electrical",
        "priority": "Medium",
        "department": "Electrical Maintenance"
      }
    `;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text().trim();
    const cleanJsonText = responseText.replace(/```json\n?|\n?```/g, '').trim();
    return JSON.parse(cleanJsonText);
  } catch (error) {
    console.error("AI Classification Error:", error.message);
    return null;
  }
};

// ── Feature 2: Detect recurring issues ──────────────────────────────────────
const detectRecurrence = async (newComplaint, recentComplaints) => {
  try {
    const model = getModel();
    if (!model || recentComplaints.length === 0) return null;

    const recentSummary = recentComplaints.map(c =>
      `- Location: "${c.location}", Category: "${c.category}", Date: ${new Date(c.created_at).toDateString()}`
    ).join('\n');

    const prompt = `
      You are an infrastructure pattern analysis engine for a campus maintenance system.
      A new complaint has been submitted. Your job is to detect if this is a RECURRING issue.

      New Complaint:
      - Location: "${newComplaint.location}"
      - Category: "${newComplaint.category}"
      - Description: "${newComplaint.description}"

      Recent complaints from the past 30 days:
      ${recentSummary}

      If you find 2 or more previous complaints that are clearly similar (same location and same/related category), respond with:
      {
        "is_recurring": true,
        "recurrence_note": "A brief, specific note for the admin — e.g. 'Third electrical issue in Block A this month. Suggests a wiring fault requiring permanent repair.'"
      }

      If there is NO recurring pattern, respond with:
      {
        "is_recurring": false,
        "recurrence_note": null
      }

      Return ONLY valid JSON. No markdown, no explanation.
    `;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text().trim();
    const cleanJson = responseText.replace(/```json\n?|\n?```/g, '').trim();
    return JSON.parse(cleanJson);
  } catch (error) {
    console.error("Recurrence Detection Error:", error.message);
    return null;
  }
};

module.exports = { classifyIssue, detectRecurrence };
