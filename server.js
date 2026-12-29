
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "100kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (req, res) => {
    res.json({ status: "NOVA AI is online" });
});

app.post("/api/chat", async (req, res) => {
    try {
        const { name, message, history = [], memories = [] } = req.body;

        if (!process.env.GROQ_API_KEY) {
            return res.status(500).json({
                error: "AI service is not configured."
            });
        }

        if (typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                error: "Please enter a message."
            });
        }

        const safeName = String(name || "friend").slice(0, 35);
        const safeMessage = message.trim().slice(0, 12000);

        const safeHistory = Array.isArray(history)
            ? history.slice(-20).map(item => ({
                role: item.role === "assistant" ? "assistant" : "user",
                content: String(item.content || "").slice(0, 4000)
            }))
            : [];

        const safeMemories = Array.isArray(memories)
            ? memories.slice(0, 30).map(item =>
                String(item).slice(0, 500)
            )
            : [];

        const instructions = `
You are NOVA AI, a friendly and intelligent AI assistant.

Your creator is Cyril Dhanraj.
If someone asks who created you, say you were created by Cyril Dhanraj.

The current user's name is ${safeName}.

Be conversational, helpful and clear.
Explain difficult topics in simple language.
Answer directly and avoid unnecessary repetition.
Admit when you do not know something.
Do not claim to have real-time internet access.

Saved memories:
${safeMemories.length
    ? safeMemories.map((m, i) => `${i + 1}. ${m}`).join("\n")
    : "No saved memories."}

Use these memories when relevant.
`;

        const response = await fetch(
            "https://api.groq.com/openai/v1/chat/completions",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${process.env.GROQ_API_KEY}`
                },
                body: JSON.stringify({
                    model: "llama-3.3-70b-versatile",
                    messages: [
                        { role: "system", content: instructions },
                        ...safeHistory,
                        { role: "user", content: safeMessage }
                    ],
                    temperature: 0.7,
                    max_tokens: 1500
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            console.error("Groq API error:", data);
            return res.status(response.status).json({
                error: data.error?.message || "AI service request failed."
            });
        }

        const reply = data.choices?.[0]?.message?.content?.trim();

        if (!reply) {
            return res.status(502).json({
                error: "The AI returned an empty response."
            });
        }

        res.json({ reply });

    } catch (error) {
        console.error("NOVA error:", error);
        res.status(500).json({
            error: "Unable to connect to NOVA AI. Please try again."
        });
    }
});

app.listen(PORT, "0.0.0.0", () => {
    console.log(`NOVA AI running on port ${PORT}`);
});
