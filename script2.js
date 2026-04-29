async function loadChatsFromServer() {
  const res = await fetch("http://localhost:3000/chats");
  chats = await res.json();
  renderChats();
}

async function saveChatsToServer() {
  await fetch("http://localhost:3000/chats", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(chats)
  });
}

async function newChat() {
  if (currentChat.length > 0) {
    chats.push([...currentChat]);
    await saveChatsToServer();   // 🔥 backend save
  }

  currentChat = [];
  messages.innerHTML = "";

  renderChats();
}