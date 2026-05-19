/**
 * AI Assistant Route — powered by Groq (free tier, no credit card needed)
 * Sign up at: https://console.groq.com  → API Keys → Create key
 * Add to .env:  GROQ_API_KEY=gsk_xxxxxxxxxxxx
 *
 * Model used: llama-3.1-8b-instant (fastest, free)
 */

const express = require('express');
const router = express.Router();

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = 'llama-3.1-8b-instant';

async function groqChat(messages, systemPrompt) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error('GROQ_API_KEY not set in environment variables. Get a free key at https://console.groq.com');
  }

  const response = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages
      ],
      max_tokens: 600,
      temperature: 0.7
    })
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Groq API error ${response.status}: ${err}`);
  }

  const data = await response.json();
  return data.choices[0]?.message?.content || 'Sorry, no response generated.';
}

// POST /api/ai/chat — general auction assistant chat
router.post('/chat', async (req, res) => {
  try {
    const { messages, auction } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'messages array required' });
    }

    const auctionContext = auction
      ? `You are helping with a specific auction:
Title: ${auction.title}
Category: ${auction.category}
Current Price: ₹${Number(auction.currentPrice).toLocaleString('en-IN')}
Starting Price: ₹${Number(auction.startingPrice).toLocaleString('en-IN')}
Description: ${auction.description || 'Not provided'}
Highlights: ${auction.highlights?.join(', ') || 'None listed'}
Bids so far: ${auction.bidCount || 0}
Status: ${auction.status}
Leading bidder: ${auction.leadingBidder || 'None yet'}

Help the user understand this item, its value, whether it is a good deal, bidding strategy, and any other questions they have.`
      : '';

    const systemPrompt = `You are BidBot — a friendly, knowledgeable auction assistant for BidVault, an Indian real-time auction platform.

${auctionContext}

Your role:
- Help users understand auction items (history, value, authenticity tips)
- Explain bidding strategy (when to bid, how much to bid)  
- Answer questions about the platform
- Give honest assessments of whether items represent good value
- Keep responses concise (2-4 sentences unless detail is needed)
- Use ₹ for currency, be familiar with Indian market prices
- Be warm, helpful and encouraging

Do NOT: give financial advice, guarantee authenticity, or make up specific facts about items not in your context.`;

    const reply = await groqChat(messages, systemPrompt);
    res.json({ reply });
  } catch (err) {
    console.error('AI chat error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ai/describe — admin use: generate description + highlights for a product
router.post('/describe', async (req, res) => {
  try {
    const { title, category } = req.body;
    if (!title) return res.status(400).json({ error: 'title required' });

    const systemPrompt = `You are a product description writer for a premium Indian auction platform.
Given a product title and category, generate:
1. A compelling 2-3 sentence auction description (mention key features, condition hints, appeal)
2. Exactly 4 short highlight bullet points

Respond ONLY in this exact JSON format (no markdown, no extra text):
{"description":"...","highlights":["...","...","...","..."]}

Use ₹ for prices, be specific and professional. Write for an Indian audience.`;

    const reply = await groqChat(
      [{ role: 'user', content: `Title: ${title}\nCategory: ${category || 'General'}` }],
      systemPrompt
    );

    // Parse JSON from response
    let parsed;
    try {
      const cleaned = reply.replace(/```json|```/g, '').trim();
      parsed = JSON.parse(cleaned);
    } catch {
      // Fallback: extract what we can
      parsed = { description: reply.substring(0, 300), highlights: [] };
    }

    res.json(parsed);
  } catch (err) {
    console.error('AI describe error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
