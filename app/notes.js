// Drafts stay local until the user saves Settings. Window discovery only runs
// when the user expands this section, and never changes the selected target.
const notesEditor = (() => {
  let value = () => undefined;
  const element = (parent, tag, text = "") => {
    const node = document.createElement(tag);
    if (tag === "button") node.type = "button";
    node.textContent = text;
    parent.append(node);
    return node;
  };
  function load(settings) {
    const root = $("appNotes");
    root.open = false;
    root.replaceChildren();
    const saved = settings.appNotes || { enabled: false, apps: [] };
    const language =
      settings.language && settings.language !== "auto"
        ? settings.language
        : settings.locale || navigator.language;
    const fr = /^fr(?:-|$)/i.test(language);
    const t = (en, french) => (fr ? french : en);
    const summary = element(
      root,
      "summary",
      t("App notes", "Notes par application"),
    );
    const badge = element(summary, "span");
    const label = element(
      root,
      "label",
      t("Share notes with the model", "Partager les notes avec le modèle"),
    );
    label.className = "row";
    const toggle = element(label, "input");
    toggle.type = "checkbox";
    toggle.checked = saved.enabled;
    element(
      root,
      "p",
      t(
        "Stored locally. Your model only receives notes for the app selected in Background mode, matched by name. Avoid secrets. Changing models turns sharing off.",
        "Notes locales, partagées selon le nom de l’application choisie en mode arrière-plan. Évitez les secrets. Changer de modèle désactive le partage.",
      ),
    );
    const picker = element(root, "div");
    picker.className = "notesPicker";
    const select = element(picker, "select");
    const placeholder = t("Choose an app", "Choisir une application");
    select.setAttribute("aria-label", placeholder);
    const refresh = element(picker, "button", t("Refresh", "Actualiser"));
    const status = element(root, "p");
    status.setAttribute("role", "status");
    const list = element(root, "div");
    const add = element(
      root,
      "button",
      t("+ Add a note", "+ Ajouter une note"),
    );
    const drafts = new Map(
      saved.apps.map(({ name, lines }) => [name, [...lines]]),
    );
    let active = "",
      running = [],
      notice = "";
    value = () => {
      const apps = [];
      for (const [name, values] of drafts) {
        const lines = values.map((line) => line.trim()).filter(Boolean);
        if (lines.length) apps.push({ name, lines });
      }
      return { enabled: toggle.checked, apps };
    };
    const update = () => {
      const apps = value().apps;
      const full = apps.length >= 10;
      const capped = full && !apps.some((a) => a.name === active);
      badge.textContent = toggle.checked
        ? apps.length + " / 10"
        : t("Off", "Désactivé");
      status.textContent = capped
        ? t(
            "Limit of 10 apps. Clear one to add another.",
            "Limite de 10 applications. Effacez les notes d’une application pour en ajouter une autre.",
          )
        : notice;
      status.hidden = !status.textContent;
      add.hidden = !active || capped || drafts.get(active)?.length >= 5;
    };
    toggle.onchange = update;
    function render(focusIndex) {
      list.replaceChildren();
      const rows = drafts.get(active) || [];
      rows.forEach((text, index) => {
        const row = element(list, "div");
        row.className = "notesLine";
        const input = element(row, "input");
        input.type = "text";
        input.autocomplete = "off";
        input.maxLength = 200;
        input.placeholder = t(
          "Use short paragraphs",
          "Privilégie les paragraphes courts",
        );
        input.setAttribute(
          "aria-label",
          "Note " + (index + 1) + " · " + active,
        );
        input.value = text;
        input.oninput = () => {
          rows[index] = input.value;
          update();
        };
        input.onkeydown = (event) => {
          if (event.key !== "Enter" || event.isComposing) return;
          event.preventDefault();
          if (input.value.trim() && !add.hidden) add.click();
        };
        const remove = element(row, "button", "×");
        remove.setAttribute(
          "aria-label",
          t("Remove note ", "Supprimer la note ") + (index + 1),
        );
        remove.onclick = () => {
          rows.splice(index, 1);
          render(Math.min(index, rows.length - 1));
          if (!rows.length) add.focus();
        };
        if (focusIndex === index) input.focus();
      });
      update();
    }
    add.onclick = () => {
      const rows = drafts.get(active);
      if (!rows || add.hidden) return;
      const blank = rows.findIndex((line) => !line.trim());
      if (blank < 0) rows.push("");
      render(blank < 0 ? rows.length - 1 : blank);
    };
    function choose(name) {
      if (active && !drafts.get(active).some((line) => line.trim()))
        drafts.delete(active);
      active = name;
      if (name && !drafts.has(name)) drafts.set(name, []);
      render();
      if (name && !drafts.get(name).length && !add.hidden) add.click();
    }
    select.onchange = () => choose(select.value);
    function choices() {
      const names = [...new Set([...drafts.keys(), ...running])];
      names.sort((a, b) => a.localeCompare(b));
      select.replaceChildren(new Option(placeholder, ""));
      for (const name of names) select.add(new Option(name, name));
      select.value = active;
      update();
    }
    refresh.onclick = async () => {
      refresh.disabled = true;
      try {
        const apps = await dive.invoke("windows", "appNotes");
        if (!root.contains(select)) return;
        running = apps.filter(
          (name) =>
            typeof name === "string" &&
            name.trim() &&
            name === name.trim() &&
            name.length <= 256 &&
            !/[\p{Cc}\p{Cf}]/u.test(name),
        );
        notice = running.length
          ? ""
          : t(
              "Open an app and refresh.",
              "Ouvrez une application et actualisez la liste.",
            );
      } catch {
        notice = t(
          "Couldn’t list running apps. Saved notes are still editable.",
          "Liste des applications indisponible. Les notes enregistrées restent modifiables.",
        );
      } finally {
        refresh.disabled = false;
        if (root.contains(select)) choices();
      }
    };
    root.ontoggle = () => {
      if (root.open && !refresh.disabled) refresh.click();
    };
    choices();
    if (saved.apps.length) {
      select.value = saved.apps[0].name;
      choose(select.value);
    }
  }
  return { load, value: () => value() };
})();
