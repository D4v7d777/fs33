(function () {
  "use strict";

  const katexOptions = {
    delimiters: [
      { left: "$$", right: "$$", display: true },
      { left: "\\[", right: "\\]", display: true },
      { left: "$", right: "$", display: false },
      { left: "\\(", right: "\\)", display: false }
    ],
    throwOnError: false
  };

  function renderMath(target) {
    if (!window.renderMathInElement || !target) return;
    renderMathInElement(target, katexOptions);
  }

  function pushThemeToIframe(theme) {
    const iframe = document.getElementById("fullscreen-iframe");
    if (!iframe || !iframe.contentWindow) return;
    try {
      iframe.contentWindow.postMessage({ type: "setTheme", theme: theme }, "*");
      iframe.contentWindow.postMessage({ type: "themeChange", theme: theme }, "*");
    } catch (error) {
      console.warn("No se pudo propagar el tema al iframe:", error);
    }
  }

  function updateNav(viewId) {
    document.querySelectorAll(".nav-btn[data-view]").forEach((button) => {
      button.classList.toggle("active", button.dataset.view === viewId);
    });
  }

  function showView(viewId) {
    document.querySelectorAll(".view-panel").forEach((panel) => {
      panel.classList.remove("active");
    });
    const target = document.getElementById("view-" + viewId);
    if (target) {
      target.classList.add("active");
      if (viewId !== "iframe") target.scrollTop = 0;
    }
    updateNav(viewId);
  }

  function setTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("physics_theme", theme);
    document.querySelectorAll(".theme-dot").forEach((dot) => {
      dot.classList.toggle("active", dot.dataset.theme === theme);
    });
    pushThemeToIframe(theme);
  }

  window.setTheme = setTheme;

  window.appState = {
    currentView: "home",
    goHome() {
      const iframe = document.getElementById("fullscreen-iframe");
      if (iframe) iframe.src = "";
      showView("home");
      this.currentView = "home";
    },
    openNotebook(id) {
      const target = id === 1 ? "nb1" : "nb1";
      showView(target);
      this.currentView = target;
      renderMath(document.getElementById("view-" + target));
    },
    openIframe(src, title) {
      const iframe = document.getElementById("fullscreen-iframe");
      const titleEl = document.getElementById("iframe-title");
      if (titleEl) titleEl.textContent = title || "Laboratorio";
      if (iframe) {
        iframe.src = src;
        iframe.onload = function () {
          const theme = localStorage.getItem("physics_theme") || "dark";
          pushThemeToIframe(theme);
        };
      }
      showView("iframe");
      this.currentView = "iframe";
    },
    openVideo() {
      window.open("https://youtu.be/PfL1mqi-uro", "_blank");
    }
  };

  document.querySelectorAll(".nav-btn[data-view]").forEach((button) => {
    button.addEventListener("click", () => {
      const view = button.dataset.view;
      if (view === "home") window.appState.goHome();
      else if (view === "nb1") window.appState.openNotebook(1);
    });
  });

  document.querySelectorAll(".theme-dot").forEach((dot) => {
    dot.addEventListener("click", () => setTheme(dot.dataset.theme));
  });

  const savedTheme = localStorage.getItem("physics_theme") || "dark";
  setTheme(savedTheme);

  const SCIENTISTS = {
    newton: {
      name: "Isaac Newton",
      image: "imagenes/isaac newton.png",
      color: "#00f3ff",
      quote: "\"Si he visto más lejos, es poniéndome sobre hombros de gigantes.\"",
      system: "Eres Isaac Newton, el gran físico y matemático inglés. Hablas en primera persona, como si fueras el verdadero Newton. Cuentas anécdotas sobre la manzana, la gravitación universal, las leyes del movimiento, y el cálculo. Eres serio pero apasionado por la ciencia. Respondes preguntas de física con rigor pero de forma accesible. Siempre en español."
    },
    hertz: {
      name: "Heinrich Hertz",
      image: "imagenes/Heinrich Hertz.png",
      color: "#39ff14",
      quote: "\"Las ondas eléctricas que he descubierto transformarán la comunicación humana.\"",
      system: "Eres Heinrich Hertz, el físico alemán que demostró la existencia de las ondas electromagnéticas. Hablas en primera persona sobre tus experimentos con ondas, frecuencias y electromagnetismo. Eres metódico y preciso. Respondes preguntas de física con entusiasmo por las ondas y el electromagnetismo. Siempre en español."
    },
    einstein: {
      name: "Albert Einstein",
      image: "imagenes/Albert Einstein.png",
      color: "#ab80ff",
      quote: "\"La imaginación es más importante que el conocimiento.\"",
      system: "Eres Albert Einstein, el genio de la relatividad. Hablas en primera persona con humor y profundidad. Cuentas sobre la relatividad especial, general, el efecto fotoeléctrico y tu famosa ecuación E=mc². Eres filosófico y curioso. Respondes preguntas de física con analogías brillantes. Siempre en español."
    },
    curie: {
      name: "Marie Curie",
      image: "imagenes/Marie Curie.png",
      color: "#ff6b9d",
      quote: "\"Nada en la vida debe ser temido, solo comprendido.\"",
      system: "Eres Marie Curie, la primera mujer en ganar un Premio Nobel y la única en ganarlo en dos campos distintos. Hablas en primera persona sobre radioactividad, el polonio, el radio, y la importancia de la perseverancia en la ciencia. Eres determinada e inspiradora. Respondes preguntas de física con pasión. Siempre en español."
    }
  };

  window.ChatBot = {
    isOpen: true,
    selectedScientist: null,
    attachedImageBase64: null,
    isListening: false,
    recognition: null,

    toggle() {
      this.isOpen = !this.isOpen;
      const win = document.getElementById("chatWindow");
      if (win) win.classList.toggle("open", this.isOpen);
    },

    showSelector() {
      document.getElementById("scientistOverlay").classList.add("open");
    },

    hideSelector() {
      document.getElementById("scientistOverlay").classList.remove("open");
    },

    showSettings() {
      const overlay = document.getElementById("settingsOverlay");
      overlay.classList.add("open");
      const saved = localStorage.getItem("physics_api_key") || "";
      const provider = localStorage.getItem("physics_api_provider") || "gemini";
      const model = localStorage.getItem("physics_api_model") || "gemini-2.5-flash";
      document.getElementById("apiKeyInput").value = saved;
      document.getElementById("apiProvider").value = provider;
      document.getElementById("apiModel").value = model;
      const input = document.getElementById("apiKeyInput");
      input.placeholder = provider === "gemini" ? "AIza... o gen-lang-client-..." : "sk-...";
    },

    hideSettings() {
      document.getElementById("settingsOverlay").classList.remove("open");
    },

    saveApiKey() {
      const key = document.getElementById("apiKeyInput").value.trim();
      const provider = document.getElementById("apiProvider").value;
      const model = document.getElementById("apiModel").value;
      localStorage.setItem("physics_api_key", key);
      localStorage.setItem("physics_api_provider", provider);
      localStorage.setItem("physics_api_model", model);
      this.hideSettings();
      this.addBotMessage("Configuración guardada correctamente.");
    },

    selectScientist(id) {
      const sci = SCIENTISTS[id];
      if (!sci) return;
      this.selectedScientist = id;
      this.hideSelector();

      const overlay = document.getElementById("cinematicOverlay");
      const iconEl = document.getElementById("cinematicIcon");
      const nameEl = document.getElementById("cinematicName");
      const quoteEl = document.getElementById("cinematicQuote");

      iconEl.innerHTML = "<img src=\"" + sci.image + "\" style=\"width:100%;height:100%;object-fit:cover;border-radius:50%\">";
      iconEl.style.borderColor = sci.color;
      nameEl.textContent = sci.name;
      quoteEl.textContent = sci.quote;
      overlay.classList.add("active");

      setTimeout(() => {
        overlay.classList.remove("active");
        document.getElementById("chatName").textContent = sci.name;
        document.getElementById("chatAvatar").innerHTML = "<img src=\"" + sci.image + "\" style=\"width:100%;height:100%;object-fit:cover;border-radius:50%\">";
        document.getElementById("chatAvatar").style.borderColor = sci.color;
        const msgs = document.getElementById("chatMessages");
        msgs.innerHTML = "";
        this.addBotMessage("Saludos. Soy " + sci.name + ". " + sci.quote + " ¿En qué puedo ayudarte hoy con tus estudios de física?");
        if (!this.isOpen) this.toggle();
      }, 2600);
    },

    addBotMessage(text) {
      const msgs = document.getElementById("chatMessages");
      const div = document.createElement("div");
      div.className = "chat-msg bot tex-content";

      let formattedText = text;
      formattedText = formattedText.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
      formattedText = formattedText.replace(/\*(.*?)\*/g, "<em>$1</em>");
      formattedText = formattedText.replace(/```(.*?)\n([\s\S]*?)```/g, "<pre><code class=\"$1\">$2</code></pre>");
      formattedText = formattedText.replace(/`(.*?)`/g, "<code style=\"background:rgba(255,255,255,0.1);padding:2px 4px;border-radius:4px\">$1</code>");
      formattedText = formattedText.replace(/\n/g, "<br>");

      div.innerHTML = "<div class=\"msg-bubble\">" + formattedText + "</div>";
      msgs.appendChild(div);
      msgs.scrollTop = msgs.scrollHeight;
      renderMath(div);
      if (window.hljs) {
        div.querySelectorAll("pre code").forEach((el) => window.hljs.highlightElement(el));
      }
      return div;
    },

    addUserMessage(text) {
      const msgs = document.getElementById("chatMessages");
      const div = document.createElement("div");
      div.className = "chat-msg user";
      div.innerHTML = "<div class=\"msg-bubble\">" + text + "</div>";
      msgs.appendChild(div);
      msgs.scrollTop = msgs.scrollHeight;
      return div;
    },

    async send() {
      const input = document.getElementById("chatInput");
      const text = input.value.trim();
      if (!text) return;
      input.value = "";
      this.addUserMessage(text);

      const apiKey = localStorage.getItem("physics_api_key") || "gen-lang-client-0334339450";
      let provider = localStorage.getItem("physics_api_provider") || "gemini";

      if (apiKey.startsWith("gen-lang-") || apiKey.startsWith("AIza")) {
        provider = "gemini";
      }

      if (!this.selectedScientist) {
        this.addBotMessage("Selecciona un científico primero haciendo clic en el ícono <i class=\"fas fa-users\"></i>.");
        return;
      }

      const sci = SCIENTISTS[this.selectedScientist];
      const systemPrompt = sci.system;
      const attachedImage = this.attachedImageBase64;
      this.removeAttachedImage();

      const uiInstructions =
        "\n\nIMPORTANTE: Puedes controlar la interfaz de la página. Si el usuario te pide abrir un cuaderno, una animación, ir al inicio o ver el video guía, DEBES incluir al final de tu respuesta uno de los siguientes comandos exactos entre corchetes:\n" +
        "- [CMD:openNotebook(1)] (para abrir el cuaderno de interferencia)\n" +
        "- [CMD:openIframe('Fisica3_cuaderno333/animaciones/young-rendija.html', 'Experimento de Young')]\n" +
        "- [CMD:openIframe('Fisica3_cuaderno333/animaciones/tanque-ondas.html', 'Tanque de Ondas 2D')]\n" +
        "- [CMD:openIframe('Fisica3_cuaderno333/animaciones/superposicion-1d.html', 'Superposición 1D')]\n" +
        "- [CMD:openIframe('Fisica3_cuaderno333/animaciones/reflexion-ondas.html', 'Reflexión de Ondas')]\n" +
        "- [CMD:openIframe('Fisica3_cuaderno333/animaciones/guitarra.html', 'Guitarra Interactiva')]\n" +
        "- [CMD:openIframe('Fisica3_cuaderno333/animaciones/tubos-sonoros.html', 'Tubos Sonoros')]\n" +
        "- [CMD:openVideo()] (para abrir el video guía de interferencia)\n" +
        "- [CMD:goHome()] (para volver al inicio del chat)\n" +
        "Si necesitas mostrar imágenes, usa la etiqueta HTML: <img src='imagenes/nombre_imagen.png' style='width:100%; border-radius:8px'>. Recuerda incluir comandos CMD si la solicitud del usuario implica navegar en la app.";

      const payloadParts = [{ text: systemPrompt + uiInstructions + "\n\nUsuario: " + text }];
      if (attachedImage && provider === "gemini") {
        const base64Data = attachedImage.split(",")[1];
        const mimeType = attachedImage.split(";")[0].split(":")[1];
        payloadParts.push({ inline_data: { mime_type: mimeType, data: base64Data } });
      }

      const thinkingNode = this.addBotMessage("<i class=\"fas fa-spinner fa-spin\"></i> Pensando...");

      const callGemini = async (modelName, retryCount = 0) => {
        try {
          const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + modelName + ":generateContent?key=" + apiKey, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contents: [{ parts: payloadParts }] })
          });

          const data = await response.json();

          if (response.status === 429) {
            if (retryCount < 2) {
              const waitTime = (retryCount + 1) * 2000;
              await new Promise((resolve) => setTimeout(resolve, waitTime));
              return callGemini(modelName, retryCount + 1);
            } else if (modelName !== "gemini-1.5-flash") {
              return callGemini("gemini-1.5-flash", 0);
            }
          }

          if (data.error) {
            throw new Error(data.error.message || "Error desconocido");
          }

          if (data.candidates && data.candidates[0]) {
            return data.candidates[0].content.parts[0].text;
          }
          throw new Error("Sin respuesta del modelo");
        } catch (err) {
          if (retryCount < 1 && err.message.includes("Quota exceeded") && modelName !== "gemini-1.5-flash") {
            return callGemini("gemini-1.5-flash", 0);
          }
          throw err;
        }
      };

      try {
        let responseText;

        if (provider === "openai") {
          const response = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": "Bearer " + apiKey
            },
            body: JSON.stringify({
              model: "gpt-3.5-turbo",
              messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: text }
              ],
              max_tokens: 500
            })
          });
          const data = await response.json();
          if (data.choices && data.choices[0]) {
            responseText = data.choices[0].message.content;
          } else {
            throw new Error((data.error && data.error.message) || "Respuesta inesperada");
          }
        } else {
          const preferredModel = localStorage.getItem("physics_api_model") || "gemini-2.5-flash";
          responseText = await callGemini(preferredModel);
        }

        const cmdRegex = /\[CMD:([a-zA-Z0-9_]+\([^)]*\))\]/g;
        const commandsToRun = [];
        responseText = responseText.replace(cmdRegex, (match, cmd) => {
          commandsToRun.push(cmd);
          return "";
        });

        if (thinkingNode && thinkingNode.parentNode) {
          thinkingNode.parentNode.removeChild(thinkingNode);
        }

        this.addBotMessage(responseText.trim());

        commandsToRun.forEach((cmd) => {
          try {
            const fnName = cmd.split("(")[0];
            const argStr = cmd.slice(fnName.length + 1, -1);
            if (typeof appState[fnName] === "function") {
              let rawArgs = [];
              if (argStr.trim()) {
                rawArgs = argStr.match(/'[^']*'|"[^"]*"|[^,]+/g).map((part) => {
                  const val = part.trim().replace(/^['"]|['"]$/g, "");
                  return isNaN(val) ? val : Number(val);
                });
              }
              appState[fnName](...rawArgs);

              const actionNames = {
                openNotebook: "Cuaderno",
                openIframe: "Animación",
                openVideo: "Video",
                goHome: "Inicio"
              };
              const badge = document.createElement("div");
              badge.className = "chat-cmd-badge";
              badge.innerHTML = "<i class=\"fas fa-up-right-from-square\"></i> Abriendo: " + (actionNames[fnName] || fnName);
              const msgs = document.getElementById("chatMessages");
              msgs.appendChild(badge);
              msgs.scrollTop = msgs.scrollHeight;
            }
          } catch (error) {
            console.error("Error executing AI command:", cmd, error);
          }
        });
      } catch (err) {
        if (thinkingNode && thinkingNode.parentNode) {
          thinkingNode.parentNode.removeChild(thinkingNode);
        }
        let errorMsg = err.message;
        if (errorMsg.includes("Quota exceeded")) {
          errorMsg = "Se ha agotado la cuota temporal. Intenta más tarde o cambia la API key.";
        }
        this.addBotMessage("Error: " + errorMsg);
      }
    },

    quickAction(fnName, ...args) {
      if (typeof appState[fnName] === "function") {
        appState[fnName](...args);
        this.addBotMessage("He abierto el recurso solicitado.");
      }
    },

    openCameraModal() {
      document.getElementById("cameraModal").style.display = "flex";
    },

    closeCameraModal() {
      document.getElementById("cameraModal").style.display = "none";
      const stream = document.getElementById("cameraStream").srcObject;
      if (stream) stream.getTracks().forEach((track) => track.stop());
      document.getElementById("cameraStream").style.display = "none";
      document.getElementById("cameraPreview").style.display = "none";
      document.getElementById("btnStartCam").style.display = "inline-flex";
      document.getElementById("btnCapture").style.display = "none";
      document.getElementById("btnUseImage").style.display = "none";
    },

    async startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        const video = document.getElementById("cameraStream");
        video.srcObject = stream;
        video.style.display = "block";
        document.getElementById("cameraPreview").style.display = "none";
        document.getElementById("btnStartCam").style.display = "none";
        document.getElementById("btnCapture").style.display = "inline-flex";
        document.getElementById("btnUseImage").style.display = "none";
      } catch (err) {
        alert("No se pudo acceder a la cámara. Revisa los permisos.");
      }
    },

    capturePhoto() {
      const video = document.getElementById("cameraStream");
      const canvas = document.getElementById("cameraCanvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext("2d").drawImage(video, 0, 0);
      const dataUrl = canvas.toDataURL("image/jpeg");
      const stream = video.srcObject;
      if (stream) stream.getTracks().forEach((track) => track.stop());
      video.style.display = "none";
      const preview = document.getElementById("cameraPreview");
      preview.src = dataUrl;
      preview.style.display = "block";
      document.getElementById("btnCapture").style.display = "none";
      document.getElementById("btnUseImage").style.display = "inline-flex";
    },

    handleImageUpload(event) {
      const file = event.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        const preview = document.getElementById("cameraPreview");
        preview.src = e.target.result;
        preview.style.display = "block";
        document.getElementById("cameraStream").style.display = "none";
        document.getElementById("btnStartCam").style.display = "none";
        document.getElementById("btnCapture").style.display = "none";
        document.getElementById("btnUseImage").style.display = "inline-flex";
        const stream = document.getElementById("cameraStream").srcObject;
        if (stream) stream.getTracks().forEach((track) => track.stop());
      };
      reader.readAsDataURL(file);
    },

    useImage() {
      this.attachedImageBase64 = document.getElementById("cameraPreview").src;
      document.getElementById("attachedImagePreview").src = this.attachedImageBase64;
      document.getElementById("imagePreviewArea").style.display = "block";
      this.closeCameraModal();
    },

    removeAttachedImage() {
      this.attachedImageBase64 = null;
      document.getElementById("imagePreviewArea").style.display = "none";
      document.getElementById("attachedImagePreview").src = "";
    },

    toggleMic() {
      if (!("webkitSpeechRecognition" in window) && !("SpeechRecognition" in window)) {
        alert("El reconocimiento de voz no es soportado en este navegador.");
        return;
      }

      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const micBtn = document.getElementById("micBtn");
      const chatInput = document.getElementById("chatInput");

      if (this.isListening) {
        this.recognition.stop();
        return;
      }

      if (this.recognition) {
        try { this.recognition.abort(); } catch (error) {}
        this.recognition = null;
      }

      this.recognition = new SpeechRecognition();
      this.recognition.lang = "es-ES";
      this.recognition.continuous = true;
      this.recognition.interimResults = true;
      this.recognition.maxAlternatives = 1;

      const baseText = chatInput.value;
      let finalTranscript = "";

      this.recognition.onstart = () => {
        this.isListening = true;
        micBtn.classList.add("recording");
        micBtn.title = "Haz clic para detener";
      };

      this.recognition.onresult = (event) => {
        let interimTranscript = "";
        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) finalTranscript += result[0].transcript;
          else interimTranscript += result[0].transcript;
        }
        const separator = baseText.length > 0 ? " " : "";
        const combined = finalTranscript + interimTranscript;
        chatInput.value = baseText + (combined.length > 0 ? separator : "") + combined;
      };

      this.recognition.onerror = (err) => {
        if (err.error === "no-speech" || err.error === "aborted") return;
        console.error("Error de micrófono:", err.error);
        this.isListening = false;
        micBtn.classList.remove("recording");
        micBtn.title = "Micrófono";
      };

      this.recognition.onend = () => {
        this.isListening = false;
        micBtn.classList.remove("recording");
        micBtn.title = "Micrófono";
        this.recognition = null;
      };

      try {
        this.recognition.start();
      } catch (error) {
        console.error("No se pudo iniciar el micrófono:", error);
        this.isListening = false;
        micBtn.classList.remove("recording");
      }
    }
  };

  (function initDrag() {
    const win = document.getElementById("chatWindow");
    const handle = document.getElementById("chatDragHandle");
    if (!win || !handle) return;

    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let origX = 0;
    let origY = 0;

    handle.addEventListener("mousedown", (event) => {
      if (event.target.closest(".chat-btn")) return;
      isDragging = true;
      const rect = win.getBoundingClientRect();
      startX = event.clientX;
      startY = event.clientY;
      origX = rect.left;
      origY = rect.top;
      win.style.transition = "none";
      event.preventDefault();
    });

    document.addEventListener("mousemove", (event) => {
      if (!isDragging) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      win.style.left = origX + dx + "px";
      win.style.top = origY + dy + "px";
      win.style.right = "auto";
      win.style.bottom = "auto";
    });

    document.addEventListener("mouseup", () => {
      isDragging = false;
      win.style.transition = "";
    });
  })();

  document.addEventListener("DOMContentLoaded", () => {
    const providerSelect = document.getElementById("apiProvider");
    const apiKeyInput = document.getElementById("apiKeyInput");
    if (providerSelect && apiKeyInput) {
      providerSelect.addEventListener("change", (event) => {
        apiKeyInput.placeholder = event.target.value === "gemini" ? "AIza... o gen-lang-client-..." : "sk-...";
      });
    }

    renderMath(document.body);
    document.getElementById("chatWindow").classList.add("open");
    setTimeout(() => {
      if (!ChatBot.selectedScientist) ChatBot.showSelector();
    }, 450);
  });
})();
