(function initEsaMultiShortcuts() {
  const common = globalThis.EsaShortcutCommon;
  if (!common || !common.getTeamFromUrl(location.href)) {
    return;
  }

  const IDS = {
    actionButton: "esa-shortcuts-action-button",
    actionItem: "esa-shortcuts-action-item",
    copyMarkdownButton: "esa-shortcuts-copy-markdown-button",
    copyMarkdownItem: "esa-shortcuts-copy-markdown-item",
    fallbackAction: "esa-shortcuts-floating-action",
    viewerActionRow: "esa-shortcuts-viewer-action-row",
    modalRoot: "esa-shortcuts-modal-root",
    manageModalRoot: "esa-shortcuts-manage-modal-root"
  };

  const SIDEBAR_ITEM_CLASS = "esa-shortcuts-nav-item";
  const SIDEBAR_MANAGE_CLASS = "esa-shortcuts-nav-manage";
  const SIDEBAR_SIGNATURE_ATTR = "data-esa-shortcuts-signature";
  const ICON_CLASS_BY_KEY = {
    home: "fa-solid fa-house",
    folder: "fa-solid fa-folder",
    book: "fa-solid fa-book",
    star: "fa-solid fa-star",
    lightbulb: "fa-solid fa-lightbulb",
    clipboard: "fa-solid fa-clipboard",
    bookmark: "fa-solid fa-bookmark",
    tag: "fa-solid fa-tag",
    flag: "fa-solid fa-flag",
    bell: "fa-solid fa-bell",
    heart: "fa-solid fa-heart",
    fire: "fa-solid fa-fire",
    rocket: "fa-solid fa-rocket",
    tasks: "fa-solid fa-list-check",
    search: "fa-solid fa-magnifying-glass",
    num0: "fa-solid fa-0",
    num1: "fa-solid fa-1",
    num2: "fa-solid fa-2",
    num3: "fa-solid fa-3",
    num4: "fa-solid fa-4",
    num5: "fa-solid fa-5"
  };

  const state = {
    copyFeedbackTimer: 0,
    currentTarget: null,
    ensureTimer: 0,
    hrefPollTimer: 0,
    lastHref: "",
    shortcuts: [],
    team: ""
  };

  function deriveCurrentTitle() {
    const candidates = [
      document.querySelector(".search-menu__heading"),
      document.querySelector("main h1"),
      document.querySelector("article h1"),
      document.querySelector("h1"),
      document.querySelector("[data-testid='page-title']"),
      document.querySelector(".page-title")
    ];

    for (const candidate of candidates) {
      const text = candidate && candidate.textContent ? candidate.textContent.trim() : "";
      if (text) {
        return text;
      }
    }

    const title = document.title.replace(/\s*[-|]\s*esa.*$/i, "").trim();
    return title || "現在のページ";
  }

  function derivePostTitle() {
    const candidate = document.querySelector(".layout-post__header .post-title .post-title__name");
    const text = candidate && candidate.textContent ? candidate.textContent.trim() : "";
    return text || deriveCurrentTitle();
  }

  function deriveCategoryTarget() {
    const links = [...document.querySelectorAll(".category-heading .category-path__link")];
    if (!links.length) {
      return null;
    }

    const lastLink = links[links.length - 1];
    const href = lastLink.getAttribute("href");
    if (!href) {
      return null;
    }

    const url = new URL(href, location.href).toString();
    const targetPath = common.getCategoryPathFromUrl(url);
    if (!targetPath) {
      return null;
    }

    const title = links
      .map((link) => (link.textContent || "").trim())
      .filter(Boolean)
      .join("/");

    return {
      kind: common.SHORTCUT_KIND.category,
      matchKey: targetPath,
      targetPath,
      postNumber: "",
      url: common.buildCategoryUrl(targetPath, url),
      title: common.sanitizeTitle(title || targetPath, targetPath),
      defaultIconKey: "folder",
      addLabel: "このフォルダをショートカットに追加",
      editLabel: "このフォルダのショートカットを編集"
    };
  }

  function deriveSearchTarget() {
    const query = common.getSearchQueryFromUrl(location.href);
    if (!query) {
      return null;
    }
    const url = common.buildSearchUrl(query, location.origin);
    const title = common.sanitizeTitle(query, query);
    return {
      kind: common.SHORTCUT_KIND.search,
      matchKey: query,
      targetPath: "",
      postNumber: "",
      searchQuery: query,
      url,
      title,
      defaultIconKey: "search",
      addLabel: "この検索をショートカットに追加",
      editLabel: "この検索のショートカットを編集"
    };
  }

  function derivePageTarget() {
    const postNumber =
      document.querySelector(".binding[data-post-number]")?.dataset.postNumber ||
      common.getPostNumberFromUrl(location.href);
    if (!postNumber) {
      return null;
    }

    return {
      kind: common.SHORTCUT_KIND.page,
      matchKey: postNumber,
      targetPath: "",
      postNumber,
      url: new URL(`/posts/${postNumber}`, location.origin).toString(),
      title: common.sanitizeTitle(derivePostTitle(), "現在のページ"),
      defaultIconKey: "book",
      addLabel: "このページをショートカットに追加",
      editLabel: "このページのショートカットを編集"
    };
  }

  function deriveCurrentTarget() {
    if (document.body.classList.contains("posts-show")) {
      return derivePageTarget();
    }

    if (document.body.classList.contains("categories-index")) {
      return deriveCategoryTarget();
    }

    if (document.body.classList.contains("posts-index")) {
      return deriveSearchTarget();
    }

    return null;
  }

  async function refreshState() {
    state.team = common.getTeamFromUrl(location.href);
    state.currentTarget = deriveCurrentTarget();
    state.shortcuts = await common.getTeamShortcuts(state.team);
  }

  function getCurrentShortcut() {
    return common.findMatchingShortcut(state.shortcuts, state.currentTarget);
  }

  function scheduleEnsureUi(delay) {
    window.clearTimeout(state.ensureTimer);
    state.ensureTimer = window.setTimeout(() => {
      ensureUi();
    }, delay);
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getSidebarList() {
    return document.querySelector("nav.navbar-side ul.navbar-side__nav");
  }

  function getSidebarInsertBefore(list) {
    const postsLink = list.querySelector('a.navbar-side__link[href="/posts"]');
    const postsItem = postsLink ? postsLink.closest("li.navbar-side__item") : null;
    if (postsItem && postsItem.nextElementSibling) {
      return postsItem.nextElementSibling;
    }
    return list.querySelector("#js-help-nav") || null;
  }

  function removeSidebarItems() {
    document
      .querySelectorAll(`.${SIDEBAR_ITEM_CLASS}, .${SIDEBAR_MANAGE_CLASS}`)
      .forEach((element) => {
        element.remove();
      });
  }

  function createSidebarManageItem() {
    const item = document.createElement("li");
    item.className = `navbar-side__item ${SIDEBAR_MANAGE_CLASS}`;
    item.innerHTML = `
      <a class="navbar-side__link esa-shortcuts-nav-link" href="#" role="button" aria-label="SHORTCUTS" title="SHORTCUTS">
        <i class="navbar-side__icon esa-shortcuts-nav-icon fa-solid fa-sliders" aria-hidden="true"></i><span class="navbar-side__label esa-shortcuts-nav-label">SHORTCUTS</span>
      </a>
    `;
    item.querySelector("a").addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      openManageModal();
    });
    return item;
  }

  function getSidebarIconClass(iconKey) {
    return ICON_CLASS_BY_KEY[iconKey] || ICON_CLASS_BY_KEY[common.DEFAULT_ICON_KEY];
  }

  function renderShortcutPageIcon(shortcut, baseClass) {
    const icon = common.getShortcutIcon(shortcut);
    if (icon.type === common.ICON_TYPE.text) {
      return `<span class="${baseClass} esa-shortcuts-text-icon" data-icon-length="${icon.textLength}" aria-hidden="true">${escapeHtml(icon.text)}</span>`;
    }
    return `<i class="${baseClass} ${getSidebarIconClass(icon.key)}" aria-hidden="true"></i>`;
  }

  function createSidebarShortcutItem(shortcut) {
    const item = document.createElement("li");
    const isCurrent = common.matchesShortcut(shortcut, state.currentTarget);
    item.className = `navbar-side__item ${SIDEBAR_ITEM_CLASS}${isCurrent ? " is-current" : ""}`;
    item.dataset.shortcutId = shortcut.id;
    item.dataset.shortcutKind = shortcut.kind;

    const currentAttribute = isCurrent ? ' aria-current="page"' : "";
    item.innerHTML = `
      <a class="navbar-side__link esa-shortcuts-nav-link" href="${shortcut.url}"${currentAttribute}>
        ${renderShortcutPageIcon(shortcut, "navbar-side__icon esa-shortcuts-nav-icon")}<span class="navbar-side__label esa-shortcuts-nav-label" title="${escapeHtml(shortcut.title)}">${escapeHtml(shortcut.title)}</span>
      </a>
    `;

    return item;
  }

  function getSidebarSignature() {
    const targetKey = state.currentTarget
      ? `${state.currentTarget.kind}:${state.currentTarget.matchKey}`
      : "";
    const items = state.shortcuts
      .map((shortcut) => `${shortcut.id}:${shortcut.title}:${shortcut.iconType}:${shortcut.iconKey}:${shortcut.iconText}:${shortcut.url}`)
      .join("|");
    return `${items}#${targetKey}`;
  }

  function ensureSidebarShortcuts() {
    const list = getSidebarList();
    if (!list) {
      return;
    }

    const signature = getSidebarSignature();
    const existingItems = list.querySelectorAll(`.${SIDEBAR_ITEM_CLASS}`);
    if (
      list.getAttribute(SIDEBAR_SIGNATURE_ATTR) === signature &&
      existingItems.length === state.shortcuts.length
    ) {
      return;
    }

    removeSidebarItems();
    if (!state.shortcuts.length) {
      list.setAttribute(SIDEBAR_SIGNATURE_ATTR, signature);
      return;
    }

    const fragment = document.createDocumentFragment();
    state.shortcuts.forEach((shortcut) => {
      fragment.appendChild(createSidebarShortcutItem(shortcut));
    });

    const insertBefore = getSidebarInsertBefore(list);
    if (insertBefore) {
      list.insertBefore(fragment, insertBefore);
    } else {
      list.appendChild(fragment);
    }
    list.appendChild(createSidebarManageItem());
    list.setAttribute(SIDEBAR_SIGNATURE_ATTR, signature);
  }

  function getActionAnchor() {
    if (!state.currentTarget) {
      return null;
    }

    if (state.currentTarget.kind === common.SHORTCUT_KIND.page) {
      return document.getElementById(IDS.actionItem);
    }

    if (state.currentTarget.kind === common.SHORTCUT_KIND.category) {
      return document.querySelector(".category-heading__button-wrapper");
    }

    if (state.currentTarget.kind === common.SHORTCUT_KIND.search) {
      return document.querySelector(".search__sort-block") || document.querySelector(".search__sort");
    }

    return null;
  }

  function createActionButton(id, className) {
    const button = document.createElement("button");
    button.id = id;
    button.type = "button";
    button.className = className;
    button.innerHTML = '<i class="fa-regular fa-bookmark" aria-hidden="true"></i>';
    button.addEventListener("click", handleShortcutActionClick);
    return button;
  }

  function handleShortcutActionClick(event) {
    event.preventDefault();
    event.stopPropagation();
    try {
      openEditor();
    } catch (error) {
      console.error("[esa-shortcuts] Failed to open shortcut editor", error);
    }
  }

  function updateActionButton(button) {
    if (!state.currentTarget) {
      return;
    }

    const currentShortcut = getCurrentShortcut();
    const isSaved = Boolean(currentShortcut);
    const label = isSaved ? state.currentTarget.editLabel : state.currentTarget.addLabel;
    const renderSignature = `${state.currentTarget.kind}:${isSaved ? "saved" : "unsaved"}`;
    if (button.dataset.renderSignature === renderSignature) {
      return;
    }
    button.dataset.renderSignature = renderSignature;
    button.setAttribute("aria-label", label);
    button.classList.toggle("is-saved", isSaved);
    button.classList.toggle("is-page", state.currentTarget.kind === common.SHORTCUT_KIND.page);
    button.classList.toggle("is-category", state.currentTarget.kind === common.SHORTCUT_KIND.category);
    if (state.currentTarget.kind === common.SHORTCUT_KIND.page) {
      button.removeAttribute("title");
      const visibleLabel = isSaved ? "ショートカット編集" : "ショートカット追加";
      button.innerHTML = `
        <i class="viewer-action__icon ${isSaved ? "fa-solid" : "fa-regular"} fa-bookmark" aria-hidden="true"></i>
        <span class="viewer-action__name">${visibleLabel}</span>
      `;
    } else {
      button.setAttribute("title", label);
      button.innerHTML = `<i class="${isSaved ? "fa-solid" : "fa-regular"} fa-bookmark" aria-hidden="true"></i>`;
    }
  }

  function removeActionButtons() {
    document.getElementById(IDS.actionButton)?.remove();
    removeCopyMarkdownButton();
    removeFloatingAction();
  }

  function getMarkdownUrl() {
    const postNumber = state.currentTarget?.postNumber;
    if (!postNumber) {
      return "";
    }

    const markdownLink = [...document.querySelectorAll("a[href]")].find((link) => {
      try {
        const url = new URL(link.getAttribute("href"), location.href);
        return url.origin === location.origin && url.pathname === `/posts/${postNumber}.md`;
      } catch (error) {
        return false;
      }
    });

    return markdownLink
      ? new URL(markdownLink.getAttribute("href"), location.href).toString()
      : new URL(`/posts/${postNumber}.md`, location.origin).toString();
  }

  async function writeClipboardText(text) {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return;
      } catch (error) {
        // Fall back for environments where the async Clipboard API is unavailable or denied.
      }
    }

    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    textarea.remove();
    if (!copied) {
      throw new Error("Clipboard write failed");
    }
  }

  function setCopyMarkdownButtonState(button, status) {
    const settings = {
      idle: {
        icon: "fa-regular fa-clipboard",
        label: "Markdownをコピー",
        visibleLabel: "Markdownコピー"
      },
      loading: {
        icon: "fa-solid fa-spinner fa-spin",
        label: "Markdownを取得中",
        visibleLabel: "取得中"
      },
      copied: {
        icon: "fa-solid fa-check",
        label: "Markdownをコピーしました",
        visibleLabel: "コピー済み"
      },
      error: {
        icon: "fa-solid fa-triangle-exclamation",
        label: "Markdownをコピーできませんでした",
        visibleLabel: "コピー失敗"
      }
    };
    const setting = settings[status] || settings.idle;
    button.classList.toggle("is-loading", status === "loading");
    button.classList.toggle("is-copied", status === "copied");
    button.classList.toggle("is-error", status === "error");
    button.disabled = status === "loading";
    button.setAttribute("aria-label", setting.label);
    button.removeAttribute("title");
    button.innerHTML = `
      <i class="viewer-action__icon ${setting.icon}" aria-hidden="true"></i>
      <span class="viewer-action__name">${setting.visibleLabel}</span>
    `;
  }

  function scheduleCopyMarkdownButtonReset(button, delay) {
    window.clearTimeout(state.copyFeedbackTimer);
    state.copyFeedbackTimer = window.setTimeout(() => {
      if (button.isConnected) {
        setCopyMarkdownButtonState(button, "idle");
      }
    }, delay);
  }

  async function handleCopyMarkdown(event) {
    event.preventDefault();
    event.stopPropagation();

    const button = event.currentTarget;
    const markdownUrl = getMarkdownUrl();
    if (!markdownUrl) {
      setCopyMarkdownButtonState(button, "error");
      scheduleCopyMarkdownButtonReset(button, 3000);
      return;
    }

    window.clearTimeout(state.copyFeedbackTimer);
    setCopyMarkdownButtonState(button, "loading");

    try {
      const response = await fetch(markdownUrl, {
        credentials: "same-origin",
        headers: {
          Accept: "text/x-markdown, text/plain;q=0.9, */*;q=0.1"
        }
      });
      const contentType = response.headers.get("content-type") || "";
      if (!response.ok || contentType.includes("text/html")) {
        throw new Error(`Markdown request failed: ${response.status}`);
      }
      await writeClipboardText(await response.text());
      setCopyMarkdownButtonState(button, "copied");
      scheduleCopyMarkdownButtonReset(button, 2000);
    } catch (error) {
      console.error("[esa-shortcuts] Failed to copy Markdown", error);
      setCopyMarkdownButtonState(button, "error");
      scheduleCopyMarkdownButtonReset(button, 3000);
    }
  }

  function removeCopyMarkdownButton() {
    window.clearTimeout(state.copyFeedbackTimer);
    document.getElementById(IDS.copyMarkdownButton)?.remove();
  }

  function ensureCopyMarkdownButton() {
    const isPost = state.currentTarget?.kind === common.SHORTCUT_KIND.page;
    const anchor = isPost ? document.getElementById(IDS.copyMarkdownItem) : null;
    if (!anchor) {
      removeCopyMarkdownButton();
      return;
    }

    let button = document.getElementById(IDS.copyMarkdownButton);
    if (!button) {
      button = document.createElement("button");
      button.id = IDS.copyMarkdownButton;
      button.type = "button";
      button.className = "viewer-action__button esa-shortcuts-viewer-action-button esa-shortcuts-copy-markdown-action";
      button.setAttribute("aria-live", "polite");
      button.addEventListener("click", handleCopyMarkdown);
      setCopyMarkdownButtonState(button, "idle");
    }

    if (button.parentElement !== anchor) {
      anchor.appendChild(button);
    }
  }

  function ensurePostViewerActions() {
    const isPost = state.currentTarget?.kind === common.SHORTCUT_KIND.page;
    const list = isPost
      ? document.querySelector(".layout-post__header ul.viewer-action")
      : null;
    let actionItem = document.getElementById(IDS.actionItem);
    let copyItem = document.getElementById(IDS.copyMarkdownItem);
    let actionRow = document.getElementById(IDS.viewerActionRow);

    if (!list) {
      actionItem?.remove();
      copyItem?.remove();
      actionRow?.remove();
      return;
    }

    if (!actionRow) {
      actionRow = document.createElement("li");
      actionRow.id = IDS.viewerActionRow;
      actionRow.className = "esa-shortcuts-viewer-action-row";
    }
    if (!actionItem) {
      actionItem = document.createElement("div");
      actionItem.id = IDS.actionItem;
      actionItem.className = "viewer-action__item esa-shortcuts-viewer-action-item";
    }
    if (!copyItem) {
      copyItem = document.createElement("div");
      copyItem.id = IDS.copyMarkdownItem;
      copyItem.className = "viewer-action__item esa-shortcuts-viewer-action-item";
    }

    if (
      actionRow.parentElement !== list ||
      actionRow.nextElementSibling
    ) {
      list.appendChild(actionRow);
    }
    if (
      actionItem.parentElement !== actionRow ||
      copyItem.parentElement !== actionRow ||
      actionItem.nextElementSibling !== copyItem ||
      copyItem.nextElementSibling
    ) {
      actionRow.append(actionItem, copyItem);
    }
  }

  function ensurePageAction() {
    const anchor = getActionAnchor();
    let button = document.getElementById(IDS.actionButton);

    if (!state.currentTarget) {
      removeActionButtons();
      return;
    }

    if (!anchor) {
      ensureFloatingAction();
      return;
    }

    removeFloatingAction();

    const buttonClassName = state.currentTarget.kind === common.SHORTCUT_KIND.page
      ? "viewer-action__button esa-shortcuts-viewer-action-button"
      : "esa-shortcuts-inline-action";
    button = button || createActionButton(IDS.actionButton, buttonClassName);
    updateActionButton(button);

    if (button.parentElement !== anchor) {
      anchor.appendChild(button);
    }
  }

  function ensureFloatingAction() {
    if (!state.currentTarget) {
      removeFloatingAction();
      return;
    }

    let button = document.getElementById(IDS.fallbackAction);
    if (!button) {
      button = createActionButton(IDS.fallbackAction, "esa-shortcuts-floating-action");
      document.body.appendChild(button);
    }
    updateActionButton(button);
  }

  function removeFloatingAction() {
    const button = document.getElementById(IDS.fallbackAction);
    if (button) {
      button.remove();
    }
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
        <label class="esa-shortcuts-icon-option">
          <input type="radio" name="iconKey" value="${icon.key}" ${checked}>
          <span class="esa-shortcuts-icon-option-preview"><i class="${getSidebarIconClass(icon.key)}" aria-hidden="true"></i></span>
          <span class="esa-shortcuts-icon-option-label">${escapeHtml(icon.label)}</span>
        </label>
      `;
    };
    const textCard = `
      <div class="esa-shortcuts-custom-icon-card">
        <label class="esa-shortcuts-custom-icon-selector">
          <input type="radio" name="iconKey" value="${common.TEXT_ICON_KEY}" ${isTextSelected ? "checked" : ""}>
          <span class="esa-shortcuts-icon-option-preview"><span class="esa-shortcuts-text-icon" data-role="custom-icon-option-preview" data-icon-length="${textLength}" aria-hidden="true">${escapeHtml(textPreview)}</span></span>
          <span class="esa-shortcuts-icon-option-label">文字</span>
        </label>
        <label class="esa-shortcuts-custom-icon-input">
          <input type="text" name="iconText" value="${escapeHtml(textValue)}" autocomplete="off" maxlength="64" placeholder="例: 開、HR、API、🚀" aria-label="文字アイコン">
          <small>1〜${common.MAX_ICON_TEXT_LENGTH}文字・絵文字可</small>
        </label>
      </div>
    `;
    const toggleLabel = selectedIsExtra ? "閉じる" : "もっと見る";
    return `
      <div class="esa-shortcuts-icon-grid-primary">${primary.map(toHtml).join("")}${textCard}</div>
      <div class="esa-shortcuts-icon-grid-extras${selectedIsExtra ? " is-expanded" : ""}">${extras.map(toHtml).join("")}</div>
      <button type="button" class="esa-shortcuts-icon-toggle" data-action="toggle-icons" aria-expanded="${selectedIsExtra}">${toggleLabel}</button>
    `;
  }

  function ensureModal() {
    let root = document.getElementById(IDS.modalRoot);
    if (root) {
      return root;
    }

    root = document.createElement("div");
    root.id = IDS.modalRoot;
    root.className = "esa-shortcuts-modal-root";
    root.innerHTML = `
      <div class="esa-shortcuts-modal-backdrop" data-action="close-modal"></div>
      <div class="esa-shortcuts-modal" role="dialog" aria-modal="true" aria-labelledby="esa-shortcuts-modal-title">
        <div class="esa-shortcuts-modal-header">
          <h2 class="esa-shortcuts-modal-title" id="esa-shortcuts-modal-title">ショートカットを追加</h2>
          <button type="button" class="esa-shortcuts-close" data-action="close-modal" aria-label="閉じる">×</button>
        </div>
        <form class="esa-shortcuts-form">
          <input type="hidden" name="shortcutId">
          <label class="esa-shortcuts-field">
            <span>名前</span>
            <input name="title" maxlength="60" required>
            <span class="esa-shortcuts-preview" data-role="title-preview" aria-live="polite">
              <span class="esa-shortcuts-preview-label">サイドバー表示プレビュー</span>
              <span class="esa-shortcuts-preview-frame" data-role="title-preview-frame">
                <span class="esa-shortcuts-preview-icon" data-role="title-preview-icon" aria-hidden="true"></span>
                <span class="esa-shortcuts-preview-text" data-role="title-preview-text"></span>
              </span>
              <span class="esa-shortcuts-preview-warning" data-role="title-preview-warning" hidden>サイドバー幅を超えるため末尾が省略されます</span>
            </span>
          </label>
          <label class="esa-shortcuts-field">
            <span>URL</span>
            <input name="url" readonly>
          </label>
          <fieldset class="esa-shortcuts-fieldset">
            <legend>アイコン</legend>
            <div class="esa-shortcuts-icon-grid"></div>
          </fieldset>
          <div class="esa-shortcuts-form-actions">
            <button type="button" class="esa-shortcuts-danger" data-action="delete-shortcut" hidden>削除</button>
            <button type="button" class="esa-shortcuts-secondary" data-action="close-modal">キャンセル</button>
            <button type="submit" class="esa-shortcuts-primary">保存</button>
          </div>
        </form>
      </div>
    `;

    root.querySelectorAll("[data-action='close-modal']").forEach((element) => {
      element.addEventListener("click", closeEditor);
    });
    const form = root.querySelector("form");
    form.addEventListener("submit", handleSubmit);
    root.querySelector("[data-action='delete-shortcut']").addEventListener("click", handleEditorDelete);
    form.addEventListener("input", (event) => {
      if (event.target.matches('input[name="iconText"]')) {
        const textIconRadio = form.querySelector(`input[name="iconKey"][value="${common.TEXT_ICON_KEY}"]`);
        if (textIconRadio) {
          textIconRadio.checked = true;
        }
      }
      updateTitlePreview(root);
    });
    form.addEventListener("focusin", (event) => {
      if (!event.target.matches('input[name="iconText"]')) {
        return;
      }
      const textIconRadio = form.querySelector(`input[name="iconKey"][value="${common.TEXT_ICON_KEY}"]`);
      if (textIconRadio) {
        textIconRadio.checked = true;
      }
      updateTitlePreview(root);
    });
    form.addEventListener("change", () => updateTitlePreview(root));
    form.addEventListener("click", (event) => {
      const toggle = event.target.closest("[data-action='toggle-icons']");
      if (!toggle) {
        return;
      }
      event.preventDefault();
      const expanded = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!expanded));
      toggle.textContent = !expanded ? "閉じる" : "もっと見る";
      const extras = root.querySelector(".esa-shortcuts-icon-grid-extras");
      if (extras) {
        extras.classList.toggle("is-expanded", !expanded);
      }
    });
    document.body.appendChild(root);
    return root;
  }

  function getSidebarItemWidth() {
    const existing = document.querySelector(
      `nav.navbar-side ul.navbar-side__nav > li.navbar-side__item:not(.${SIDEBAR_ITEM_CLASS}):not(.is-category-toggle)`
    );
    if (existing) {
      const width = existing.getBoundingClientRect().width;
      if (width > 0) {
        return width;
      }
    }
    const sidebar = document.querySelector("nav.navbar-side");
    if (sidebar) {
      const width = sidebar.getBoundingClientRect().width;
      if (width > 0) {
        return width;
      }
    }
    return 72;
  }

  function updateTitlePreview(root) {
    const titleInput = root.querySelector('input[name="title"]');
    const frame = root.querySelector('[data-role="title-preview-frame"]');
    const iconElement = root.querySelector('[data-role="title-preview-icon"]');
    const textElement = root.querySelector('[data-role="title-preview-text"]');
    const warningElement = root.querySelector('[data-role="title-preview-warning"]');
    if (!titleInput || !frame || !iconElement || !textElement || !warningElement) {
      return;
    }

    const rawTitle = common.sanitizeTitle(
      titleInput.value,
      state.currentTarget ? state.currentTarget.title : ""
    );
    const iconInput = root.querySelector('input[name="iconKey"]:checked');
    const iconKey = iconInput ? iconInput.value : common.DEFAULT_ICON_KEY;
    const customIconInput = root.querySelector('input[name="iconText"]');
    const customOptionPreview = root.querySelector('[data-role="custom-icon-option-preview"]');
    const isTextIcon = iconKey === common.TEXT_ICON_KEY;
    const cleanIconText = common.cleanIconText(customIconInput?.value);
    const iconTextLength = common.getIconTextLength(cleanIconText);
    const previewIconText = common.normalizeIconText(cleanIconText) || "字";

    if (customIconInput) {
      customIconInput.required = isTextIcon;
      customIconInput.setCustomValidity(
        isTextIcon && (iconTextLength < 1 || iconTextLength > common.MAX_ICON_TEXT_LENGTH)
          ? `文字アイコンは1〜${common.MAX_ICON_TEXT_LENGTH}文字で入力してください。`
          : ""
      );
    }
    if (customOptionPreview) {
      customOptionPreview.textContent = previewIconText;
      customOptionPreview.dataset.iconLength = String(common.getIconTextLength(previewIconText));
    }

    if (isTextIcon) {
      iconElement.className = "esa-shortcuts-preview-icon esa-shortcuts-text-icon";
      iconElement.textContent = previewIconText;
      iconElement.dataset.iconLength = String(common.getIconTextLength(previewIconText));
    } else {
      iconElement.className = `esa-shortcuts-preview-icon ${getSidebarIconClass(iconKey)}`;
      iconElement.textContent = "";
      delete iconElement.dataset.iconLength;
    }
    textElement.textContent = rawTitle || "（未入力）";
    frame.style.width = `${Math.round(getSidebarItemWidth())}px`;

    const isOverflow = textElement.scrollWidth > textElement.clientWidth + 1;
    warningElement.hidden = !isOverflow;
  }

  function getFormFields(form) {
    return {
      iconKey: () => form.querySelector('input[name="iconKey"]:checked'),
      iconText: form.elements.namedItem("iconText"),
      shortcutId: form.elements.namedItem("shortcutId"),
      title: form.elements.namedItem("title"),
      url: form.elements.namedItem("url")
    };
  }

  function closeEditor() {
    const root = document.getElementById(IDS.modalRoot);
    if (root) {
      root.classList.remove("is-open");
    }
  }

  function ensureManageModal() {
    let root = document.getElementById(IDS.manageModalRoot);
    if (root) {
      return root;
    }
    root = document.createElement("div");
    root.id = IDS.manageModalRoot;
    root.className = "esa-shortcuts-modal-root";
    root.innerHTML = `
      <div class="esa-shortcuts-modal-backdrop" data-action="close-manage"></div>
      <div class="esa-shortcuts-modal" role="dialog" aria-modal="true" aria-labelledby="esa-shortcuts-manage-title">
        <div class="esa-shortcuts-modal-header">
          <h2 class="esa-shortcuts-modal-title" id="esa-shortcuts-manage-title">ショートカットを管理</h2>
          <button type="button" class="esa-shortcuts-close" data-action="close-manage" aria-label="閉じる">×</button>
        </div>
        <ul class="esa-shortcuts-manage-list" data-role="manage-list"></ul>
        <p class="esa-shortcuts-manage-empty" data-role="manage-empty" hidden>ショートカットはまだありません。</p>
        <div class="esa-shortcuts-form-actions">
          <button type="button" class="esa-shortcuts-secondary" data-action="close-manage">閉じる</button>
        </div>
      </div>
    `;
    root.querySelectorAll("[data-action='close-manage']").forEach((element) => {
      element.addEventListener("click", closeManageModal);
    });
    root.querySelector('[data-role="manage-list"]').addEventListener("click", handleManageClick);
    document.body.appendChild(root);
    return root;
  }

  function closeManageModal() {
    const root = document.getElementById(IDS.manageModalRoot);
    if (root) {
      root.classList.remove("is-open");
    }
  }

  function renderManageList(root) {
    const list = root.querySelector('[data-role="manage-list"]');
    const empty = root.querySelector('[data-role="manage-empty"]');
    if (!state.shortcuts.length) {
      list.innerHTML = "";
      list.hidden = true;
      empty.hidden = false;
      return;
    }
    empty.hidden = true;
    list.hidden = false;
    const total = state.shortcuts.length;
    list.innerHTML = state.shortcuts
      .map((shortcut, index) => {
        const kindLabel = shortcut.kind === common.SHORTCUT_KIND.category
          ? "フォルダ"
          : shortcut.kind === common.SHORTCUT_KIND.search
            ? "検索"
            : "記事";
        const target = common.getShortcutDisplayTarget(shortcut);
        const upDisabled = index === 0 ? "disabled" : "";
        const downDisabled = index === total - 1 ? "disabled" : "";
        return `
          <li class="esa-shortcuts-manage-item" data-shortcut-id="${shortcut.id}">
            <div class="esa-shortcuts-manage-reorder">
              <button type="button" class="esa-shortcuts-manage-move" data-action="move-up" data-id="${shortcut.id}" aria-label="上へ" title="上へ" ${upDisabled}>
                <i class="fa-solid fa-chevron-up" aria-hidden="true"></i>
              </button>
              <button type="button" class="esa-shortcuts-manage-move" data-action="move-down" data-id="${shortcut.id}" aria-label="下へ" title="下へ" ${downDisabled}>
                <i class="fa-solid fa-chevron-down" aria-hidden="true"></i>
              </button>
            </div>
            <a class="esa-shortcuts-manage-link" href="${shortcut.url}">
              ${renderShortcutPageIcon(shortcut, "esa-shortcuts-manage-icon")}
              <span class="esa-shortcuts-manage-text">
                <strong>${escapeHtml(shortcut.title)}</strong>
                <small><span class="esa-shortcuts-manage-kind">${kindLabel}</span>${escapeHtml(target)}</small>
              </span>
            </a>
            <button type="button" class="esa-shortcuts-manage-delete" data-action="delete" data-id="${shortcut.id}" aria-label="削除" title="削除">
              <i class="fa-solid fa-trash" aria-hidden="true"></i>
            </button>
          </li>
        `;
      })
      .join("");
  }

  async function moveManageShortcut(shortcutId, delta) {
    const index = state.shortcuts.findIndex((item) => item.id === shortcutId);
    const targetIndex = index + delta;
    if (index < 0 || targetIndex < 0 || targetIndex >= state.shortcuts.length) {
      return;
    }
    const reordered = [...state.shortcuts];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    await common.reorderShortcuts(state.team, reordered.map((shortcut) => shortcut.id));
    await refreshState();
    ensureUi();
    const root = document.getElementById(IDS.manageModalRoot);
    if (root) {
      renderManageList(root);
    }
  }

  async function handleManageClick(event) {
    const button = event.target.closest("button[data-action]");
    if (!button || button.disabled) {
      return;
    }
    const action = button.getAttribute("data-action");
    const shortcutId = button.getAttribute("data-id");
    if (action === "move-up") {
      await moveManageShortcut(shortcutId, -1);
      return;
    }
    if (action === "move-down") {
      await moveManageShortcut(shortcutId, 1);
      return;
    }
    if (action !== "delete") {
      return;
    }
    const shortcut = state.shortcuts.find((item) => item.id === shortcutId);
    if (!shortcut) {
      return;
    }
    if (!window.confirm(`「${shortcut.title}」を削除しますか？`)) {
      return;
    }
    await common.deleteShortcut(state.team, shortcutId);
    await refreshState();
    ensureUi();
    const root = document.getElementById(IDS.manageModalRoot);
    if (root) {
      renderManageList(root);
    }
  }

  function openManageModal() {
    const root = ensureManageModal();
    renderManageList(root);
    root.classList.add("is-open");
  }

  function openEditor() {
    const root = ensureModal();
    const form = root.querySelector("form");
    const fields = getFormFields(form);
    const currentShortcut = getCurrentShortcut();
    if (!state.currentTarget) {
      return;
    }
    const shortcutIcon = currentShortcut
      ? common.getShortcutIcon(currentShortcut)
      : common.getShortcutIcon({ iconKey: state.currentTarget.defaultIconKey });
    fields.shortcutId.value = currentShortcut ? currentShortcut.id : "";
    fields.title.value = currentShortcut
      ? currentShortcut.title
      : state.currentTarget.title;
    fields.url.value = state.currentTarget.url;
    root.querySelector(".esa-shortcuts-modal-title").textContent = currentShortcut
      ? "ショートカットを編集"
      : "ショートカットを追加";
    const deleteButton = root.querySelector("[data-action='delete-shortcut']");
    deleteButton.hidden = !currentShortcut;
    deleteButton.disabled = false;
    root.querySelector(".esa-shortcuts-icon-grid").innerHTML = renderIconOptions(
      shortcutIcon.key,
      shortcutIcon.type,
      shortcutIcon.text
    );
    updateTitlePreview(root);
    root.classList.add("is-open");
    fields.title.focus();
    fields.title.select();
  }

  async function handleEditorDelete(event) {
    const button = event.currentTarget;
    const root = button.closest(".esa-shortcuts-modal-root");
    const form = root?.querySelector("form");
    const shortcutId = form?.elements.namedItem("shortcutId")?.value;
    const shortcut = state.shortcuts.find((item) => item.id === shortcutId);
    if (!shortcut || button.disabled) {
      return;
    }
    if (!window.confirm(`「${shortcut.title}」を削除しますか？`)) {
      return;
    }

    button.disabled = true;
    try {
      await common.deleteShortcut(state.team, shortcut.id);
      await refreshState();
      ensureUi();
      closeEditor();
    } catch (error) {
      console.error("[esa-shortcuts] Failed to delete shortcut", error);
      window.alert("ショートカットを削除できませんでした。もう一度お試しください。");
    } finally {
      button.disabled = false;
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = getFormFields(form);
    if (!state.currentTarget) {
      return;
    }
    const selectedIconKey = fields.iconKey() ? fields.iconKey().value : common.DEFAULT_ICON_KEY;
    const isTextIcon = selectedIconKey === common.TEXT_ICON_KEY;
    const payload = {
      id: fields.shortcutId.value,
      iconType: isTextIcon ? common.ICON_TYPE.text : common.ICON_TYPE.preset,
      iconKey: isTextIcon ? "" : selectedIconKey,
      iconText: isTextIcon ? common.cleanIconText(fields.iconText?.value) : "",
      title: fields.title.value,
      url: fields.url.value,
      kind: state.currentTarget.kind,
      matchKey: state.currentTarget.matchKey,
      targetPath: state.currentTarget.targetPath,
      postNumber: state.currentTarget.postNumber,
      searchQuery: state.currentTarget.searchQuery || "",
      fallbackTitle: state.currentTarget.title
    };

    await common.upsertShortcut(state.team, payload);
    await refreshState();
    ensureUi();
    closeEditor();
  }

  function ensureUi() {
    state.currentTarget = deriveCurrentTarget();
    ensureSidebarShortcuts();
    ensurePostViewerActions();
    ensurePageAction();
    ensureCopyMarkdownButton();
  }

  async function handleLocationChange() {
    const nextHref = location.href;
    if (nextHref === state.lastHref) {
      return;
    }
    state.lastHref = nextHref;
    await refreshState();
    scheduleEnsureUi(10);
  }

  async function handleStorageChange(changes, areaName) {
    if (areaName !== "local" || !changes[common.STORAGE_KEY]) {
      return;
    }
    await refreshState();
    ensureUi();
  }

  async function bootstrap() {
    state.lastHref = location.href;
    await refreshState();
    ensureUi();
    chrome.storage.onChanged.addListener(handleStorageChange);
    new MutationObserver(() => scheduleEnsureUi(60)).observe(document.documentElement, {
      childList: true,
      subtree: true
    });
    state.hrefPollTimer = window.setInterval(handleLocationChange, 1000);
  }

  bootstrap();
})();
