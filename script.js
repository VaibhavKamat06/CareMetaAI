// 🌍 Global State
let currentLanguage = "en";
let chats = [];
let currentChat = [];

const messages = document.getElementById("messages");

// 📊 Chart
let stressChart;


// 💬 Add message to UI
function addMessage(text, sender) {
  const msg = document.createElement("div");
  msg.classList.add("message", sender);
  msg.innerText = text;
  messages.appendChild(msg);
  messages.scrollTop = messages.scrollHeight;
}


// 💾 Save message (with stress)
function saveToChat(text, sender, stress = 0) {
  currentChat.push({ text, sender, stress });
}


// 🌐 Translate Text
async function translateText(text) {
  if (currentLanguage === "en") return text;

  try {
    const res = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|${currentLanguage}`
    );
    const data = await res.json();
    return data.responseData.translatedText;
  } catch (error) {
    console.error("Translation error:", error);
    return text;
  }
}


// 📤 Send Message (UPDATED: no auto chart)
async function sendMessage() {
  const input = document.getElementById("input");
  const text = input.value.trim();

  if (text === "") return;

  input.value = "";

  try {
    const res = await fetch("http://localhost:3000/ai", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ message: text })
    });

    const data = await res.json();

    const reply = data.reply;
    const stress = data.stress || 0;

    // ✅ Save user message WITH stress
    addMessage(text, "user");
    saveToChat(text, "user", stress);

    const translatedReply = await translateText(reply);

    setTimeout(() => {
      addMessage(translatedReply, "bot");
      saveToChat(translatedReply, "bot", stress);
    }, 600);

  } catch (error) {
    console.error("Error:", error);
    addMessage("Something went wrong. I'm still here 💙", "bot");
  }
}


// 📊 Render Stress Chart (only when needed)
function renderStressChart() {
  const canvas = document.getElementById("stressChart");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");

  const stressData = currentChat
    .filter(msg => msg.sender === "user")
    .map(msg => msg.stress || 0);

  const labels = stressData.map((_, i) => `Msg ${i + 1}`);

  if (stressChart) {
    stressChart.destroy();
  }

  stressChart = new Chart(ctx, {
    type: "line",
    data: {
      labels: labels,
      datasets: [{
        label: "Stress Level",
        data: stressData,
        fill: false,
        tension: 0.3
      }]
    },
    options: {
      responsive: true,
      scales: {
        y: {
          min: 0,
          max: 100
        }
      }
    }
  });
}


// 📊 Show/Hide Insights (NEW FEATURE)
function showInsights() {
  const panel = document.getElementById("insightPanel");

  if (!panel) return;

  if (panel.style.display === "none" || panel.style.display === "") {
    panel.style.display = "block";
    renderStressChart(); // load chart only when opened
  } else {
    panel.style.display = "none";
  }
}


// 🧾 Sidebar Toggle
function toggleSidebar() {
  const sidebar = document.querySelector(".sidebar");
  const overlay = document.getElementById("overlay");

  sidebar.classList.toggle("active");
  overlay.classList.toggle("active");
}


// ❌ Close sidebar/settings on outside click
document.addEventListener("click", function (e) {
  const sidebar = document.querySelector(".sidebar");
  const menu = document.querySelector(".menu-icon");
  const overlay = document.getElementById("overlay");

  const settings = document.getElementById("settingsPanel");
  const settingsBtn = document.querySelector(".settings");

  if (
    sidebar &&
    !sidebar.contains(e.target) &&
    menu &&
    !menu.contains(e.target)
  ) {
    sidebar.classList.remove("active");
    overlay.classList.remove("active");
  }

  if (
    settings &&
    !settings.contains(e.target) &&
    settingsBtn &&
    !settingsBtn.contains(e.target)
  ) {
    settings.classList.remove("active");
  }
});


// ➕ New Chat
function newChat() {
  if (currentChat.length > 0) {
    chats.push([...currentChat]);
    saveChatsToServer();
  }

  currentChat = [];
  messages.innerHTML = "";

  if (stressChart) stressChart.destroy();

  renderChats();
}


// 💾 Save chats
async function saveChatsToServer() {
  try {
    await fetch("http://localhost:3000/chats", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(chats)
    });
  } catch (err) {
    console.error("Save error:", err);
  }
}


// 📥 Load chats
async function loadChatsFromServer() {
  try {
    const res = await fetch("http://localhost:3000/chats");
    chats = await res.json();
    renderChats();
  } catch (err) {
    console.error("Load error:", err);
  }
}


// 📜 Render chat list
function renderChats() {
  const chatList = document.getElementById("chatList");
  if (!chatList) return;

  chatList.innerHTML = "";

  chats.forEach((chat, index) => {
    const item = document.createElement("div");
    item.classList.add("chat-item");

    item.innerText = chat[0]?.text.slice(0, 25) || "New Chat";
    item.onclick = () => loadChat(index);

    chatList.appendChild(item);
  });
}


// 📂 Load Chat (UPDATED: no auto chart)
function loadChat(index) {
  messages.innerHTML = "";
  currentChat = chats[index];

  currentChat.forEach(msg => {
    addMessage(msg.text, msg.sender);
  });

  // ❌ removed renderStressChart()
}


// 🔍 Search Chats
function searchChats() {
  const query = document.getElementById("search").value.toLowerCase();
  const items = document.querySelectorAll(".chat-item");

  items.forEach(item => {
    item.style.display = item.innerText.toLowerCase().includes(query)
      ? "block"
      : "none";
  });
}


// ⚙️ Toggle Settings
function toggleSettings() {
  const panel = document.getElementById("settingsPanel");
  panel.classList.toggle("active");
}


// 🌍 Change Language
function changeLanguage() {
  const select = document.getElementById("languageSelect");
  currentLanguage = select.value;

  const input = document.getElementById("input");

  if (currentLanguage === "hi") {
    input.placeholder = "आप कैसा महसूस कर रहे हैं?";
  } else if (currentLanguage === "kn") {
    input.placeholder = "ನೀವು ಹೇಗಿದ್ದೀರಿ?";
  } else if (currentLanguage === "ta") {
    input.placeholder = "நீங்கள் எப்படி உணர்கிறீர்கள்?";
  } else {
    input.placeholder = "How are you feeling today?";
  }
}


// 🎤 Voice Input
function startVoice() {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    alert("Voice recognition not supported in this browser");
    return;
  }

  const recognition = new SpeechRecognition();

  const langMap = {
    en: "en-US",
    hi: "hi-IN",
    kn: "kn-IN",
    ta: "ta-IN"
  };

  recognition.lang = langMap[currentLanguage] || "en-US";
  recognition.interimResults = false;

  const input = document.getElementById("input");

  input.placeholder = "🎤 Listening...";

  recognition.start();

  recognition.onstart = () => {
    console.log("🎤 Voice started");
  };

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    console.log("You said:", transcript);

    input.value = transcript;
    sendMessage();
  };

  recognition.onerror = (event) => {
    console.error("❌ Voice error:", event.error);

    if (event.error === "not-allowed") {
      alert("Microphone permission denied");
    } else if (event.error === "no-speech") {
      alert("No speech detected");
    } else {
      alert("Voice error: " + event.error);
    }

    input.placeholder = "Try again...";
  };

  recognition.onend = () => {
    input.placeholder = "How was your day?";
    console.log("🎤 Voice ended");
  };
}



// 🚀 Initialize
loadChatsFromServer();