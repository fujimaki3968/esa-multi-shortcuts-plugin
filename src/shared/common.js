(function initEsaShortcutCommon(global) {
  const STORAGE_KEY = "shortcutsByTeam";
  const DEFAULT_ICON_KEY = "home";
  const ICON_TYPE = {
    preset: "preset",
    text: "text"
  };
  const MAX_ICON_TEXT_LENGTH = 3;
  const TEXT_ICON_KEY = "__text__";
  const SHORTCUT_KIND = {
    page: "page",
    category: "category",
    search: "search"
  };
  const ICONS = [
    {
      key: "home",
      label: "ホーム",
      svg:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5v8a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 13 19.5V15h-2v4.5A1.5 1.5 0 0 1 9.5 21h-5A1.5 1.5 0 0 1 3 19.5z"/></svg>'
    },
    {
      key: "folder",
      label: "フォルダ",
      svg:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2h6.5A2.5 2.5 0 0 1 21 9.5v7A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5z"/></svg>'
    },
    {
      key: "book",
      label: "ブック",
      svg:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4.5A2.5 2.5 0 0 1 8.5 2H19v17H8.5A2.5 2.5 0 0 0 6 21.5zm0 0V21.5H5A2 2 0 0 1 3 19.5V6.5A2 2 0 0 1 5 4.5z"/></svg>'
    },
    {
      key: "star",
      label: "スター",
      svg:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.75 2.55 5.16 5.7.83-4.12 4.01.97 5.68L12 16.76l-5.1 2.67.97-5.68L3.75 9.74l5.7-.83z"/></svg>'
    },
    {
      key: "lightbulb",
      label: "アイデア",
      svg:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a7 7 0 0 1 4.95 11.95c-.88.89-1.45 1.67-1.7 2.8H8.75c-.25-1.13-.82-1.91-1.7-2.8A7 7 0 0 1 12 3m-2.5 16h5a2.5 2.5 0 0 1-5 0"/></svg>'
    },
    {
      key: "clipboard",
      label: "メモ",
      svg:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4.5a2.5 2.5 0 0 1 5 0H17A2 2 0 0 1 19 6.5v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-12A2 2 0 0 1 7 4.5zm0 0h5"/></svg>'
    },
    {
      key: "search",
      label: "検索",
      svg:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3a7 7 0 1 1-4.95 11.95A7 7 0 0 1 10 3m0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10m5.5 9.5 5 5-1.5 1.5-5-5z"/></svg>'
    },
    {
      key: "bookmark",
      label: "ブックマーク",
      svg:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>'
    },
    {
      key: "tag",
      label: "タグ",
      svg:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.59 3H4a1 1 0 0 0-1 1v6.59a1 1 0 0 0 .29.71l8.41 8.41a2 2 0 0 0 2.83 0l6.59-6.59a2 2 0 0 0 0-2.83L11.29 3.29A1 1 0 0 0 10.59 3M7.5 8.5a1 1 0 1 1 0-2 1 1 0 0 1 0 2"/></svg>'
    },
    {
      key: "flag",
      label: "フラグ",
      svg:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3v18h2v-7h4l1 2h7V5h-7l-1-2z"/></svg>'
    },
    {
      key: "bell",
      label: "ベル",
      svg:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a6 6 0 0 0-6 6v4l-2 3v2h16v-2l-2-3V8a6 6 0 0 0-6-6m-2 18a2 2 0 0 0 4 0z"/></svg>'
    },
    {
      key: "heart",
      label: "ハート",
      svg:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-4.5-9.5-9.2C.8 8 3 4 7 4c2 0 3.7 1 5 2.5C13.3 5 15 4 17 4c4 0 6.2 4 4.5 7.8C19 16.5 12 21 12 21"/></svg>'
    },
    {
      key: "fire",
      label: "炎",
      svg:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 2c.5 2.5-.5 4-1.8 5.3C10 9 8 10.6 8 13.5a6 6 0 0 0 12 .5c0-2.6-1.4-4.7-3-6.2.2 1.3-.3 2.4-1.2 2.9.3-3-1-6.2-2.3-8.7"/></svg>'
    },
    {
      key: "rocket",
      label: "ロケット",
      svg:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2c4 1 7 4 8 8l-5 5-4-4zM9.5 10 14 14.5l-2 2-2-1-2 2-2.5-2.5 2-2-1-2zM5 17c-1 1-1 3-1 4 1 0 3 0 4-1z"/></svg>'
    },
    {
      key: "tasks",
      label: "タスク",
      svg:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14v4H5zm0 6h14v4H5zm0 6h14v4H5zM7 6h2m-2 6h2m-2 6h2"/></svg>'
    },
    ...[0, 1, 2, 3, 4, 5].map((digit) => ({
      key: `num${digit}`,
      label: String(digit),
      svg: `<svg viewBox="0 0 24 24" aria-hidden="true"><text x="12" y="17" text-anchor="middle" font-size="16" font-weight="700" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" fill="currentColor">${digit}</text></svg>`
    }))
  ];

  const PRIMARY_ICON_COUNT = 6;

  function isEsaUrl(input) {
    try {
      const url = new URL(input);
      return /^https:\/\/.+\.esa\.io\/.+/.test(url.href) || /^https:\/\/.+\.esa\.io\/?$/.test(url.href);
    } catch (error) {
      return false;
    }
  }

  function getTeamFromUrl(input) {
    try {
      const url = new URL(input);
      const match = url.hostname.match(/^([^.]+)\.esa\.io$/);
      return match ? match[1] : "";
    } catch (error) {
      return "";
    }
  }

  function normalizeHashPath(rawPath) {
    const value = String(rawPath || "").trim();
    if (!value) {
      return "";
    }

    let decoded = value;
    try {
      decoded = decodeURIComponent(value);
    } catch (error) {
      decoded = value;
    }

    decoded = decoded.replace(/^\/+/, "").replace(/\/+$/, "");
    return decoded;
  }

  function getCategoryPathFromUrl(input) {
    try {
      const url = new URL(input);
      const hash = url.hash.replace(/^#/, "");
      if (!hash.startsWith("path=")) {
        return "";
      }

      const params = new URLSearchParams(hash);
      return normalizeHashPath(params.get("path") || "");
    } catch (error) {
      return "";
    }
  }

  function normalizeSearchQuery(rawQuery) {
    return String(rawQuery || "").replace(/\+/g, " ").replace(/\s+/g, " ").trim();
  }

  function getSearchQueryFromUrl(input) {
    try {
      const url = new URL(input);
      if (!/\/posts\/?$/.test(url.pathname)) {
        return "";
      }
      const raw = url.searchParams.get("q");
      if (raw === null) {
        return "";
      }
      return normalizeSearchQuery(raw);
    } catch (error) {
      return "";
    }
  }

  function buildSearchUrl(query, fallbackOrigin) {
    const normalized = normalizeSearchQuery(query);
    if (!normalized) {
      return "";
    }
    const origin = fallbackOrigin || location.origin;
    const url = new URL(origin);
    url.pathname = "/posts";
    url.search = `?q=${encodeURIComponent(normalized)}`;
    url.hash = "";
    return url.toString();
  }

  function getPostNumberFromUrl(input) {
    try {
      const url = new URL(input);
      const match = url.pathname.match(/^\/posts\/(\d+)(?:\/|$)/);
      return match ? match[1] : "";
    } catch (error) {
      return "";
    }
  }

  function normalizeUrl(input) {
    try {
      const url = new URL(input);
      url.hash = "";
      if (url.pathname.length > 1) {
        url.pathname = url.pathname.replace(/\/+$/, "");
      }
      return url.toString();
    } catch (error) {
      return input;
    }
  }

  function buildCategoryUrl(input, fallbackOrigin) {
    const path = normalizeHashPath(input);
    if (!path) {
      return "";
    }

    const origin = fallbackOrigin || location.origin;
    const url = new URL(origin);
    url.pathname = "/";
    url.hash = `path=${encodeURIComponent(`/${path}`)}`;
    return url.toString();
  }

  function inferShortcutKind(shortcut) {
    if (shortcut.kind === SHORTCUT_KIND.search || shortcut.searchQuery || (shortcut.kind !== SHORTCUT_KIND.category && shortcut.kind !== SHORTCUT_KIND.page && getSearchQueryFromUrl(shortcut.url || ""))) {
      return SHORTCUT_KIND.search;
    }
    if (shortcut.kind === SHORTCUT_KIND.category || shortcut.targetPath || getCategoryPathFromUrl(shortcut.url || "")) {
      return SHORTCUT_KIND.category;
    }
    return SHORTCUT_KIND.page;
  }

  function getShortcutMatchKey(shortcut) {
    const kind = inferShortcutKind(shortcut);
    if (kind === SHORTCUT_KIND.category) {
      return normalizeHashPath(shortcut.matchKey || shortcut.targetPath || getCategoryPathFromUrl(shortcut.url || ""));
    }
    if (kind === SHORTCUT_KIND.search) {
      return normalizeSearchQuery(shortcut.matchKey || shortcut.searchQuery || getSearchQueryFromUrl(shortcut.url || ""));
    }
    return String(shortcut.matchKey || shortcut.postNumber || getPostNumberFromUrl(shortcut.url || "")).trim();
  }

  function getShortcutDisplayTarget(shortcut) {
    const kind = inferShortcutKind(shortcut);
    if (kind === SHORTCUT_KIND.category) {
      return normalizeHashPath(shortcut.targetPath || getCategoryPathFromUrl(shortcut.url || ""));
    }
    if (kind === SHORTCUT_KIND.search) {
      return normalizeSearchQuery(shortcut.searchQuery || getSearchQueryFromUrl(shortcut.url || ""));
    }
    return normalizeUrl(shortcut.url || "");
  }

  function sanitizeTitle(input, fallback) {
    const raw = String(input || "").replace(/\s+/g, " ").trim();
    if (raw) {
      return raw.slice(0, 60);
    }
    return String(fallback || "ショートカット").slice(0, 60);
  }

  function cleanIconText(input) {
    return String(input || "")
      .normalize("NFC")
      .replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "")
      .replace(/\s+/gu, "")
      .trim();
  }

  function splitIconText(input) {
    const value = cleanIconText(input);
    if (!value) {
      return [];
    }
    if (typeof Intl.Segmenter === "function") {
      const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
      return [...segmenter.segment(value)].map((segment) => segment.segment);
    }
    return Array.from(value);
  }

  function getIconTextLength(input) {
    return splitIconText(input).length;
  }

  function normalizeIconText(input) {
    return splitIconText(input).slice(0, MAX_ICON_TEXT_LENGTH).join("");
  }

  function getShortcutIcon(shortcut) {
    const iconText = normalizeIconText(shortcut?.iconText);
    if (shortcut?.iconType === ICON_TYPE.text && iconText) {
      return {
        type: ICON_TYPE.text,
        key: "",
        text: iconText,
        textLength: getIconTextLength(iconText),
        label: iconText,
        svg: ""
      };
    }
    const icon = getIcon(shortcut?.iconKey);
    return {
      type: ICON_TYPE.preset,
      key: icon.key,
      text: "",
      textLength: 0,
      label: icon.label,
      svg: icon.svg
    };
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function renderShortcutIcon(shortcut) {
    const icon = getShortcutIcon(shortcut);
    if (icon.type === ICON_TYPE.text) {
      return `<span class="esa-shortcuts-text-icon" data-icon-length="${icon.textLength}" aria-hidden="true">${escapeHtml(icon.text)}</span>`;
    }
    return icon.svg;
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function createId() {
    return "shortcut_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  }

  function sortShortcuts(shortcuts) {
    return [...shortcuts].sort((left, right) => {
      if (left.order !== right.order) {
        return left.order - right.order;
      }
      return left.createdAt.localeCompare(right.createdAt);
    });
  }

  function normalizeShortcut(shortcut, index, team) {
    const shortcutIcon = getShortcutIcon(shortcut);
    const kind = inferShortcutKind(shortcut);
    const targetPath = kind === SHORTCUT_KIND.category
      ? normalizeHashPath(shortcut.targetPath || getCategoryPathFromUrl(shortcut.url || ""))
      : "";
    const postNumber = kind === SHORTCUT_KIND.page
      ? String(shortcut.postNumber || getPostNumberFromUrl(shortcut.url || "")).trim()
      : "";
    const searchQuery = kind === SHORTCUT_KIND.search
      ? normalizeSearchQuery(shortcut.searchQuery || getSearchQueryFromUrl(shortcut.url || ""))
      : "";
    const matchKey = getShortcutMatchKey({
      ...shortcut,
      kind,
      targetPath,
      postNumber,
      searchQuery
    });
    let url;
    if (kind === SHORTCUT_KIND.category) {
      url = buildCategoryUrl(targetPath, shortcut.url || "");
    } else if (kind === SHORTCUT_KIND.search) {
      url = buildSearchUrl(searchQuery, shortcut.url || "");
    } else {
      url = normalizeUrl(shortcut.url || "");
    }
    return {
      id: shortcut.id || createId(),
      team: shortcut.team || team,
      kind,
      matchKey,
      targetPath,
      postNumber,
      searchQuery,
      url,
      title: sanitizeTitle(shortcut.title, "ショートカット"),
      iconType: shortcutIcon.type,
      iconKey: shortcutIcon.key,
      iconText: shortcutIcon.text,
      order: Number.isFinite(shortcut.order) ? shortcut.order : index,
      createdAt: shortcut.createdAt || nowIso(),
      updatedAt: shortcut.updatedAt || shortcut.createdAt || nowIso()
    };
  }

  function getIcon(iconKey) {
    return ICONS.find((icon) => icon.key === iconKey) || ICONS[0];
  }

  function renderIcon(iconKey) {
    const icon = getIcon(iconKey);
    return icon.svg;
  }

  async function getStorageRoot() {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    return result[STORAGE_KEY] || {};
  }

  async function saveStorageRoot(shortcutsByTeam) {
    await chrome.storage.local.set({ [STORAGE_KEY]: shortcutsByTeam });
    return shortcutsByTeam;
  }

  async function getAllShortcutsByTeam() {
    const data = await getStorageRoot();
    const normalized = {};
    for (const [team, shortcuts] of Object.entries(data)) {
      normalized[team] = sortShortcuts(
        (shortcuts || [])
          .map((shortcut, index) => normalizeShortcut(shortcut, index, team))
          .filter((shortcut) => shortcut.url)
      );
    }
    return normalized;
  }

  async function getTeamShortcuts(team) {
    const all = await getAllShortcutsByTeam();
    return all[team] || [];
  }

  async function findShortcutByUrl(team, url) {
    const normalizedUrl = normalizeUrl(url);
    const shortcuts = await getTeamShortcuts(team);
    return shortcuts.find((shortcut) => shortcut.url === normalizedUrl) || null;
  }

  function matchesShortcut(shortcut, target) {
    if (!shortcut || !target) {
      return false;
    }
    return inferShortcutKind(shortcut) === target.kind && getShortcutMatchKey(shortcut) === target.matchKey;
  }

  function findMatchingShortcut(shortcuts, target) {
    return (shortcuts || []).find((shortcut) => matchesShortcut(shortcut, target)) || null;
  }

  async function upsertShortcut(team, draft) {
    const all = await getAllShortcutsByTeam();
    const list = all[team] ? [...all[team]] : [];
    const title = sanitizeTitle(draft.title, draft.fallbackTitle || "ショートカット");
    const shortcutIcon = getShortcutIcon(draft);
    const timestamp = nowIso();
    const kind = draft.kind === SHORTCUT_KIND.category
      ? SHORTCUT_KIND.category
      : draft.kind === SHORTCUT_KIND.search
        ? SHORTCUT_KIND.search
        : SHORTCUT_KIND.page;
    const targetPath = kind === SHORTCUT_KIND.category ? normalizeHashPath(draft.targetPath) : "";
    const postNumber = kind === SHORTCUT_KIND.page ? String(draft.postNumber || getPostNumberFromUrl(draft.url || "")).trim() : "";
    const searchQuery = kind === SHORTCUT_KIND.search
      ? normalizeSearchQuery(draft.searchQuery || getSearchQueryFromUrl(draft.url || ""))
      : "";
    const matchKey = getShortcutMatchKey({
      kind,
      matchKey: draft.matchKey,
      targetPath,
      postNumber,
      searchQuery,
      url: draft.url
    });
    let normalizedUrl;
    if (kind === SHORTCUT_KIND.category) {
      normalizedUrl = buildCategoryUrl(targetPath || matchKey, draft.url || "");
    } else if (kind === SHORTCUT_KIND.search) {
      normalizedUrl = buildSearchUrl(searchQuery || matchKey, draft.url || "");
    } else {
      normalizedUrl = normalizeUrl(draft.url || "");
    }
    const existingIndex = list.findIndex(
      (shortcut) => shortcut.id === draft.id || matchesShortcut(shortcut, { kind, matchKey })
    );

    if (existingIndex >= 0) {
      const current = list[existingIndex];
      list[existingIndex] = {
        ...current,
        kind,
        matchKey,
        targetPath,
        postNumber,
        searchQuery,
        url: normalizedUrl,
        title,
        iconType: shortcutIcon.type,
        iconKey: shortcutIcon.key,
        iconText: shortcutIcon.text,
        updatedAt: timestamp
      };
    } else {
      const maxOrder = list.reduce((currentMax, shortcut) => Math.max(currentMax, shortcut.order), -1);
      list.push(
        normalizeShortcut(
          {
            id: draft.id || createId(),
            team,
            kind,
            matchKey,
            targetPath,
            postNumber,
            searchQuery,
            url: normalizedUrl,
            title,
            iconType: shortcutIcon.type,
            iconKey: shortcutIcon.key,
            iconText: shortcutIcon.text,
            order: maxOrder + 1,
            createdAt: timestamp,
            updatedAt: timestamp
          },
          list.length,
          team
        )
      );
    }

    all[team] = sortShortcuts(list).map((shortcut, index) => ({
      ...shortcut,
      order: index
    }));
    await saveStorageRoot(all);
    return all[team];
  }

  async function deleteShortcut(team, shortcutId) {
    const all = await getAllShortcutsByTeam();
    const list = (all[team] || []).filter((shortcut) => shortcut.id !== shortcutId);
    all[team] = list.map((shortcut, index) => ({
      ...shortcut,
      order: index,
      updatedAt: shortcut.updatedAt || nowIso()
    }));
    await saveStorageRoot(all);
    return all[team];
  }

  async function reorderShortcuts(team, orderedIds) {
    const all = await getAllShortcutsByTeam();
    const list = all[team] || [];
    const orderMap = new Map();
    orderedIds.forEach((id, index) => orderMap.set(id, index));
    const sorted = [...list].sort((left, right) => {
      const leftOrder = orderMap.has(left.id) ? orderMap.get(left.id) : Number.MAX_SAFE_INTEGER;
      const rightOrder = orderMap.has(right.id) ? orderMap.get(right.id) : Number.MAX_SAFE_INTEGER;
      if (leftOrder !== rightOrder) {
        return leftOrder - rightOrder;
      }
      return left.order - right.order;
    });

    all[team] = sorted.map((shortcut, index) => ({
      ...shortcut,
      order: index,
      updatedAt: nowIso()
    }));
    await saveStorageRoot(all);
    return all[team];
  }

  function sortTeams(shortcutsByTeam, preferredTeam) {
    return Object.keys(shortcutsByTeam).sort((left, right) => {
      if (left === preferredTeam) {
        return -1;
      }
      if (right === preferredTeam) {
        return 1;
      }
      return left.localeCompare(right);
    });
  }

  global.EsaShortcutCommon = {
    buildCategoryUrl,
    buildSearchUrl,
    getSearchQueryFromUrl,
    STORAGE_KEY,
    DEFAULT_ICON_KEY,
    ICON_TYPE,
    ICONS,
    MAX_ICON_TEXT_LENGTH,
    TEXT_ICON_KEY,
    cleanIconText,
    createId,
    deleteShortcut,
    findMatchingShortcut,
    findShortcutByUrl,
    getCategoryPathFromUrl,
    getAllShortcutsByTeam,
    getIcon,
    getIconTextLength,
    getPostNumberFromUrl,
    getShortcutDisplayTarget,
    getShortcutMatchKey,
    getTeamFromUrl,
    getTeamShortcuts,
    getShortcutIcon,
    isEsaUrl,
    matchesShortcut,
    normalizeUrl,
    normalizeIconText,
    PRIMARY_ICON_COUNT,
    renderIcon,
    renderShortcutIcon,
    reorderShortcuts,
    sanitizeTitle,
    SHORTCUT_KIND,
    sortTeams,
    upsertShortcut
  };
})(globalThis);
