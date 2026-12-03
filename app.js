
"use strict";

// JARVIS arayüz elemanları
const chat = document.getElementById("chat");
const userInput = document.getElementById("userInput");
const sendButton = document.getElementById("sendButton");
const micButton = document.getElementById("micButton");
const stopButton = document.getElementById("stopButton");
const clearButton = document.getElementById("clearButton");
const state = document.getElementById("state");
const orb = document.getElementById("orb");
const voiceSelect = document.getElementById("voiceSelect");
const connectionStatus = document.getElementById("connectionStatus");

// Cloudflare Worker API adresi
const API_URL = "https://jarvis-api.zeydal-dev.workers.dev/api/chat";

let recognition = null;
let isListening = false;
let voices = [];

// Gemini konuşma geçmişi
let conversationHistory = [];

// Durum güncelleme
function setState(message, mode = "") {
  state.textContent = message;
  orb.classList.remove("listening", "speaking");

  if (mode) {
    orb.classList.add(mode);
  }
}

// Mesaj ekleme
function addMessage(message, sender = "jarvis") {
  const wrapper = document.createElement("div");
  wrapper.className = `message ${sender}`;

  const label = document.createElement("div");
  label.className = "message-label";
  label.textContent = sender === "user" ? "SEN" : "JARVIS";

  const content = document.createElement("div");
  content.textContent = message;

  wrapper.append(label, content);
  chat.appendChild(wrapper);
  chat.scrollTop = chat.scrollHeight;
}

// Sesleri yükleme
function loadVoices() {
  voices = window.speechSynthesis
    ? window.speechSynthesis.getVoices()
    : [];

  voiceSelect.innerHTML = "";

  const turkishVoices = voices.filter(voice =>
    voice.lang.toLowerCase().startsWith("tr")
  );

  const availableVoices = turkishVoices.length
    ? turkishVoices
    : voices;

  availableVoices.forEach((voice, index) => {
    const option = document.createElement("option");
    option.value = voice.name;
    option.textContent = `${voice.name} (${voice.lang})`;
    voiceSelect.appendChild(option);

    if (index === 0) {
      voiceSelect.value = voice.name;
    }
  });
}

if ("speechSynthesis" in window) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

// Sesli cevap
function speak(message) {
  if (!("speechSynthesis" in window)) {
    setState("Sesli yanıt desteklenmiyor");
    return;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(message);
  utterance.lang = "tr-TR";
  utterance.rate = 1;
  utterance.pitch = 0.9;

  const selectedVoice = voices.find(
    voice => voice.name === voiceSelect.value
  );

  if (selectedVoice) {
    utterance.voice = selectedVoice;
  }

  utterance.onstart = () => {
    setState("Konuşuyorum...", "speaking");
  };

  utterance.onend = () => {
    setState("Hazırım");
  };

  utterance.onerror = () => {
    setState("Sesli yanıt tamamlanamadı");
  };

  window.speechSynthesis.speak(utterance);
}

// Yerel cevap
function reply(message) {
  addMessage(message, "jarvis");
  speak(message);
}

// Gemini API bağlantısı
async function askGemini(message) {
  setState("Yapay zekâ düşünüyor...");

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: message,
        history: conversationHistory.slice(-10)
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "API bağlantı hatası");
    }

    if (!data.reply) {
      throw new Error("Yapay zekâ cevap döndürmedi.");
    }

    const answer = data.reply.trim();

    // Konuşma geçmişini güncelle
    conversationHistory.push(
      { role: "user", text: message },
      { role: "model", text: answer }
    );

    conversationHistory = conversationHistory.slice(-10);

    reply(answer);

  } catch (error) {
    console.error("JARVIS API hatası:", error);

    reply(
      "Şu anda yapay zekâ sunucusuna ulaşamıyorum. " +
      "İnternet bağlantısını veya API ayarlarını kontrol edebilir misiniz?"
    );
  }
}

