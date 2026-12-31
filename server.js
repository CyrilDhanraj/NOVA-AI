
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// CORS configuration
// Allows the desktop HTML file and other frontend pages
// to communicate with the Render backend.
app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader(
        "Access-Control-Allow-Methods",
        "GET, POST, OPTIONS"
    );
    res.setHeader(
        "Access-Control-Allow-Headers",
        "Content-Type"
    );

    if (req.method === "OPTIONS") {
        return res.sendStatus(204);
    }

    next();
});

// Middleware
app.use(express.json({ limit: "100kb" }));
app.use(express.static(path.join(__dirname, "public")));

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        status: "NOVA AI is online"
    });
});

// NOVA AI CHAT API
app.post("/api/chat", async (req, res) => {
    try {
        const {
            name,
            message,
            history = [],
            memories = []
        } = req.body;

        // Check API key
        if (!process.env.GROQ_API_KEY) {
            return res.status(500).json({
                error: "AI service is not configured."
            });
        }

        // Validate message
        if (
            typeof message !== "string" ||
            !message.trim()
        ) {
            return res.status(400).json({
                error: "Please enter a message."
            });
        }

        const safeName = String(name || "friend").slice(0, 35);
        const safeMessage = message.trim().slice(0, 12000);

        // Process chat history
        const safeHistory = Array.isArray(history)
            ? history.slice(-20).map(item => ({
                role:
                    item.role === "assistant"
                        ? "assistant"
                        : "user",
                content: String(item.content || "").slice(0, 4000)
            }))
            : [];

        // Process saved memories
        const safeMemories = Array.isArray(memories)
            ? memories.slice(0, 30).map(item =>
                String(item).slice(0, 500)
            )
            : [];

        // NOVA AI personality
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
${
    safeMemories.length
        ? safeMemories.map((m, i) => `${i + 1}. ${m}`).join("\n")
        : "No saved memories."
}

Use these memories when relevant.
`;

        // Connect to Groq AI
        const response = await fetch(
            "https://api.groq.com/openai/v1/chat/completions",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization":
                        `Bearer ${process.env.GROQ_API_KEY}`
                },

                body: JSON.stringify({
                    model: "openai/gpt-oss-120b",

                    messages: [
                        {
                            role: "system",
                            content: instructions
                        },
                        ...safeHistory,
                        {
                            role: "user",
                            content: safeMessage
                        }
                    ],

                    temperature: 0.7,
                    max_tokens: 1500
                })
            }
        );

        const data = await response.json();

        // Handle Groq errors
        if (!response.ok) {
            console.error("Groq API error:", data);

            return res.status(response.status).json({
                error:
                    data.error?.message ||
                    "AI service request failed."
            });
        }

        // Get AI reply
        const reply =
            data.choices?.[0]?.message?.content?.trim();

        if (!reply) {
            return res.status(502).json({
                error: "The AI returned an empty response."
            });
        }

        res.json({
            reply: reply
        });

    } catch (error) {
        console.error("NOVA error:", error);

        res.status(500).json({
            error: "Unable to connect to NOVA AI. Please try again."
        });
    }
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
    console.log(`NOVA AI running on port ${PORT}`);
});
