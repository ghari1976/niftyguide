// netlify/functions/analyze.js — FIXED v2
// Fixes: wrong beta header, better JSON extraction, CORS, clear error messages, model update

exports.handler = async (event) => {

  // ── CORS preflight ──────────────────────────────────────────────────────────
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      },
      body: "",
    };
  }

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers: { "Access-Control-Allow-Origin": "*" },
      body: JSON.stringify({ error: "Method not allowed" }),
    };
  }

  // ── API key check ────────────────────────────────────────────────────────────
  const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
  if (!ANTHROPIC_API_KEY) {
    console.error("MISSING: ANTHROPIC_API_KEY environment variable not set");
    return {
      statusCode: 500,
      headers: { "Access-Control-Allow-Origin": "*" },
      body: JSON.stringify({
        error: "API key not configured. Go to Netlify → Site Configuration → Environment Variables → add ANTHROPIC_API_KEY",
      }),
    };
  }

  // ── Date helpers ─────────────────────────────────────────────────────────────
  const now       = new Date();
  const today     = now.toISOString().slice(0, 10);
  const dayName   = now.toLocaleDateString("en-IN", { weekday: "long" });
  const monthName = now.toLocaleDateString("en-IN", { month: "long" });

  // ── Prompt ───────────────────────────────────────────────────────────────────
  const prompt = `You are a senior Indian stock market analyst specialising in F&O (Futures & Options) — especially Nifty 50 and Bank Nifty. Today is ${dayName}, ${today} (${monthName}).

Please search the web for:
1. Previous night US market close (Dow Jones, Nasdaq, S&P 500 levels and % change)
2. Asian markets this morning (Nikkei, Hang Seng, SGX Nifty)
3. Nifty 50 and Bank Nifty latest levels vs previous close
4. India VIX current level
5. Latest FII and DII cash flow data from NSE
6. USD/INR and crude oil price today
7. Top 6 market-moving news stories for India today

After searching, output ONLY a single raw JSON object. No markdown. No code fences. No text before or after. Begin your response with the character { and end with }.

Required JSON structure (replace all placeholder values with real searched data):

{
  "sentiment": "bullish",
  "sentimentScore": 65,
  "headline": "Markets Open Positively on Strong Global Cues Today",
  "summary": "Asian markets are up after a positive Wall Street close last night. Both FIIs and DIIs are buying. Nifty may test the 24700 resistance level. Beginners should wait 30 minutes after open before placing any trade.",
  "confidence": 72,
  "dataFreshness": "Based on data available as of morning ${today}",
  "gauges": {
    "nifty50":      { "value": "24,589", "change": "+0.42%", "prevClose": "24,485" },
    "bankNifty":    { "value": "52,143", "change": "+0.31%", "prevClose": "51,981" },
    "vix":          { "value": "13.5", "signal": "Low", "interpretation": "Low VIX means options premiums are cheap. Good time for beginners to BUY options rather than sell them." },
    "fiiFlow":      { "value": "Net +1200 Cr", "direction": "buying", "diiFlow": "+480 Cr" },
    "globalMood":   { "value": "Positive", "detail": "Dow +0.4%, Nasdaq +0.6%, Nikkei +0.8%" },
    "putCallRatio": { "value": "1.12", "signal": "Bullish", "interpretation": "PCR above 1 signals more puts being sold — a bullish market sign." }
  },
  "strategies": [
    {
      "name": "Bull Call Spread",
      "type": "BUY",
      "instrument": "Nifty 24500 CE (Buy) + 24700 CE (Sell) — Weekly Expiry",
      "rationale": "Market has bullish momentum from global cues. This strategy profits if Nifty rises above 24500, while the sold call at 24700 limits your cost. Maximum loss is only the premium paid upfront.",
      "risk": "Low",
      "maxLoss": "Premium paid only — approx Rs 3000 to 5000 per lot",
      "target": "30 to 50% gain on premium if Nifty closes above 24600",
      "timeframe": "Current weekly expiry (Thursday close)",
      "suitableFor": "Beginners wanting limited risk with upside exposure"
    },
    {
      "name": "Wait and Watch",
      "type": "WAIT",
      "instrument": "No position — observe market from 9:15 to 9:45 AM only",
      "rationale": "The first 30 minutes after market open are the most volatile and most dangerous for beginners. Prices swing wildly. Wait for the trend to settle before entering any F&O position.",
      "risk": "Low",
      "maxLoss": "Zero — no capital at risk",
      "target": "Better entry price and clearer direction before committing capital",
      "timeframe": "First 30 to 60 minutes of the trading session",
      "suitableFor": "All beginners — especially those with less than 1 year of F&O experience"
    },
    {
      "name": "Bank Nifty Protective Put",
      "type": "HEDGE",
      "instrument": "Bank Nifty ATM Put Option — Buy 1 lot",
      "rationale": "If you hold banking stocks or Bank Nifty futures, buying a put option protects you if the market falls suddenly. Think of it like an insurance policy for your portfolio.",
      "risk": "Low",
      "maxLoss": "Premium paid only — approx Rs 4000 to 6000 per lot",
      "target": "Protect existing positions if Bank Nifty drops 300+ points",
      "timeframe": "Hold till weekly expiry or till stop-loss triggers",
      "suitableFor": "Beginners who already hold banking sector positions"
    }
  ],
  "keyPoints": [
    "Never risk more than 2 to 5 percent of your total capital on a single F&O trade",
    "Always set a stop-loss price BEFORE entering — F&O losses can happen very fast",
    "Weekly expiry options lose value quickly after Wednesday — time decay is your enemy",
    "FIIs buying today is a positive sign — follow the direction of smart money",
    "Avoid trading in the last 15 minutes of the day (3:00 to 3:15 PM) — very unpredictable"
  ],
  "beginnerTip": "Before placing any trade today, write down three things: 1) Your entry price 2) Your target price 3) Your stop-loss price. If you cannot clearly answer all three before clicking BUY, do not trade. This one rule alone will protect you from most beginner mistakes.",
  "watchlist": [
    "Nifty 24700 resistance — watch if it breaks on high volume after 10 AM",
    "Bank Nifty 52500 level — key resistance for banking sector strength",
    "India VIX — if it rises above 15, options get expensive, be careful",
    "SGX Nifty at 9 AM IST — best leading indicator for India open"
  ],
  "importantLevels": {
    "niftySupportLevels":    ["24,300", "24,100"],
    "niftyResistanceLevels": ["24,700", "25,000"],
    "bankNiftySupport":      ["51,500", "51,000"],
    "bankNiftyResistance":   ["52,500", "53,000"]
  },
  "news": [
    {
      "headline": "US Fed Holds Rates — Signals Possible Cuts Later in 2025",
      "source": "Global",
      "impact": "High",
      "effect": "Bullish",
      "detail": "The US Federal Reserve kept interest rates unchanged and hinted at future cuts. This is positive for India as lower US rates push foreign investors to buy Indian stocks for better returns.",
      "affectedSectors": ["Banking", "Real Estate", "IT"]
    },
    {
      "headline": "RBI Keeps Repo Rate at 6.5% — Maintains Neutral Stance",
      "source": "India",
      "impact": "High",
      "effect": "Neutral",
      "detail": "RBI holding rates was expected. Markets will watch the RBI Governor's tone carefully. A dovish comment about future cuts could boost Bank Nifty and housing finance stocks.",
      "affectedSectors": ["Banking", "NBFC", "Housing Finance"]
    },
    {
      "headline": "Crude Oil Drops to 82 Dollars on Weak China Demand Data",
      "source": "Macro",
      "impact": "Medium",
      "effect": "Bullish",
      "detail": "Lower crude oil prices are good for India which imports most of its oil needs. This reduces inflation, lowers fuel costs for companies, and is positive for paint, tyre, and aviation stocks.",
      "affectedSectors": ["Aviation", "Paint", "Tyres", "OMCs"]
    },
    {
      "headline": "Nifty IT Hits New High as TCS Wins Large US Deal",
      "source": "Sector",
      "impact": "Medium",
      "effect": "Bullish",
      "detail": "TCS winning a large US government IT contract boosts sentiment across the IT sector. Infosys and HCL Tech are also trading higher. Nifty IT may outperform the broader Nifty today.",
      "affectedSectors": ["IT", "Technology"]
    },
    {
      "headline": "China Manufacturing Data Misses Forecasts — Yuan Weakens",
      "source": "Global",
      "impact": "Medium",
      "effect": "Bearish",
      "detail": "Weak Chinese manufacturing data raises concerns about global growth. This could pressure Indian metals and commodity stocks. Also watch the rupee — if USD/INR crosses 84, FIIs may slow buying.",
      "affectedSectors": ["Metals", "Commodities", "Exports"]
    },
    {
      "headline": "FII Buy Rs 1200 Crore — Highest Single Day Buying This Month",
      "source": "India",
      "impact": "High",
      "effect": "Bullish",
      "detail": "Foreign investors buying at this level is a strong positive signal. When FIIs buy this aggressively, Indian large-cap stocks and Nifty tend to follow through with gains for 2 to 3 sessions.",
      "affectedSectors": ["Largecaps", "Banking", "Auto", "FMCG"]
    }
  ],
  "marketCalendar": {
    "todayEvents": [
      "NSE Weekly F&O Expiry — check if today is Thursday",
      "US Jobless Claims data release at 6:30 PM IST tonight",
      "India WPI Inflation data (if scheduled this week)"
    ],
    "weekAhead": [
      "RBI Monetary Policy minutes release (check RBI website)",
      "US Non-Farm Payroll data — first Friday of month at 6:30 PM IST",
      "Q4 corporate earnings season — check results calendar for your stocks"
    ]
  }
}`;

  // ── Call Anthropic API ────────────────────────────────────────────────────────
  // IMPORTANT: Do NOT use "anthropic-beta: interleaved-thinking" header — it conflicts
  // with web_search tool in standard mode and causes 400 errors.
  let apiResp;
  try {
    apiResp = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type":      "application/json",
        "x-api-key":         ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        // No beta header — web_search_20250305 works without it
      },
      body: JSON.stringify({
        model:      "claude-sonnet-4-5",   // latest stable model with web_search support
        max_tokens: 4000,
        tools: [{ type: "web_search_20250305", name: "web_search" }],
        messages: [{ role: "user", content: prompt }],
      }),
    });
  } catch (netErr) {
    console.error("Network error calling Anthropic API:", netErr.message);
    return {
      statusCode: 502,
      headers: { "Access-Control-Allow-Origin": "*" },
      body: JSON.stringify({
        error: "Cannot reach Anthropic API",
        detail: netErr.message,
        tip: "Check if Netlify outbound network is available and api.anthropic.com is reachable",
      }),
    };
  }

  // ── Non-200 from Anthropic ────────────────────────────────────────────────────
  if (!apiResp.ok) {
    let errText = "";
    try { errText = await apiResp.text(); } catch {}
    console.error(`Anthropic API ${apiResp.status}:`, errText);

    const friendlyErrors = {
      401: "Invalid API key — double-check ANTHROPIC_API_KEY value in Netlify environment variables",
      403: "API key does not have permission for this model or feature",
      429: "Rate limit exceeded — wait 60 seconds and tap Force Refresh",
      500: "Anthropic internal server error — try again in a few minutes",
      529: "Anthropic is overloaded right now — try again in 1-2 minutes",
    };

    return {
      statusCode: apiResp.status,
      headers: { "Access-Control-Allow-Origin": "*" },
      body: JSON.stringify({
        error: friendlyErrors[apiResp.status] || `Anthropic API error ${apiResp.status}`,
        rawPreview: errText.slice(0, 600),
      }),
    };
  }

  // ── Parse response ────────────────────────────────────────────────────────────
  let respJson;
  try {
    respJson = await apiResp.json();
  } catch (e) {
    return {
      statusCode: 500,
      headers: { "Access-Control-Allow-Origin": "*" },
      body: JSON.stringify({ error: "Anthropic returned non-JSON response", detail: e.message }),
    };
  }

  // ── Extract text blocks (skip tool_use, tool_result, thinking blocks) ─────────
  let rawText = "";
  for (const block of respJson.content || []) {
    if (block.type === "text") rawText += block.text;
  }

  console.log("AI raw output (first 400 chars):", rawText.slice(0, 400));

  // ── Find JSON boundaries (robust extraction) ──────────────────────────────────
  // Remove code fences first
  let cleaned = rawText
    .replace(/```json\s*/gi, "")
    .replace(/```\s*/g, "")
    .trim();

  // Find the first { and last } to isolate JSON
  const start = cleaned.indexOf("{");
  const end   = cleaned.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) {
    console.error("No valid JSON object in response. Full output:", rawText.slice(0, 1200));
    return {
      statusCode: 500,
      headers: { "Access-Control-Allow-Origin": "*" },
      body: JSON.stringify({
        error: "AI response did not contain a JSON object",
        preview: rawText.slice(0, 500),
        tip: "This is usually temporary — tap Force Refresh to try again",
      }),
    };
  }

  cleaned = cleaned.slice(start, end + 1);

  // ── Parse JSON ────────────────────────────────────────────────────────────────
  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (jsonErr) {
    console.error("JSON parse failed:", jsonErr.message, "\nRaw:", cleaned.slice(0, 600));
    return {
      statusCode: 500,
      headers: { "Access-Control-Allow-Origin": "*" },
      body: JSON.stringify({
        error: "AI returned malformed JSON — tap Force Refresh to retry",
        detail: jsonErr.message,
        preview: cleaned.slice(0, 400),
      }),
    };
  }

  // ── Return success ────────────────────────────────────────────────────────────
  return {
    statusCode: 200,
    headers: {
      "Content-Type":                "application/json",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control":               "public, max-age=3600, stale-while-revalidate=7200",
    },
    body: JSON.stringify({
      ok:        true,
      data:      parsed,
      fetchedAt: new Date().toISOString(),
    }),
  };
};
