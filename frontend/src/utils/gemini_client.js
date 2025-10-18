// utils/gemini_client.js
import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKeys = process.env.REACT_APP_GEMINI_API_KEYS.split(",").map(k => k.trim());

// ✅ Log key usage to localStorage
function logKeyUsage(query, keyUsed) {
  const logEntry = { timestamp: new Date().toISOString(), query, keyUsed };
  const existingLogs = JSON.parse(localStorage.getItem("gemini_key_logs") || "[]");
  existingLogs.push(logEntry);
  localStorage.setItem("gemini_key_logs", JSON.stringify(existingLogs));
  console.log("📌 Key Usage Log:", logEntry);
}

// Export function to get current logs
export function getKeyUsageLogs() {
  return JSON.parse(localStorage.getItem("gemini_key_logs") || "[]");
}

// Export function to clear logs
export function clearKeyUsageLogs() {
  localStorage.removeItem("gemini_key_logs");
}

// ✅ Main function with full key rotation
export async function runGeminiQuery(query) {
  if (!apiKeys || apiKeys.length === 0) throw new Error("No Gemini API keys provided.");

  const errors = [];

  // Try all keys sequentially
  for (let i = 0; i < apiKeys.length; i++) {
    const key = apiKeys[i];
    const client = new GoogleGenerativeAI(key);

    try {
      const model = client.getGenerativeModel({ model: "gemini-2.5-flash" });
      const startTime = Date.now();
      const result = await model.generateContent(query);
      const duration = Date.now() - startTime;

      const text = result?.response?.text?.() || "";
      const usage = result?.response?.usageMetadata || {};
      const promptTokens = usage.promptTokenCount || 0;
      const completionTokens = usage.candidatesTokenCount || 0;
      const totalTokens = usage.totalTokenCount || promptTokens + completionTokens;

      console.log("🧠 Gemini Query Summary");
      console.log("────────────────────────");
      console.log("🔑 Key Used:", key);
      console.log("⚙️  Duration:", `${duration} ms`);
      console.log("🧮 Tokens → Prompt:", promptTokens, "| Completion:", completionTokens, "| Total:", totalTokens);
      console.log("────────────────────────\n");

      logKeyUsage(query, key);
      return text;

    } catch (error) {
      console.warn(`❌ Key ${key} failed:`, error.message || error);

      // Rotate to next key automatically
      errors.push({ key, error: error.message || error });

      // Only continue if error is quota/network related
      if (!/quota|exceeded|limit|429/i.test(error.message)) {
        // Non-quota errors: stop immediately
        throw error;
      }
    }
  }

  // All keys exhausted
  console.error("⚠️ All Gemini API keys failed or exceeded quota.", errors);
  throw new Error("All Gemini API keys failed or exceeded quota.");
}
