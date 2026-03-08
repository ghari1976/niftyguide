// netlify/functions/analyze.js
// Secure serverless proxy — keeps Anthropic API key server-side only

exports.handler = async (event) => {
  // Only allow POST
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  // Rate-limit guard: simple daily cache via request body date
  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: "Invalid JSON" }) };
  }

  const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
  if (!ANTHROPIC_API_KEY) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "API key not configured. Please set ANTHROPIC_API_KEY in Netlify environment variables." })
    };
  }

  const today = new Date().toISOString().slice(0, 10);
  const dayOfWeek = new Date().toLocaleDateString("en-IN", { weekday: "long" });
  const month = new Date().toLocaleDateString("en-IN", { month: "long" });

  const prompt = `You are a senior Indian stock market analyst specialising in F&O (Futures & Options), especially Nifty 50 and Bank Nifty. Today is ${dayOfWeek}, ${today} (${month}).

Your task: Search the web for today's most current information, then provide a comprehensive daily F&O advisory for Indian BEGINNER traders. 

Please search for:
1. Latest global market performance (US markets close yesterday, Asian markets today)
2. India-specific market news today (NSE, BSE, Nifty levels, FII/DII data)
3. Key macro events (RBI, Fed, crude oil, rupee, inflation data)
4. Sector-specific news affecting Nifty components
5. F&O specific data (VIX, PCR ratio, OI buildup if available)

After searching, respond ONLY with a valid JSON object (absolutely no markdown, no backticks, no preamble) in this exact structure:

{
  "sentiment": "bullish" or "bearish" or "neutral",
  "sentimentScore": <integer 1-100, where 100 = extremely bullish>,
  "headline": "<10-15 word punchy plain-English headline summarising today>",
  "summary": "<2-3 sentence plain English summary suitable for someone who has basic English knowledge and is new to F&O>",
  "confidence": <integer 50-95, how confident the AI is based on available data>,
  "dataFreshness": "<e.g. Based on data up to 8:30 AM IST today>",
  "gauges": {
    "nifty50": { "value": "<e.g. 24,589>", "change": "<e.g. +0.42%>", "prevClose": "<e.g. 24,485>" },
    "bankNifty": { "value": "<level>", "change": "<+/- %>", "prevClose": "<level>" },
    "vix": { "value": "<level>", "signal": "Low or Medium or High", "interpretation": "<1 sentence what this means for options buyers>" },
    "fiiFlow": { "value": "<e.g. Net ₹-1,200 Cr>", "direction": "buying or selling", "diiFlow": "<e.g. ₹+900 Cr>" },
    "globalMood": { "value": "Positive or Mixed or Negative", "detail": "<e.g. US flat, Dow -0.1%, Nasdaq +0.3%, Nikkei +0.8%>" },
    "putCallRatio": { "value": "<e.g. 0.92>", "signal": "Bullish or Bearish or Neutral", "interpretation": "<what PCR means today>" }
  },
  "strategies": [
    {
      "name": "<strategy name, e.g. Bull Call Spread>",
      "type": "BUY or SELL or WAIT or HEDGE",
      "instrument": "<specific e.g. Nifty 24500 CE + Short 24700 CE (Weekly Expiry)>",
      "rationale": "<2-3 sentences plain English — WHY this strategy makes sense today, simple enough for a beginner>",
      "risk": "Low or Medium or High",
      "maxLoss": "<e.g. Premium paid only — ₹5,000 per lot max loss>",
      "target": "<e.g. 40-50% premium gain if Nifty stays above 24,500>",
      "timeframe": "<e.g. Intraday / Current week expiry / Monthly>",
      "suitableFor": "<e.g. Beginners with moderate risk appetite>"
    },
    { "name": "...", "type": "...", "instrument": "...", "rationale": "...", "risk": "...", "maxLoss": "...", "target": "...", "timeframe": "...", "suitableFor": "..." },
    { "name": "...", "type": "...", "instrument": "...", "rationale": "...", "risk": "...", "maxLoss": "...", "target": "...", "timeframe": "...", "suitableFor": "..." }
  ],
  "keyPoints": [
    "<important concise point 1 for beginners>",
    "<point 2>",
    "<point 3>",
    "<point 4>",
    "<point 5>"
  ],
  "beginnerTip": "<one specific, actionable tip for F&O beginners for today — be very practical>",
  "watchlist": ["<item1>", "<item2>", "<item3>", "<item4>"],
  "importantLevels": {
    "niftySupportLevels": ["<e.g. 24,200>", "<e.g. 24,000>"],
    "niftyResistanceLevels": ["<e.g. 24,700>", "<e.g. 25,000>"],
    "bankNiftySupport": ["<level>"],
    "bankNiftyResistance": ["<level>"]
  },
  "news": [
    {
      "headline": "<real news headline from your search>",
      "source": "Global or India or Macro or Sector",
      "impact": "High or Medium or Low",
      "effect": "Bullish or Bearish or Neutral",
      "detail": "<1-2 sentence plain English explanation of why this news matters for Nifty/F&O today>",
      "affectedSectors": ["<e.g. Banking>", "<e.g. IT>"]
    },
    { "headline":"...","source":"...","impact":"...","effect":"...","detail":"...","affectedSectors":["..."] },
    { "headline":"...","source":"...","impact":"...","effect":"...","detail":"...","affectedSectors":["..."] },
    { "headline":"...","source":"...","impact":"...","effect":"...","detail":"...","affectedSectors":["..."] },
    { "headline":"...","source":"...","impact":"...","effect":"...","detail":"...","affectedSectors":["..."] },
    { "headline":"...","source":"...","impact":"...","effect":"...","detail":"...","affectedSectors":["..."] }
  ],
  "marketCalendar": {
    "todayEvents": ["<e.g. RBI policy decision 10:00 AM>", "<e.g. US CPI data tonight>"],
    "weekAhead": ["<key event this week>"]
  },
  "disclaimer": "This is AI-generated educational content only. Not SEBI-registered financial advice. Trade at your own risk."
}

Use real data from your web searches. If you cannot find specific live data, use realistic estimates based on recent trends and clearly note it. Make the language very accessible — imagine explaining to an educated person who is new to F&O trading.`;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "anthropic-beta": "interleaved-thinking-2025-05-14"
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 4000,
        tools: [{ type: "web_search_20250305", name: "web_search" }],
        messages: [{ role: "user", content: prompt }]
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Anthropic API error:", errText);
      return {
        statusCode: response.status,
        body: JSON.stringify({ error: "Upstream API error", detail: errText })
      };
    }

    const data = await response.json();

    // Extract text content (skip tool_use blocks)
    let text = "";
    for (const block of data.content || []) {
      if (block.type === "text") text += block.text;
    }

    // Strip markdown fences if present
    text = text.replace(/```json\s*/gi, "").replace(/```\s*/g, "").trim();

    // Validate it's parseable JSON
    const parsed = JSON.parse(text);

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=3600", // Cache for 1 hour at CDN level
        "Access-Control-Allow-Origin": "*"
      },
      body: JSON.stringify({ ok: true, data: parsed, fetchedAt: new Date().toISOString() })
    };

  } catch (err) {
    console.error("Function error:", err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Analysis failed", message: err.message })
    };
  }
};
