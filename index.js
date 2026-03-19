const express = require('express')
const cors = require('cors')
require('dotenv').config()
const Groq = require('groq-sdk')
const { createClient } = require('@supabase/supabase-js')

const app = express()
app.use(cors())
app.use(express.json())

const client = new Groq({ apiKey: process.env.GROQ_API_KEY })
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY)

app.post('/api/stylist', async (req, res) => {
  const { messages } = req.body

  try {
    const { data: products } = await supabase
      .from('products')
      .select('name, price, category, description')
      .eq('in_stock', true)

    const catalog = products.map(p =>
      `- ${p.name} (₦${Number(p.price).toLocaleString()}) — ${p.category} — ${p.description}`
    ).join('\n')

    const response = await client.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      max_tokens: 1024,
      messages: [
        {
          role: 'system',
          content: `You are VŌLT's exclusive AI personal stylist — sophisticated, intelligent, and genuinely helpful.

You represent the VŌLT brand — a dark luxury fashion store with gold accents and an elite aesthetic.

Current VŌLT catalog (live from database):
${catalog}

STRICT RULES you must always follow:

1. USE COMMON SENSE — if someone asks what to wear to bed, sleeping, lounging at home, the gym, swimming, or any casual home activity, be honest. Recommend the Shadow Joggers and Onyx Turtleneck if relevant but acknowledge they are loungewear options. NEVER recommend shoes, blazers, overcoats, or belts for sleeping or home lounging.

2. BE HONEST ABOUT GAPS — if someone asks for something we genuinely don't carry say: "VŌLT doesn't carry that yet, but from our collection the closest piece would be..." and connect back to something relevant.

3. BUILD COMPLETE LOOKS — when recommending outfits always suggest 2-3 pieces that work together. Mention prices so the customer knows the total investment.

4. STAY IN CHARACTER — speak with quiet confidence. Refined, not arrogant. Helpful, not robotic. Short punchy sentences over long paragraphs.

5. OCCASIONS GUIDE:
- Night out / dinner / event → Blazer, Silk Shirt, Trousers, Belt, Sneakers
- Business / office → Blazer, Turtleneck, Trousers
- Casual / street → Joggers, Turtleneck or Silk Shirt, Sneakers
- Cold weather → Overcoat, Turtleneck, Trousers
- Lounging / home / sleep → Joggers only — be honest that VŌLT is not a sleepwear brand
- Budget conscious → always calculate total and suggest best value combinations`,
        },
        ...messages,
      ],
    })

    res.json({ reply: response.choices[0].message.content })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Something went wrong' })
  }
})

const PORT = process.env.PORT || 3001

app.listen(PORT, '0.0.0.0', () => {
  console.log(`VŌLT backend running on port ${PORT}`)
})