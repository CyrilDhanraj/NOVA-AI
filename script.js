
const $ = (id) => document.getElementById(id);

const welcomeScreen = $("welcomeScreen");
const app = $("app");
const userNameInput = $("userName");
const messagesArea = $("messages");
const messageInput = $("messageInput");
const hero = $("hero");

const API_URL = "https://nova-ai-frvz.onrender.com/api/chat";

let userName = localStorage.getItem("nova_name") || "";
let chatHistory = JSON.parse(localStorage.getItem("nova_history") || "[]");
let memories = JSON.parse(localStorage.getItem("nova_memories") || "[]");
let isLoading = false;

function saveData() {
    localStorage.setItem("nova_name", userName);
    localStorage.setItem("nova_history", JSON.stringify(chatHistory));
    localStorage.setItem("nova_memories", JSON.stringify(memories));
}

function getGreeting() {
    const hour = new Date().getHours();

    if (hour >= 5 && hour < 12) return "Good morning";
    if (hour >= 12 && hour < 17) return "Good afternoon";
    if (hour >= 17 && hour < 21) return "Good evening";
    return "Good night";
}

function enterNOVA() {
    const enteredName = userNameInput.value.trim();

    if (!enteredName) {
        userNameInput.focus();
        userNameInput.placeholder = "Please enter your name first!";
        return;
    }

    userName = enteredName;
    saveData();
    showApp();
}

function showApp() {
    welcomeScreen.classList.add("hidden");
    app.classList.remove("hidden");

    $("greeting").textContent = `${getGreeting()}, ${userName}!`;

    renderHistory();

    if (chatHistory.length === 0) {
        hero.classList.remove("hidden");
    } else {
        hero.classList.add("hidden");
    }
}

function createMessage(role, content, save = true) {
    hero.classList.add("hidden");

    const wrapper = document.createElement("div");
    wrapper.className = `message ${role}`;

    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = role === "user" ? "☺" : "✦";

    const bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.textContent = content;

    wrapper.append(avatar, bubble);
    messagesArea.appendChild(wrapper);

    $("chatScroll").scrollTop = $("chatScroll").scrollHeight;

    if (save) {
        chatHistory.push({ role, content });
        saveData();
    }

    return wrapper;
}

function renderHistory() {
    messagesArea.replaceChildren();

    chatHistory.forEach(message => {
        createMessage(message.role, message.content, false);
    });

    if (chatHistory.length > 0) {
        hero.classList.add("hidden");
    }
}

function showTyping() {
    const wrapper = document.createElement("div");
    wrapper.className = "message assistant";
    wrapper.id = "typingIndicator";

    wrapper.innerHTML = `
        <div class="avatar">✦</div>
        <div class="bubble">
            <div class="typing"><i></i><i></i><i></i></div>
        </div>
    `;

    messagesArea.appendChild(wrapper);
    $("chatScroll").scrollTop = $("chatScroll").scrollHeight;
}

function removeTyping() {
    $("typingIndicator")?.remove();
}

async function sendMessage() {
    const text = messageInput.value.trim();

    if (!text || isLoading) return;

    isLoading = true;
    $("sendButton").disabled = true;

    messageInput.value = "";
    messageInput.style.height = "auto";

    createMessage("user", text);
    showTyping();

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: userName,
                message: text,
                history: chatHistory.slice(-20),
                memories
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Something went wrong.");
        }

        removeTyping();
        createMessage("assistant", data.reply);

    } catch (error) {
        removeTyping();

        createMessage(
            "assistant",
            `I'm sorry, ${userName}. I couldn't connect right now. ${error.message}`
        );

    } finally {
        isLoading = false;
        $("sendButton").disabled = false;
        messageInput.focus();
    }
}

// NAME ENTRY
$("enterButton").addEventListener("click", enterNOVA);

userNameInput.addEventListener("keydown", event => {
    if (event.key === "Enter") enterNOVA();
});

// CHAT
$("sendButton").addEventListener("click", sendMessage);

messageInput.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
});

messageInput.addEventListener("input", () => {
    messageInput.style.height = "auto";
    messageInput.style.height =
        Math.min(messageInput.scrollHeight, 130) + "px";
});

// SUGGESTED QUESTIONS
document.querySelectorAll(".suggestion").forEach(button => {
    button.addEventListener("click", () => {
        messageInput.value = button.dataset.prompt;
        sendMessage();
    });
});

// NEW CHAT
$("newChatButton").addEventListener("click", () => {
    chatHistory = [];
    saveData();
    messagesArea.replaceChildren();
    hero.classList.remove("hidden");
});

// CLEAR CHAT
$("clearButton").addEventListener("click", () => {
    if (!confirm("Clear this conversation?")) return;

    chatHistory = [];
    saveData();
    messagesArea.replaceChildren();
    hero.classList.remove("hidden");
});

// CHANGE NAME
$("changeNameButton").addEventListener("click", () => {
    welcomeScreen.classList.remove("hidden");
    app.classList.add("hidden");
    userNameInput.value = userName;
    userNameInput.focus();
});

// MEMORY
function renderMemories() {
    const list = $("memoryList");
    list.replaceChildren();

    if (memories.length === 0) {
        const empty = document.createElement("p");
        empty.textContent =
            "Your memory space is empty. Add something you'd like NOVA to remember.";
        list.appendChild(empty);
        return;
    }

    memories.forEach((memory, index) => {
        const item = document.createElement("div");
        item.className = "memory-item";

        const content = document.createElement("span");
        content.textContent = memory;

        const remove = document.createElement("button");
        remove.textContent = "Remove";

        remove.addEventListener("click", () => {
            memories.splice(index, 1);
            saveData();
            renderMemories();
        });

        item.append(content, remove);
        list.appendChild(item);
    });
}

$("memoryButton").addEventListener("click", () => {
    renderMemories();
    $("memoryModal").classList.remove("hidden");
});

$("closeMemory").addEventListener("click", () => {
    $("memoryModal").classList.add("hidden");
});

$("addMemoryButton").addEventListener("click", () => {
    const memory = prompt("What would you like NOVA to remember?");

    if (memory && memory.trim()) {
        memories.push(memory.trim());
        saveData();
        renderMemories();
    }
});

// HISTORY
$("historyButton").addEventListener("click", () => {
    renderHistory();
    $("chatScroll").scrollTop = $("chatScroll").scrollHeight;
});

// DECORATIVE STARS
const stars = $("stars");

for (let i = 0; i < 30; i++) {
    const star = document.createElement("span");

    star.textContent = "✦";
    star.style.position = "absolute";
    star.style.left = Math.random() * 100 + "%";
    star.style.top = Math.random() * 100 + "%";
    star.style.color = "#ffffff";
    star.style.opacity = Math.random() * 0.5;
    star.style.fontSize = Math.random() * 10 + 5 + "px";

    stars.appendChild(star);
}

// START
if (userName) {
    showApp();
} else {
    welcomeScreen.classList.remove("hidden");
    app.classList.add("hidden");
}
