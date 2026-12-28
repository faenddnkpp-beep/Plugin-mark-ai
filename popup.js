const chatEl = document.getElementById("chat");
const formEl = document.getElementById("form");
const msgEl = document.getElementById("message");
const urlEl = document.getElementById("workerUrl");
const keyEl = document.getElementById("apiKey");

chrome.storage.local.get(["mark_worker_url", "mark_api_key"], (data) => {
  urlEl.value = data.mark_worker_url || "";
  keyEl.value = data.mark_api_key || "";
});

const history = [];

function appendLine(label, text, isUser = false) {
  const div = document.createElement("div");
  div.className = "msg";
  if (isUser) {
    const strong = document.createElement("span");
    strong.className = "user";
    strong.textContent = label + ": ";
    div.appendChild(strong);
    div.appendChild(document.createTextNode(text));
  } else {
    div.textContent = `${label}: ${text}`;
  }
  chatEl.appendChild(div);
  chatEl.scrollTop = chatEl.scrollHeight;
}

formEl.addEventListener("submit", async (e) => {
  e.preventDefault();
  const baseUrl = urlEl.value.trim().replace(/\/+$/, "");
  const apiKey = keyEl.value.trim();
  const message = msgEl.value.trim();
  if (!baseUrl || !apiKey || !message) return;

  chrome.storage.local.set({ mark_worker_url: baseUrl, mark_api_key: apiKey });

  appendLine("You", message, true);
  msgEl.value = "";

  try {
    const res = await fetch(`${baseUrl}/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({ message, history })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      appendLine("Error", data.error || `HTTP ${res.status}`);
      return;
    }
    history.push({ role: "user", content: message });
    history.push({ role: "assistant", content: data.reply });
    if (history.length > 12) history.splice(0, history.length - 12);

    appendLine("Mark AI", data.reply);
  } catch {
    appendLine("Error", "Network error reaching the Worker.");
  }
});
