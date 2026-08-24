(function initPopup() {
  const common = globalThis.EsaShortcutCommon;
  if (!common) {
    return;
  }

  const elements = {
    cancelEditButton: document.getElementById("cancelEditButton"),
    deleteButton: document.getElementById("deleteButton"),
    editorForm: document.getElementById("editorForm"),
    editorSection: document.getElementById("editorSection"),
    editorTitle: document.getElementById("editorTitle"),
    emptyState: document.getElementById("emptyState"),
    iconGrid: document.getElementById("iconGrid"),
    listSection: document.getElementById("listSection"),
    shortcutList: document.getElementById("shortcutList"),
    teamSelect: document.getElementById("teamSelect")
  };

  const state = {
    activeTeam: "",
    editingShortcutId: "",
    shortcutsByTeam: {},
    selectedTeam: ""
  };

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  async function getActiveTeam() {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const activeTab = tabs[0];
    if (!activeTab || !activeTab.url) {
      return "";
    }
    return common.getTeamFromUrl(activeTab.url);
  }

  function getSelectedShortcuts() {
    return state.shortcutsByTeam[state.selectedTeam] || [];
  }

  function getShortcutKindLabel(shortcut) {
    if (shortcut.kind === common.SHORTCUT_KIND.category) {
      return "フォルダ";
    }
    if (shortcut.kind === common.SHORTCUT_KIND.search) {
      return "検索";
    }
    return "記事";
  }

  function getEditorFields() {
    return {
      shortcutId: elements.editorForm.elements.namedItem("shortcutId"),
      title: elements.editorForm.elements.namedItem("title"),
      url: elements.editorForm.elements.namedItem("url")
    };
  }

  function hideEditor() {
    state.editingShortcutId = "";
    elements.editorSection.hidden = true;
    elements.editorForm.reset();
  }

  function renderIconOptions(selectedIconKey, selectedIconType, selectedIconText) {
    const selected = common.getIcon(selectedIconKey);
    const isTextSelected = selectedIconType === common.ICON_TYPE.text;
    const textValue = common.cleanIconText(selectedIconText);
    const textPreview = common.normalizeIconText(textValue) || "字";
    const textLength = common.getIconTextLength(textPreview);
    const primary = common.ICONS.slice(0, common.PRIMARY_ICON_COUNT);
    const extras = common.ICONS.slice(common.PRIMARY_ICON_COUNT);
    const selectedIsExtra = !isTextSelected && extras.some((icon) => icon.key === selected.key);
    const toHtml = (icon) => {
      const checked = !isTextSelected && icon.key === selected.key ? "checked" : "";
      return `
        <label class="popup-icon-option">
          <input type="radio" name="iconKey" value="${icon.key}" ${checked}>
          <span class="popup-icon-preview">${icon.svg}</span>
          <span>${escapeHtml(icon.label)}</span>
        </label>
      `;
    };
    const textCard = `
      <div class="popup-custom-icon-card">
        <label class="popup-custom-icon-selector">
          <input type="radio" name="iconKey" value="${common.TEXT_ICON_KEY}" ${isTextSelected ? "checked" : ""}>
          <span class="popup-icon-preview"><span class="esa-shortcuts-text-icon" data-role="custom-icon-option-preview" data-icon-length="${textLength}" aria-hidden="true">${escapeHtml(textPreview)}</span></span>
          <span>文字</span>
        </label>
        <label class="popup-custom-icon-input">
          <input type="text" name="iconText" value="${escapeHtml(textValue)}" autocomplete="off" maxlength="64" placeholder="例: 開、HR、API、🚀" aria-label="文字アイコン">
          <small>1〜${common.MAX_ICON_TEXT_LENGTH}文字・絵文字可</small>
        </label>
      </div>
    `;
    const toggleLabel = selectedIsExtra ? "閉じる" : "もっと見る";
    elements.iconGrid.innerHTML = `
      <div class="popup-icon-grid-primary">${primary.map(toHtml).join("")}${textCard}</div>
      <div class="popup-icon-grid-extras${selectedIsExtra ? " is-expanded" : ""}">${extras.map(toHtml).join("")}</div>
      <button type="button" class="popup-icon-toggle" data-action="toggle-icons" aria-expanded="${selectedIsExtra}">${toggleLabel}</button>
    `;
    updateCustomIconEditor();
  }

  function updateCustomIconEditor(event) {
    if (event?.target?.matches('input[name="iconText"]')) {
      const textIconRadio = elements.iconGrid.querySelector(`input[name="iconKey"][value="${common.TEXT_ICON_KEY}"]`);
      if (textIconRadio) {
        textIconRadio.checked = true;
      }
    }
    const selectedIcon = elements.iconGrid.querySelector('input[name="iconKey"]:checked');
    const customInput = elements.iconGrid.querySelector('input[name="iconText"]');
    const customPreview = elements.iconGrid.querySelector('[data-role="custom-icon-option-preview"]');
    if (!customInput || !customPreview) {
      return;
    }

    const isTextIcon = selectedIcon?.value === common.TEXT_ICON_KEY;
    const cleanText = common.cleanIconText(customInput.value);
    const textLength = common.getIconTextLength(cleanText);
    const previewText = common.normalizeIconText(cleanText) || "字";
    customInput.required = isTextIcon;
    customInput.setCustomValidity(
      isTextIcon && (textLength < 1 || textLength > common.MAX_ICON_TEXT_LENGTH)
        ? `文字アイコンは1〜${common.MAX_ICON_TEXT_LENGTH}文字で入力してください。`
        : ""
    );
    customPreview.textContent = previewText;
    customPreview.dataset.iconLength = String(common.getIconTextLength(previewText));
  }

  function handleIconGridClick(event) {
    const toggle = event.target.closest("[data-action='toggle-icons']");
    if (!toggle) {
      return;
    }
    event.preventDefault();
    const expanded = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!expanded));
    toggle.textContent = !expanded ? "閉じる" : "もっと見る";
    const extras = elements.iconGrid.querySelector(".popup-icon-grid-extras");
    if (extras) {
      extras.classList.toggle("is-expanded", !expanded);
    }
  }

  function renderTeamSelect() {
    const teams = common.sortTeams(state.shortcutsByTeam, state.activeTeam);
    elements.teamSelect.innerHTML = teams
      .map(
        (team) => `
          <option value="${team}" ${team === state.selectedTeam ? "selected" : ""}>
            ${escapeHtml(team)}.esa.io
          </option>
        `
      )
      .join("");
  }

  function renderList() {
    const shortcuts = getSelectedShortcuts();
    elements.emptyState.hidden = Boolean(shortcuts.length);
    elements.listSection.hidden = !shortcuts.length;

    if (!shortcuts.length) {
      elements.shortcutList.innerHTML = "";
      hideEditor();
      return;
    }

    elements.shortcutList.innerHTML = shortcuts
      .map((shortcut, index) => {
        const isEditing = shortcut.id === state.editingShortcutId;
        return `
          <li class="popup-item ${isEditing ? "is-editing" : ""}">
            <a class="popup-item-link" href="${shortcut.url}" target="_blank" rel="noreferrer">
              <span class="popup-item-icon">${common.renderShortcutIcon(shortcut)}</span>
              <span class="popup-item-text">
                <strong>${escapeHtml(shortcut.title)}</strong>
                <small>
                  <span class="popup-kind">${escapeHtml(getShortcutKindLabel(shortcut))}</span>
                  ${escapeHtml(common.getShortcutDisplayTarget(shortcut))}
                </small>
              </span>
            </a>
            <div class="popup-item-actions">
              <button type="button" class="popup-ghost" data-action="move-up" data-id="${shortcut.id}" ${
                index === 0 ? "disabled" : ""
              }>↑</button>
              <button type="button" class="popup-ghost" data-action="move-down" data-id="${shortcut.id}" ${
                index === shortcuts.length - 1 ? "disabled" : ""
              }>↓</button>
              <button type="button" class="popup-ghost" data-action="edit" data-id="${shortcut.id}">編集</button>
            </div>
          </li>
        `;
      })
      .join("");
  }

  function render() {
    const teams = Object.keys(state.shortcutsByTeam);
    if (!teams.length) {
      elements.teamSelect.innerHTML = "";
      elements.teamSelect.disabled = true;
      elements.emptyState.hidden = false;
      elements.listSection.hidden = true;
      hideEditor();
      return;
    }

    elements.teamSelect.disabled = false;
    renderTeamSelect();
    renderList();
  }

  async function loadState() {
    state.activeTeam = await getActiveTeam();
    state.shortcutsByTeam = await common.getAllShortcutsByTeam();
    const teams = common.sortTeams(state.shortcutsByTeam, state.activeTeam);
    if (!teams.length) {
      state.selectedTeam = "";
      render();
      return;
    }
    if (!teams.includes(state.selectedTeam)) {
      state.selectedTeam = state.activeTeam && teams.includes(state.activeTeam) ? state.activeTeam : teams[0];
    }
    render();
  }

  function openEditor(shortcutId) {
    const shortcut = getSelectedShortcuts().find((item) => item.id === shortcutId);
    if (!shortcut) {
      return;
    }
    const fields = getEditorFields();
    state.editingShortcutId = shortcut.id;
    elements.editorTitle.textContent = `ショートカットを編集（${getShortcutKindLabel(shortcut)}）`;
    elements.editorSection.hidden = false;
    fields.shortcutId.value = shortcut.id;
    fields.title.value = shortcut.title;
    fields.url.value = shortcut.url;
    const shortcutIcon = common.getShortcutIcon(shortcut);
    renderIconOptions(shortcutIcon.key, shortcutIcon.type, shortcutIcon.text);
  }

  async function handleFormSubmit(event) {
    event.preventDefault();
    const fields = getEditorFields();
    const selectedIcon = elements.editorForm.querySelector('input[name="iconKey"]:checked');
    const customIconInput = elements.editorForm.elements.namedItem("iconText");
    const isTextIcon = selectedIcon?.value === common.TEXT_ICON_KEY;
    const currentShortcut = getSelectedShortcuts().find((item) => item.id === fields.shortcutId.value);
    await common.upsertShortcut(state.selectedTeam, {
      ...(currentShortcut || {}),
      id: fields.shortcutId.value,
      title: fields.title.value,
      url: fields.url.value,
      iconType: isTextIcon ? common.ICON_TYPE.text : common.ICON_TYPE.preset,
      iconKey: isTextIcon ? "" : selectedIcon?.value || common.DEFAULT_ICON_KEY,
      iconText: isTextIcon ? common.cleanIconText(customIconInput?.value) : ""
    });
    await loadState();
    openEditor(fields.shortcutId.value);
  }

  async function handleDelete() {
    if (!state.editingShortcutId) {
      return;
    }
    await common.deleteShortcut(state.selectedTeam, state.editingShortcutId);
    hideEditor();
    await loadState();
  }

  async function moveShortcut(shortcutId, delta) {
    const shortcuts = getSelectedShortcuts();
    const index = shortcuts.findIndex((item) => item.id === shortcutId);
    const targetIndex = index + delta;
    if (index < 0 || targetIndex < 0 || targetIndex >= shortcuts.length) {
      return;
    }
    const reordered = [...shortcuts];
    const [item] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, item);
    await common.reorderShortcuts(
      state.selectedTeam,
      reordered.map((shortcut) => shortcut.id)
    );
    await loadState();
  }

  async function handleListClick(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) {
      return;
    }
    const shortcutId = button.getAttribute("data-id");
    const action = button.getAttribute("data-action");

    if (action === "edit") {
      openEditor(shortcutId);
      return;
    }
    if (action === "move-up") {
      await moveShortcut(shortcutId, -1);
      return;
    }
    if (action === "move-down") {
      await moveShortcut(shortcutId, 1);
    }
  }

  async function handleStorageChange(changes, areaName) {
    if (areaName !== "local" || !changes[common.STORAGE_KEY]) {
      return;
    }
    await loadState();
    if (state.editingShortcutId) {
      openEditor(state.editingShortcutId);
    }
  }

  elements.teamSelect.addEventListener("change", () => {
    state.selectedTeam = elements.teamSelect.value;
    hideEditor();
    render();
  });
  elements.editorForm.addEventListener("submit", handleFormSubmit);
  elements.deleteButton.addEventListener("click", handleDelete);
  elements.cancelEditButton.addEventListener("click", hideEditor);
  elements.shortcutList.addEventListener("click", handleListClick);
  elements.iconGrid.addEventListener("click", handleIconGridClick);
  elements.iconGrid.addEventListener("focusin", updateCustomIconEditor);
  elements.iconGrid.addEventListener("input", updateCustomIconEditor);
  elements.iconGrid.addEventListener("change", updateCustomIconEditor);
  chrome.storage.onChanged.addListener(handleStorageChange);

  loadState();
})();
