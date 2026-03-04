export default async function handler(req, res) {
  // Allow CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { sources, focus } = req.body;

    const sourcesBlock = sources.map((s, i) =>
      `### Fonte ${i + 1}: ${s.name}\n${s.text.slice(0, 4000)}`
    ).join('\n\n---\n\n');

    const prompt = `Sei un esperto di brand strategy e comunicazione. Analizza i testi forniti e produci un audit professionale del tono di voce del brand.

FOCUS: ${focus.join(', ')}

TESTI:
${sourcesBlock}

Struttura il report con questi titoli esatti:

## 1. Profilo del Tono di Voce
Descrivi il tono dominante: registro, personalità, attitudine verso il lettore.

## 2. Analisi per Criterio
Per ciascun criterio (${focus.join(', ')}), analisi con esempi tratti dai testi.

## 3. Incoerenze Rilevate
Incoerenze tra le fonti o all'interno dei testi, con esempi tra virgolette.

## 4. Raccomandazioni
3-5 raccomandazioni concrete per migliorare la coerenza del tono.

Alla fine, su una riga separata, scrivi solo: SCORE:XX (dove XX è un numero 0-100 che indica la coerenza complessiva)`;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-opus-4-5',
        max_tokens: 2000,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    const data = await response.json();
    if (data.error) return res.status(500).json({ error: data.error.message });

    const fullText = data.content.map(b => b.text || '').join('');
    res.status(200).json({ result: fullText });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
