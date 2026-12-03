"use strict";

// JARVIS temel elemanları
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

let recognition = null;
let isListening = false;
let voices = [];

// Durum güncelleme
function setState(message, mode = "") {
  state.textContent = message;
  orb.classList.remove("listening", "speaking");

  if (mode) {
    orb.classList.add(mode);
  }
}

// Sohbete mesaj ekleme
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

// Türkçe sesleri yükleme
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

// JARVIS'in konuşması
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

  utterance.onstart = () => setState("Konuşuyorum...", "speaking");

  utterance.onend = () => setState("Hazırım");

  utterance.onerror = () => setState("Sesli yanıt tamamlanamadı");

  window.speechSynthesis.speak(utterance);
}

// Yanıt verme
function reply(message) {
  addMessage(message, "jarvis");
  speak(message);
}

// Komutları işleme
function processCommand(command) {
  const text = command.toLocaleLowerCase("tr-TR").trim();

  if (!text) return;

  addMessage(command, "user");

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

  if (
    text.includes("telefonu kilitle") ||
    text.includes("ekranı kilitle") ||
    text.includes("telefon ekranını kilitle") ||
    text.includes("telefonu kapat") ||
    text.includes("ekranı kapat")
  ) {
    reply(
      "Bu web sürümünde telefon ekranını kilitleme yetkim bulunmuyor. " +
      "Android uygulaması sürümünde bu özelliği uygun sistem izinleriyle geliştirebiliriz."
    );
    return;
  }

  if (
    text.includes("merhaba") ||
    text.includes("selam") ||
    text.includes("günaydın")
  ) {
    reply("Merhaba. JARVIS hizmetinizde. Size nasıl yardımcı olabilirim?");
    return;
  }

  if (text.includes("kimsin") || text.includes("adın ne")) {
    reply("Ben JARVIS. Kişisel dijital asistanınızım.");
    return;
  }

  if (text.includes("nasılsın")) {
    reply("Teşekkür ederim. Sistemlerim çalışmaya hazır. Siz nasılsınız?");
    return;
  }

  if (text.includes("saat kaç") || text.includes("saati söyle")) {
    const time = new Date().toLocaleTimeString("tr-TR", {
      hour: "2-digit",
      minute: "2-digit"
    });

    reply(`Şu an saat ${time}.`);
    return;
  }

  if (text.includes("bugünün tarihi") || text.includes("tarih ne")) {
    const date = new Date().toLocaleDateString("tr-TR", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });

    reply(`Bugünün tarihi ${date}.`);
    return;
  }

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

  if (
    text.includes("yardım") ||
    text.includes("neler yapabilirsin")
  ) {
    reply(
      "Şimdilik saat ve tarih söyleyebilir, YouTube, Google ve GitHub açabilir, " +
      "sizinle temel sohbet edebilir ve sesli komutlarınızı dinleyebilirim."
    );
    return;
  }

  if (
    text.includes("teşekkür") ||
    text.includes("sağ ol")
  ) {
    reply("Rica ederim. Yardımcı olmak benim görevim.");
    return;
  }

  reply(
    "Bu komutu henüz öğrenmedim. Zamanla yeni özellikler ekleyerek beni geliştirebiliriz."
  );
}

// Yazılı komut gönderme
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

// Ses tanıma sistemini hazırlama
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
    setState("Hazırım");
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
  window.speechSynthesis?.cancel();
  setState("Sohbet temizlendi");
});

// Hızlı komut düğmeleri
document.querySelectorAll("[data-command]").forEach(button => {
  button.addEventListener("click", () => {
    processCommand(button.dataset.command);
  });
});

// Başlangıç
connectionStatus.textContent = "Sistem hazır";
setState("Hazırım");
addMessage(
  "Merhaba. Ben JARVIS. Komutlarınızı yazabilir veya mikrofon düğmesine basarak konuşabilirsiniz.",
  "jarvis"
);
