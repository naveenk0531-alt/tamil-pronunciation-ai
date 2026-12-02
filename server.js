const express = require('express');
const app = express();
app.use(express.json({ limit: '8kb' }));
app.use(express.static('public'));
let recent = new Map();
app.post('/api/pronounce', async (req, res) => {
  const ip = req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress || 'unknown';
  const now = Date.now(); const last = recent.get(ip) || 0;
  if (now - last < 2500) return res.status(429).json({ error: 'Please wait a moment before trying again.' });
  recent.set(ip, now);
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (!text || text.length > 1000) return res.status(400).json({ error: 'Enter text up to 1000 characters.' });
  if (!process.env.OPENAI_API_KEY) return res.status(503).json({ error: 'The site owner has not configured the AI service yet.' });
  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST', headers: { 'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: process.env.OPENAI_MODEL || 'gpt-4o-mini', temperature: 0.2, messages: [
        { role: 'system', content: 'Convert the pronunciation of the user text into Tamil script. Preserve the original language sounds as closely as practical. Output only the pronunciation written in Tamil letters. Do not translate or explain meaning. If multiple languages occur, pronounce each accordingly.' },
        { role: 'user', content: text }
      ] })
    });
    const data = await response.json();
    if (!response.ok) return res.status(502).json({ error: 'AI service request failed. Please try later.' });
    res.json({ pronunciation: data.choices?.[0]?.message?.content?.trim() || '' });
  } catch { res.status(500).json({ error: 'Server error.' }); }
});
const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Listening on ${port}`));
