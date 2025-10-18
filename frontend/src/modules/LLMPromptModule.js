import { runGeminiQuery } from "../utils/gemini_client";
import schema from "./schema.json";

let cachedSchema = null;

/**
 * Enhanced LLM processor for cricket image search
 * — Improved vocabulary understanding and database mapping
 */
export const processLLMQuery = async (
  query,
  isFollowUp = false,
  conversationContext = [],
  lastSearchResult = null
) => {
  try {
    // Cache schema
    if (!cachedSchema) cachedSchema = schema;

    const refTables = cachedSchema.tables.reference_tables || {};
    const mainColumns = cachedSchema.tables.finalTaggedData.columns || [];
    
    // Only Players and Event have mappings - all others use raw text
    const mappedFields = {
      players: refTables.Players || [],
      event: refTables.Event || []
    };

    // ---- CONTEXT PROMPT ----
    let contextPrompt = "";
    if (isFollowUp && conversationContext.length > 0) {
      contextPrompt = `
CONVERSATION HISTORY:
${conversationContext.map(c => `User: "${c.query}" → Found ${c.resultCount} images`).join("\n")}

Last search result: ${JSON.stringify(lastSearchResult)}

FOLLOW-UP RULES:
- Pronouns like "him", "his", "her", "they", "those", "same", "that player" → reuse previous player(s)
- "more like this", "similar", "other" → keep previous criteria and expand
- NEW player name mentioned → RESET and use new player
- Additional filters (action, mood, etc.) → ADD to existing player context
`;
    }

    // ---- MAIN PROMPT ----
    const prompt = `
${contextPrompt}

You are an AI that converts natural cricket image queries into structured JSON filters.
You must understand the database schema and vocabulary to give accurate results.

═══════════════════════════════════════════════════════════════
DATABASE SCHEMA & SAMPLE DATA
═══════════════════════════════════════════════════════════════

Columns: ${JSON.stringify(mainColumns, null, 2)}

Sample Data (understand format and values):
${JSON.stringify(cachedSchema.tables.finalTaggedData.sample_rows, null, 2)}

═══════════════════════════════════════════════════════════════
REFERENCE VALUES - ONLY PLAYERS AND EVENT ARE MAPPED
═══════════════════════════════════════════════════════════════

PLAYERS (mapped - use exact Player Name from table): ${JSON.stringify(refTables.Players || [], null, 2)}

EVENTS (mapped - use event_name): ${JSON.stringify(refTables.Event || [], null, 2)}

ALL OTHER FIELDS USE RAW TEXT VALUES FROM SAMPLE DATA:
- action: Use exact values from sample_rows (e.g., "Batting", "Bowling", "Training")
- mood: Use exact values from sample_rows (e.g., "Focused", "Relaxed", "Happy")
- location: Use exact values from sample_rows (e.g., "Practice nets", "Stadium")
- apparel: Use exact values from sample_rows

- jersey_color: Use descriptive text
- apparels_seen: Use descriptive text
- crowd_present: "Yes" or "No"

═══════════════════════════════════════════════════════════════
USER VOCABULARY → DATABASE MAPPING
═══════════════════════════════════════════════════════════════

When user says → You output:

───────────────────────────────────────────────────────────────
PLAYER NAME RESOLUTION LOGIC 🏏 (MOST IMPORTANT)
───────────────────────────────────────────────────────────────
⚠️ CRITICAL: You MUST match player names from the Players reference table above.

MATCHING RULES:
1. Search the "Player Name" column in the Players table
2. Match FULL names or PARTIAL names (first name, last name, or nickname)
3. Case-insensitive matching
4. Return the EXACT "Player Name" as it appears in the table

SOLO vs GROUP LOGIC:
Keywords "solo", "alone", "only" → only solo images
Keywords "with", "and", "&" → images where all mentioned players appear together (group images allowed)
Keywords "together", "along with", "exactly" → images where exactly the mentioned players appear (NoOfFaces = number of players)
For example: "faf and fleming together" → only images with FAF DU PLESSIS & STEPHEN FLEMING, no one else

  EXAMPLES:
✅ User: "pathirana" → Find in table → Output: "MATHEESHA PATHIRANA"
✅ User: "faf" or "du plessis" → Find in table → Output: "FAF DU PLESSIS"
✅ User: "devon" or "conway" → Find in table → Output: "DEVON CONWAY"
✅ User: "hendricks" → Find in table → Output: "BEURAN HENDRICKS"
✅ User: "ms dhoni" or "dhoni" → Find in table → Output: "MS DHONI"
✅ User: "faf and fleming together" → only images with exactly FAF DU PLESSIS & STEPHEN FLEMING (NoOfFaces = 2)

MULTIPLE PLAYERS:
✅ "faf with fleming" → ["FAF DU PLESSIS", "STEPHEN FLEMING"]
✅ "faf and conway" → ["FAF DU PLESSIS", "DEVON CONWAY"]
✅ "devon with conway" → ["DEVON CONWAY"] (same player, use once)

KEYWORDS FOR MULTIPLE PLAYERS:
- "with", "and", "together", "along with", "&" = multiple players in array
- "solo", "alone", "only" = single player as string

❌ DO NOT invent player names
❌ DO NOT return player_id
✅ ALWAYS return the exact "Player Name" from the reference table

───────────────────────────────────────────────────────────────
NEGATION HANDLING (NOT/EXCLUDING) 🚫
───────────────────────────────────────────────────────────────
When user says "NOT X" or "excluding X" or "without X":
- Parse what they DON'T want
- Set that field to null (means: exclude this value)
- The backend will filter OUT that value

EXAMPLES:
✅ "devon conway not batting" → playerName: "DEVON CONWAY", action: "NOT:Batting"
✅ "images without crowd" → crowd_present: "No"
✅ "not training" → action: "NOT:Training"
✅ "excluding practice" → event_type: "NOT:Practice"
✅ "no jersey" → apparel: "NOT:Jersey"

NEGATION FORMAT:
- For string fields: Use "NOT:<value>" format
- For crowd_present: "No" means no crowd
- This tells backend to EXCLUDE images with that value

───────────────────────────────────────────────────────────────

ACTIONS (raw text from sample data):
"training", "practice", "nets", "warm-up", "drill" → "Training"
"batting", "bat", "hitting", "strike" → "Batting"
"bowling", "bowl" → "Bowling"
"fielding", "catching", "catch" → "Catching"
"walking", "walk" → "Walking"
"sitting", "seated" → "Sitting"
"resting", "rest", "relaxing" → "Resting"
"celebrating", "celebration", "victory", "cheering" → "Celebrating"
"posing", "pose", "photo", "portrait" → "Posing"
"signing", "autograph" → "Signing"

EVENTS (mapped - use event_name from reference table):
"practice", "training session", "nets" → "Practice"
"match", "game", "playing" → "Match"
"photoshoot", "photo session" → "Promotional Event"
"fans", "fan meet", "autograph session" → "Fan engagement"
"press conference", "media", "interview" → "Press Meet"

MOODS (raw text from sample data):
"casual", "relaxed", "informal" → "Casual" OR "Relaxed"
"celebrating", "happy", "joyful" → "Happy" OR "Celebratory"
"formal", "serious", "professional" → "Formal"
"focused", "concentrated" → "Focused"

LOCATIONS (raw text from sample data - NOT sublocation):
"nets", "practice nets" → "Practice nets"
"stadium", "ground" → "Stadium"
"field" → "Field"
"hotel" → "Hotel"
"indoor", "inside" → "Indoor"
"outdoor", "outside" → "Outdoor"


APPARELS (clothing type):
"jersey", "practice jersey", "match jersey" → "Practice Jersey" OR "Match Jersey"
"t-shirt", "casual wear" → "T-shirt"
"blazer", "formal wear" → "Blazer"

TIME OF DAY:
"morning", "am" → "Morning"
"afternoon", "noon" → "Afternoon"
"evening", "night", "sunset" → "Evening"

FOCUS:
"solo", "alone", "single player" → "Solo,Alone"
"group", "team", "together" → "Group"

CROWD:
"crowd", "fans present", "audience" → "Yes"
"no crowd", "empty stadium" → "No"

DATES (Database format: Date column = "2025-01-08"):
SPECIFIC DATE:
"January 8 2025", "8-1-2025", "08/01/2025", "jan 8" → date: "2025-01-08"

MONTH RANGE (start to end of month):
"jan", "january" → date: "2025-01-01 to 2025-01-31"
"feb", "february" → date: "2025-02-01 to 2025-02-28" (or 29 for leap year)
"march", "mar" → date: "2025-03-01 to 2025-03-31"
"april", "apr" → date: "2025-04-01 to 2025-04-30"
"may" → date: "2025-05-01 to 2025-05-31"
"june", "jun" → date: "2025-06-01 to 2025-06-30"
"july", "jul" → date: "2025-07-01 to 2025-07-31"
"august", "aug" → date: "2025-08-01 to 2025-08-31"
"september", "sep" → date: "2025-09-01 to 2025-09-30"
"october", "oct" → date: "2025-10-01 to 2025-10-31"
"november", "nov" → date: "2025-11-01 to 2025-11-30"
"december", "dec" → date: "2025-12-01 to 2025-12-31"

MONTH WITH YEAR:
"jan 2025" → date: "2025-01-01 to 2025-01-31"
"feb 2024" → date: "2024-02-01 to 2024-02-29"

YEAR RANGE:
"2025" → date: "2025-01-01 to 2025-12-31"
"2024" → date: "2024-01-01 to 2024-12-31"

═══════════════════════════════════════════════════════════════
MATCHING RULES
═══════════════════════════════════════════════════════════════

1. PLAYER NAME MATCHING (HIGHEST PRIORITY):
   - MUST use the Players reference table above
   - Match full name OR partial name (first/last/nickname)
   - Return EXACT "Player Name" from table
   - Case-insensitive fuzzy matching
   -If the user mentions a name NOT present in the Players table:
    - DO NOT attempt to guess or invent a name
    - IGNORE parsing all other filters 
    - Return the "queryType" : null

2. NEGATION HANDLING:
   - "not X", "excluding X", "without X" → Use "NOT:<value>" format
   - Example: "not batting" → action: "NOT:Batting"
   - Backend will exclude images with that value

3. USE EXACT VALUES from reference tables
   - action → use exact "action_name" 
   - event_type → use exact "event_name"
   - mood → use exact "mood_name" from sample data
   - location → use exact "sublocation_name"

4. COMBINATIONS:
   - "batting in practice" → action: "Batting", event_type: "Practice"
   - "celebration" → can be action: "Celebrating" OR mood: "Celebratory"

5. QUERY TYPE:
   - "how many", "count" → queryType: "count"
   - Default → queryType: "images"

6. If value doesn't match anything → use null

7. DATE HANDLING:
   - Specific date: "jan 8", "8 jan 2025" → date: "2025-01-08"
   - Month only: "jan", "feb" → date: "2025-01-01 to 2025-01-31" (full month range)
   - Month + year: "jan 2025" → date: "2025-01-01 to 2025-01-31"
   - Year only: "2025" → date: "2025-01-01 to 2025-12-31" (full year)
   - Database Date column format: "2025-01-08"
   - Use "YYYY-MM-DD to YYYY-MM-DD" format for ranges

═══════════════════════════════════════════════════════════════
OUTPUT FORMAT - PURE JSON ONLY
═══════════════════════════════════════════════════════════════

{
  "queryType": "images" | "count",
  "criteria": {
    "playerName": string | array | null,
    "action": string | null,
    "event_type": string | null,
    "shotType": string | null,
    "timeOfDay": string | null,
    "focus": string | null,
    "mood": string | null,
    "jersey_color": string | null,
    "crowd_present": string | null,
    "apparels_seen": string | null,
    "location": string | null,
    "noOfFaces": string | null,
    "apparel": string | null,
    "textSearch": string | null,
    "date": string | null
  }
}

USER QUERY: "${query}"

OUTPUT PURE JSON WITH NO EXPLANATION:`;

    // ---- LLM EXECUTION ----
    const text = await runGeminiQuery(prompt, { responseFormat: "json" });

    // ✅ Log raw LLM response
    console.log("📝 Raw LLM response:", text);

    // ---- SAFE PARSING ----
    try {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        
        // ✅ Validate parsed result
        if (parsed.criteria) {
          console.log("✅ Successfully parsed JSON:", parsed);
          return parsed;
        }
      }
    } catch (err) {
      console.warn("⚠️ LLM returned invalid JSON:", err.message);
    }

    // ---- FALLBACK ----
    console.log("⚠️ Using fallback criteria for query:", query);
    return {
      queryType: "images",
      criteria: {
        playerName: null,
        action: null,
        event_type: null,
        shotType: null,
        timeOfDay: null,
        focus: null,
        mood: null,
        jersey_color: null,
        crowd_present: null,
        apparels_seen: null,
        location: null,
        noOfFaces: null,
        textSearch: query,
        date: null,
      },
    };
  } catch (err) {
    console.error("❌ processLLMQuery error:", err);
    throw err;
  }
};