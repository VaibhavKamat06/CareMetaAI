const express = require("express");
const fs = require("fs");
const cors = require("cors");
const OpenAI = require("openai");

const app = express();

app.use(cors());
app.use(express.json());

const FILE = "chats.json";


const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: "https://api.groq.com/openai/v1"
});


function detectStress(msg) {
  msg = msg.toLowerCase();

  let score = 0;

  if (msg.includes("tired") || msg.includes("exhausted")) score += 30;
  if (msg.includes("stress") || msg.includes("pressure")) score += 40;
  if (msg.includes("overwhelmed")) score += 50;
  if (msg.includes("alone")) score += 30;
  if (msg.includes("no time")) score += 20;
  if (msg.includes("too much")) score += 25;

  return Math.min(score, 100);
}

// 🟢 GET chats
app.get("/chats", (req, res) => {
  try {
    const data = fs.readFileSync(FILE);
    res.json(JSON.parse(data));
  } catch {
    res.json([]);
  }
});

// 🔵 SAVE chats
app.post("/chats", (req, res) => {
  fs.writeFileSync(FILE, JSON.stringify(req.body, null, 2));
  res.json({ message: "Saved successfully" });
});

// 🤖 AI ROUTE (UPDATED)
app.post("/ai", async (req, res) => {
  const userMessage = req.body.message;

  const stress = detectStress(userMessage);

  console.log("User:", userMessage);
  console.log("Stress Level:", stress);

  try {
    const completion = await client.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        {
          role: "system",
          content: `
You are a calm, emotionally intelligent assistant designed for caregivers.

The user may not explicitly say they are stressed. You must gently sense emotional load.

Stress level: ${stress}/100

Rules:
- NEVER say "you are stressed"
- NEVER sound like a doctor
- Keep responses short (1–2 lines)
- Be warm, human, and respectful
- Offer small, practical comfort (rest, pause, ask for help)
`
        },
        {
          role: "user",
          content: userMessage
        }
      ],
      temperature: 0.9
    });

    let reply = completion.choices[0].message.content;

    // 💡 Smart Nudge (NEW)
    if (stress > 60) {
      reply += "\n\nYou've been handling quite a bit lately. Even a small pause can help.";
    }

    res.json({ reply, stress });

  } catch (error) {
    console.error("ERROR:", error);
    res.json({ reply: "I'm here for you 💙", stress: 0 });
  }
});

// 🚀 Start server
app.listen(3000, () => {
  console.log("Server running at http://localhost:3000");
});