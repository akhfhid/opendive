// This exercise only advances local UI state. It has no desktop, model,
// microphone or screen connection, including when a real provider is selected.
const practiceDemo = (() => {
  function disclosure(provider, live, fr, model = "") {
    const text = (en, french) => (fr ? french : en);
    if (provider === "chatgpt" && live)
      return text(
        "GPT-Live streams your mic and main screen to OpenAI. Mute keeps video on. Stop ends sharing. API charges apply.",
        "GPT-Live transmet le micro et l’écran principal à OpenAI. Couper le micro garde la vidéo active. Arrêtez la session pour couper le partage. API payante.",
      );
    if (["studio", "ollama", "minicpm"].includes(provider))
      return text(
        "Local models can process requests on this device. Check that your server uses a local model before sharing your screen.",
        "Un modèle local peut traiter vos demandes ici. Vérifiez que le serveur utilise un modèle local avant de partager l’écran.",
      );
    const service = {
      gemini: "Google",
      routerlive: model.startsWith("openai/")
        ? text("OpenRouter and OpenAI", "OpenRouter et OpenAI")
        : text("OpenRouter and Google", "OpenRouter et Google"),
      api: "OpenAI",
    }[provider];
    if (service)
      return text(
        "Live voice shares microphone audio and screen images with " +
          service +
          ". Stop ends sharing.",
        "En mode vocal, le son et les images de l’écran sont transmis à " +
          service +
          ". Arrêtez la session pour couper le partage.",
      );
    const recipient =
      {
        chatgpt: "ChatGPT",
        vercel: "Vercel",
        openrouter: "OpenRouter",
        trustedrouter: "TrustedRouter",
        deepseek: "DeepSeek",
      }[provider] || text("your server", "votre serveur");
    return text(
      "Real requests may send text, screen images or audio to " +
        recipient +
        " and its model providers.",
      "Les demandes réelles peuvent transmettre du texte, des images de l’écran ou du son à " +
        recipient +
        " et aux fournisseurs de modèles.",
    );
  }

  function setup(language) {
    const fr = /^fr(?:-|$)/i.test(
      !language || language === "auto" ? navigator.language : language,
    );
    const t = (en, french) => (fr ? french : en);
    const launch = $("tryPractice");
    const dialog = $("practice");
    if (dialog.open) dialog.close();
    launch.textContent = t("Try an offline demo", "Essayer hors ligne");
    launch.onclick = () => {
      dialog.replaceChildren();
      const add = (parent, tag, label, cls) => {
        const node = document.createElement(tag);
        if (tag === "button") node.type = "button";
        if (cls) node.className = cls;
        if (label) node.textContent = label;
        parent.append(node);
        return node;
      };
      const heading = add(dialog, "div", "", "row");
      add(heading, "strong", t("Offline practice", "Exercice hors ligne")).id =
        "practiceTitle";
      const close = add(heading, "button", "×");
      close.setAttribute("aria-label", t("Close", "Fermer"));
      add(
        dialog,
        "p",
        t(
          "Scripted example. No key, microphone or screen access.",
          "Exemple simulé, sans clé ni accès au micro ou à l’écran.",
        ),
      );
      const modes = add(dialog, "div", "", "practiceModes");
      modes.setAttribute("role", "group");
      modes.setAttribute(
        "aria-label",
        t("Practice mode", "Mode de démonstration"),
      );
      const scene = add(dialog, "div", "", "practiceScene");
      const request = add(scene, "div", "", "practiceRequest");
      const icon = add(request, "img");
      icon.src = "../assets/icon.svg";
      icon.alt = "";
      add(
        request,
        "span",
        t("“Find Mia in Contacts.”", "« Trouve Mia dans les contacts. »"),
      );
      const card = add(scene, "div", "", "practiceCard");
      add(card, "strong", "Contacts");
      const controls = add(card, "div", "", "practiceControls");
      const field = add(controls, "button");
      const search = add(controls, "button", t("Search", "Chercher"));
      const result = add(card, "div");
      const pointer = add(controls, "div", "", "practicePointer");
      pointer.setAttribute("aria-hidden", "true");
      const caption = add(dialog, "div", "", "practiceCaption");
      caption.setAttribute("role", "status");
      const actions = add(dialog, "div", "", "row");
      add(actions, "kbd", t("Esc to stop", "Échap pour arrêter"));
      const run = add(actions, "button", "", "primary");
      const privacy = add(dialog, "p", "", "practiceDisclosure");
      add(privacy, "strong", t("Outside this demo", "Hors de cette démo"));
      add(
        privacy,
        "span",
        disclosure(
          $("provider").value,
          $("liveVideo").checked,
          fr,
          $("modelList")?.value,
        ),
      );

      const options = [
        [
          t("Dry run", "Simulation"),
          t(
            "Preview the steps without changing anything.",
            "Prévisualisez les étapes sans rien changer.",
          ),
        ],
        [
          t("Background", "Arrière-plan"),
          t(
            "Look up Mia in the selected window only.",
            "La recherche reste dans la fenêtre choisie.",
          ),
        ],
        [
          t("Drive", "Pilotage"),
          t(
            "Drive uses your real pointer. Here it stays inside the demo.",
            "Le pilotage utilise votre pointeur. Ici, tout reste dans la démo.",
          ),
        ],
        [
          "Guide",
          t(
            "Follow the pointer and click the highlighted controls yourself.",
            "Suivez le pointeur et cliquez sur les zones indiquées.",
          ),
        ],
      ];
      let mode = 1,
        step = 0,
        timer;
      const buttons = options.map(([name], index) => {
        const button = add(modes, "button", name);
        button.onclick = () => {
          mode = index;
          render(0);
        };
        return button;
      });
      function render(next) {
        clearTimeout(timer);
        step = next;
        const preview = mode === 0;
        const guide = mode === 3;
        const done = step === 4;
        const active = step > 0 && !done;
        buttons.forEach((button, index) =>
          button.setAttribute("aria-pressed", String(index === mode)),
        );
        run.textContent = active
          ? t("Stop", "Arrêter")
          : done
            ? t("Replay", "Rejouer")
            : t("Try it", "Essayer");
        field.disabled = !guide || step !== 1;
        search.disabled = !guide || step !== 3;
        field.textContent = !preview && step >= 2 ? "Mia" : t("Name", "Nom");
        result.textContent =
          done && !preview
            ? "✓  Mia Torres"
            : t("No search yet", "Aucune recherche");
        const target = active && (step === 3 ? search : field);
        scene.dataset.target = !target
          ? "idle"
          : target === search
            ? "search"
            : "field";
        caption.textContent = [
          options[mode][1],
          guide
            ? t(
                "Click Name to fill in Mia.",
                "Cliquez sur Nom pour inscrire Mia.",
              )
            : t("Locate the name field.", "Repérer le champ Nom."),
          preview
            ? t("Would type Mia.", "Le modèle saisirait Mia.")
            : t("Entered Mia.", "Mia saisi."),
          guide
            ? t("Click Search.", "Cliquez sur Chercher.")
            : preview
              ? t("Would click Search.", "Le modèle cliquerait sur Chercher.")
              : t("Search contacts…", "Recherche en cours…"),
          preview
            ? t(
                "Preview complete. No input sent.",
                "Simulation terminée. Aucune saisie.",
              )
            : t(
                "Found Mia Torres in Contacts.",
                "Mia Torres a été trouvée dans les contacts.",
              ),
        ][step];
        if (!active) return;
        if (guide && step !== 2) target.focus();
        else
          timer = setTimeout(() => render(step + 1), step === 2 ? 750 : 1100);
      }
      field.onclick = () => render(2);
      search.onclick = () => {
        render(4);
        run.focus();
      };
      run.onclick = () => render(step && step !== 4 ? 0 : 1);
      const exit = () => {
        clearTimeout(timer);
        dialog.close();
        launch.focus();
      };
      close.onclick = exit;
      dialog.onclose = () => clearTimeout(timer);
      dialog.onkeydown = (event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        if (event.repeat) return;
        if (step && step !== 4) {
          render(0);
          run.focus();
        } else exit();
      };
      render(0);
      dialog.showModal();
      run.focus();
    };
  }
  return { setup, disclosure };
})();
if (typeof module !== "undefined") module.exports = practiceDemo;