// Komutları işleme
async function processCommand(command) {
  const text = command.toLocaleLowerCase("tr-TR").trim();

  if (!text) return;

  addMessage(command, "user");

  // Konuşmayı durdur
  if (
    text.includes("sus") ||
    text.includes("sesini kes") ||
    text.includes("konuşmayı durdur")
  ) {
    window.speechSynthesis.cancel();
    setState("Konuşma durduruldu");
    addMessage("Tamam, konuşmayı durdurdum.", "jarvis");
    return;
  }

  // Telefon kilidi
  if (
    text.includes("telefonu kilitle") ||
    text.includes("ekranı kilitle") ||
    text.includes("telefon ekranını kilitle") ||
    text.includes("telefonu kapat") ||
    text.includes("ekranı kapat")
  ) {
    reply(
      "Bu web sürümünde telefon ekranını kilitleyemiyorum. " +
      "Android uygulaması sürümünde gerekli sistem izinleriyle bu özelliği geliştirebiliriz."
    );
    return;
  }

  // Selamlama
  if (
    text.includes("merhaba") ||
    text.includes("selam") ||
    text.includes("günaydın")
  ) {
    reply("Merhaba. JARVIS hizmetinizde. Size nasıl yardımcı olabilirim?");
    return;
  }

  // Kimlik
  if (text.includes("kimsin") || text.includes("adın ne")) {
    reply("Ben JARVIS. Kişisel dijital asistanınızım.");
    return;
  }

  // Nasılsın
  if (text.includes("nasılsın")) {
    reply("Teşekkür ederim. Sistemlerim çalışmaya hazır. Siz nasılsınız?");
    return;
  }

  // Saat
  if (text.includes("saat kaç") || text.includes("saati söyle")) {
    const time = new Date().toLocaleTimeString("tr-TR", {
      hour: "2-digit",
      minute: "2-digit"
    });

    reply(`Şu an saat ${time}.`);
    return;
  }

  // Tarih
  if (
    text.includes("bugünün tarihi") ||
    text.includes("tarih ne")
  ) {
    const date = new Date().toLocaleDateString("tr-TR", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });

    reply(`Bugünün tarihi ${date}.`);
    return;
  }

  // İnternet siteleri
  if (text.includes("youtube")) {
    reply("YouTube'u açıyorum.");
    window.open("https://www.youtube.com", "_blank", "noopener");
    return;
  }

  if (text.includes("google")) {
    reply("Google'ı açıyorum.");
    window.open("https://www.google.com", "_blank", "noopener");
    return;
  }

  if (text.includes("github")) {
    reply("GitHub'ı açıyorum.");
    window.open("https://github.com", "_blank", "noopener");
    return;
  }

  // Yardım
  if (
    text.includes("yardım") ||
    text.includes("neler yapabilirsin")
  ) {
    reply(
      "Saat ve tarih söyleyebilir, internet sitelerini açabilir, " +
      "sesli komutlarınızı dinleyebilir ve artık yapay zekâ desteğiyle " +
      "genel sorularınızı cevaplayabilirim."
    );
    return;
  }

  // Teşekkür
  if (
    text.includes("teşekkür") ||
    text.includes("sağ ol")
  ) {
    reply("Rica ederim. Yardımcı olmak benim görevim.");
    return;
  }

  // Tanımlanmayan soruları Gemini'ye gönder
  await askGemini(command);
}

// Yazılı mesaj gönderme
function sendMessage() {
  const message = userInput.value.trim();

  if (!message) return;

  userInput.value = "";
  processCommand(message);
}

sendButton.addEventListener("click", sendMessage);

userInput.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    sendMessage();
  }
});

// Ses tanıma
const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = "tr-TR";
  recognition.continuous = false;
  recognition.interimResults = false;

  recognition.onstart = () => {
    isListening = true;
    setState("Sizi dinliyorum...", "listening");
  };

  recognition.onresult = event => {
    const transcript = event.results[0][0].transcript;
    processCommand(transcript);
  };

  recognition.onerror = event => {
    if (event.error === "not-allowed") {
      setState("Mikrofon izni gerekli");
      addMessage("Mikrofon izni vermeniz gerekiyor.", "jarvis");
    } else {
      setState("Ses tanıma hatası: " + event.error);
    }
  };

  recognition.onend = () => {
    isListening = false;
    if (state.textContent === "Sizi dinliyorum...") {
      setState("Hazırım");
    }
  };
} else {
  micButton.disabled = true;
  setState("Tarayıcınız ses tanımayı desteklemiyor");
}

// Mikrofon düğmesi
micButton.addEventListener("click", () => {
  if (!recognition) {
    addMessage("Bu tarayıcı ses tanımayı desteklemiyor.", "jarvis");
    return;
  }

  if (isListening) {
    recognition.stop();
    return;
  }

  try {
    recognition.start();
  } catch (error) {
    setState("Mikrofon başlatılamadı");
  }
});

// Konuşmayı durdur
stopButton.addEventListener("click", () => {
  window.speechSynthesis?.cancel();

  if (recognition && isListening) {
    recognition.stop();
  }

  setState("Konuşma durduruldu");
});

// Sohbeti temizle
clearButton.addEventListener("click", () => {
  chat.innerHTML = "";
  conversationHistory = [];

  window.speechSynthesis?.cancel();

  setState("Sohbet temizlendi");
});

// Hızlı komutlar
document.querySelectorAll("[data-command]").forEach(button => {
  button.addEventListener("click", () => {
    processCommand(button.dataset.command);
  });
});

// Başlangıç
connectionStatus.textContent = "API bağlantısı hazır";
setState("Hazırım");

addMessage(
  "Merhaba. Ben JARVIS. Artık yapay zekâ desteğiyle de sorularınızı cevaplayabilirim.",
  "jarvis"
);
