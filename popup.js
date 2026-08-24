const STORAGE_KEY = "linkstash_groups";

const toggleAddBtn = document.getElementById("toggleAddBtn");
const toggleAddText = document.getElementById("toggleAddText");
const addPanel = document.getElementById("addPanel");
const globalSearch = document.getElementById("globalSearch");

const groupSelect = document.getElementById("groupSelect");
const urlInput = document.getElementById("urlInput");
const titleInput = document.getElementById("titleInput");
const aliasInput = document.getElementById("aliasInput");
const addLinkBtn = document.getElementById("addLinkBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const linkFormLabel = document.getElementById("linkFormLabel");
const newGroupInput = document.getElementById("newGroupInput");
const newGroupLabel = document.getElementById("newGroupLabel");
const addGroupBtn = document.getElementById("addGroupBtn");
const saveTabBtn = document.getElementById("saveTabBtn");
const groupsList = document.getElementById("groupsList");
const emptyState = document.getElementById("emptyState");

const varNameInput = document.getElementById("varNameInput");
const varValueInput = document.getElementById("varValueInput");
const addVarBtn = document.getElementById("addVarBtn");
const varList = document.getElementById("varList");
const varLabel = document.getElementById("varLabel");
const varHint = document.getElementById("varHint");

const exportLabel = document.getElementById("exportLabel");
const exportBtn = document.getElementById("exportBtn");
const importBtn = document.getElementById("importBtn");
const importFileInput = document.getElementById("importFileInput");

let groups = [];
let variables = [];
const groupQueries = {};

let editingLinkId = null;
let editingGroupId = null;

let kbdSelectedIndex = -1;

function safeListen(el, event, handler) {
  if (!el) {
    console.error("Element not found for listener:", event);
    return;
  }
  el.addEventListener(event, handler);
}

function applyStaticStrings() {
  document.documentElement.lang = isID ? "id" : "en";
  toggleAddText.textContent = T.toggleAdd;
  toggleAddBtn.title = T.toggleAdd;
  globalSearch.placeholder = T.searchPlaceholder;

  newGroupLabel.textContent = T.newGroupLabel;
  newGroupInput.placeholder = T.newGroupPlaceholder;
  addGroupBtn.textContent = T.addGroupBtn;

  varLabel.textContent = T.varLabel;
  varHint.innerHTML = T.varHint;
  varNameInput.placeholder = T.varNamePlaceholder;
  varValueInput.placeholder = T.varValuePlaceholder;
  addVarBtn.textContent = T.addVarBtn;

  urlInput.placeholder = T.urlPlaceholder;
  titleInput.placeholder = T.titlePlaceholder;
  aliasInput.placeholder = T.aliasPlaceholder;
  saveTabBtn.textContent = T.saveTabBtn;
  cancelEditBtn.textContent = T.cancelEditBtn;

  exportLabel.textContent = T.exportLabel;
  exportBtn.textContent = T.exportBtn;
  importBtn.textContent = T.importBtn;

  emptyState.innerHTML = T.emptyState;
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function normalizeUrl(raw) {
  const v = raw.trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) return v;
  if (/^\{[\w.-]+\}/.test(v)) return v;
  if (/^[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(v)) return "https://" + v;
  return v;
}

function sanitizeVarName(raw) {
  return raw.trim().replace(/[{}]/g, "").replace(/\s+/g, "_");
}

function resolveVars(str) {
  if (!str) return str;
  return str.replace(/\{([\w.-]+)\}/g, (match, name) => {
    const v = variables.find((x) => x.name.toLowerCase() === name.toLowerCase());
    return v ? v.value : match;
  });
}

function load() {
  chrome.storage.local.get([STORAGE_KEY], (res) => {
    const data = res[STORAGE_KEY];
    if (Array.isArray(data)) {
      groups = data;
      variables = [];
    } else if (data && typeof data === "object") {
      groups = Array.isArray(data.groups) ? data.groups : [];
      variables = Array.isArray(data.variables) ? data.variables : [];
    } else {
      groups = [];
      variables = [];
    }
    groups.forEach((g) => {
      g.links.forEach((l) => {
        if (typeof l.alias !== "string") l.alias = "";
      });
    });
    render();
    renderVars();
  });
}

function save() {
  chrome.storage.local.set({ [STORAGE_KEY]: { groups, variables } });
}

safeListen(toggleAddBtn, "click", () => {
  const willShow = addPanel.classList.contains("hidden");
  addPanel.classList.toggle("hidden", !willShow);
  toggleAddBtn.classList.toggle("active", willShow);
  if (willShow) {
    newGroupInput.focus();
  } else {
    exitEditMode();
  }
});

function enterEditMode(groupId, link) {
  editingGroupId = groupId;
  editingLinkId = link.id;

  groupSelect.value = groupId;
  urlInput.value = link.url || "";
  titleInput.value = link.title || "";
  aliasInput.value = link.alias || "";

  linkFormLabel.textContent = T.linkFormLabelEdit;
  addLinkBtn.textContent = T.addLinkBtnEdit;
  cancelEditBtn.classList.remove("hidden");

  addPanel.classList.remove("hidden");
  toggleAddBtn.classList.add("active");
  urlInput.focus();
}

function exitEditMode() {
  editingGroupId = null;
  editingLinkId = null;
  urlInput.value = "";
  titleInput.value = "";
  aliasInput.value = "";
  linkFormLabel.textContent = T.linkFormLabelAdd;
  addLinkBtn.textContent = T.addLinkBtnAdd;
  cancelEditBtn.classList.add("hidden");
}

safeListen(cancelEditBtn, "click", () => {
  exitEditMode();
});

function renderVars() {
  varList.innerHTML = "";
  if (variables.length === 0) {
    const li = document.createElement("li");
    li.className = "var-empty";
    li.textContent = T.varEmpty;
    varList.appendChild(li);
    return;
  }
  variables.forEach((v) => {
    const li = document.createElement("li");
    li.className = "var-item";

    const chip = document.createElement("span");
    chip.className = "var-chip";
    chip.textContent = `{${v.name}}`;

    const val = document.createElement("span");
    val.className = "var-value";
    val.textContent = v.value;
    val.title = v.value;

    const editBtn = document.createElement("button");
    editBtn.className = "icon-btn";
    editBtn.title = T.varEditTitle;
    editBtn.textContent = "✎";
    editBtn.addEventListener("click", () => {
      const next = prompt(T.varEditPrompt(v.name), v.value);
      if (next !== null) {
        v.value = next;
        save();
        renderVars();
        render();
      }
    });

    const delBtn = document.createElement("button");
    delBtn.className = "icon-btn danger";
    delBtn.title = T.varDeleteTitle;
    delBtn.textContent = "✕";
    delBtn.addEventListener("click", () => {
      variables = variables.filter((x) => x.id !== v.id);
      save();
      renderVars();
      render();
    });

    li.append(chip, val, editBtn, delBtn);
    varList.appendChild(li);
  });
}

safeListen(addVarBtn, "click", () => {
  const name = sanitizeVarName(varNameInput.value);
  const value = varValueInput.value;
  if (!name) {
    alert(T.varNameEmptyAlert);
    return;
  }
  const existing = variables.find((v) => v.name.toLowerCase() === name.toLowerCase());
  if (existing) {
    existing.value = value;
  } else {
    variables.push({ id: uid(), name, value });
  }
  varNameInput.value = "";
  varValueInput.value = "";
  save();
  renderVars();
  render();
});

safeListen(varValueInput, "keydown", (e) => {
  if (e.key === "Enter") addVarBtn.click();
});

function byNameAsc(a, b) {
  return a.name.localeCompare(b.name, "id", { sensitivity: "base" });
}

function render() {
  const sortedGroups = [...groups].sort(byNameAsc);

  groupSelect.innerHTML = "";
  if (sortedGroups.length === 0) {
    const opt = document.createElement("option");
    opt.textContent = T.groupSelectEmpty;
    opt.disabled = true;
    opt.selected = true;
    groupSelect.appendChild(opt);
  } else {
    sortedGroups.forEach((g) => {
      const opt = document.createElement("option");
      opt.value = g.id;
      opt.textContent = g.name;
      groupSelect.appendChild(opt);
    });
    if (editingGroupId) groupSelect.value = editingGroupId;
  }

  emptyState.hidden = groups.length > 0;
  groupsList.innerHTML = "";

  sortedGroups.forEach((g) => {
    const card = document.createElement("div");
    card.className = "group-card" + (g.collapsed ? " collapsed" : "");
    card.dataset.name = g.name.toLowerCase();
    card.dataset.groupId = g.id;

    const head = document.createElement("div");
    head.className = "group-head";

    const left = document.createElement("div");
    left.className = "group-head-left";

    const caret = document.createElement("span");
    caret.className = "group-caret" + (g.collapsed ? " collapsed" : "");
    caret.textContent = "▾";

    const name = document.createElement("span");
    name.className = "group-name";
    name.textContent = g.name;

    const count = document.createElement("span");
    count.className = "group-count";
    count.textContent = `(${g.links.length})`;

    left.append(caret, name, count);

    const actions = document.createElement("div");
    actions.className = "group-actions";

    const renameBtn = document.createElement("button");
    renameBtn.className = "icon-btn";
    renameBtn.title = T.renameGroupTitle;
    renameBtn.textContent = "✎";
    renameBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const next = prompt(T.renameGroupPrompt, g.name);
      if (next && next.trim()) {
        g.name = next.trim();
        save();
        render();
      }
    });

    const delGroupBtn = document.createElement("button");
    delGroupBtn.className = "icon-btn danger";
    delGroupBtn.title = T.deleteGroupTitle;
    delGroupBtn.textContent = "🗑";
    delGroupBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (confirm(T.deleteGroupConfirm(g.name))) {
        groups = groups.filter((x) => x.id !== g.id);
        delete groupQueries[g.id];
        save();
        render();
      }
    });

    actions.append(renameBtn, delGroupBtn);
    head.append(left, actions);
    head.addEventListener("click", () => {
      g.collapsed = !g.collapsed;
      save();
      render();
    });

    card.appendChild(head);

    const body = document.createElement("div");
    body.className = "group-body";

    const searchWrap = document.createElement("div");
    searchWrap.className = "group-search";
    const searchInput = document.createElement("input");
    searchInput.type = "text";
    searchInput.placeholder = T.groupSearchPlaceholder;
    searchInput.value = groupQueries[g.id] || "";
    searchInput.addEventListener("click", (e) => e.stopPropagation());
    searchInput.addEventListener("input", (e) => {
      groupQueries[g.id] = e.target.value;
      applyFilters();
    });
    searchWrap.appendChild(searchInput);
    body.appendChild(searchWrap);

    const ul = document.createElement("ul");
    ul.className = "link-list";

    if (g.links.length === 0) {
      const li = document.createElement("li");
      li.className = "link-empty";
      li.textContent = T.linkEmpty;
      ul.appendChild(li);
    } else {
      const sortedLinks = [...g.links].sort((a, b) =>
        (a.title || a.url).localeCompare(b.title || b.url, "id", { sensitivity: "base" })
      );
      sortedLinks.forEach((link) => {
        const li = document.createElement("li");
        li.className = "link-item" + (link.id === editingLinkId ? " editing" : "");
        li.dataset.search = ((link.title || "") + " " + (link.alias || "") + " " + link.url).toLowerCase();
        li.dataset.linkId = link.id;

        const main = document.createElement("div");
        main.className = "link-main";
        const resolvedUrl = resolveVars(link.url);
        main.title = T.openLinkTitlePrefix + resolvedUrl;

        const t = document.createElement("span");
        t.className = "link-title";
        t.textContent = link.title || link.url;

        if (link.alias) {
          const a = document.createElement("span");
          a.className = "link-alias";
          a.textContent = `${T.akaPrefix} ${link.alias}`;
          t.appendChild(document.createTextNode(" "));
          t.appendChild(a);
        }

        const u = document.createElement("span");
        u.className = "link-url";
        u.textContent = link.url;

        main.append(t, u);
        main.addEventListener("click", () => {
          chrome.tabs.create({ url: resolveVars(link.url) });
        });

        const editBtn = document.createElement("button");
        editBtn.className = "icon-btn";
        editBtn.title = T.editLinkTitle;
        editBtn.textContent = "✎";
        editBtn.addEventListener("click", () => {
          enterEditMode(g.id, link);
        });

        const delBtn = document.createElement("button");
        delBtn.className = "icon-btn danger";
        delBtn.title = T.deleteLinkTitle;
        delBtn.textContent = "✕";
        delBtn.addEventListener("click", () => {
          if (!confirm(T.deleteLinkConfirm(link.title || link.url))) return;
          if (link.id === editingLinkId) exitEditMode();
          g.links = g.links.filter((x) => x.id !== link.id);
          save();
          render();
        });

        li.append(main, editBtn, delBtn);
        ul.appendChild(li);
      });
    }

    body.appendChild(ul);
    card.appendChild(body);
    groupsList.appendChild(card);
  });

  applyFilters();
}

function applyFilters() {
  const globalQuery = globalSearch.value.trim().toLowerCase();
  const cards = groupsList.querySelectorAll(".group-card");

  cards.forEach((card) => {
    const groupNameMatchesGlobal = !globalQuery || card.dataset.name.includes(globalQuery);
    const localQuery = (groupQueries[getGroupIdFromCard(card)] || "").trim().toLowerCase();

    let anyVisible = false;
    card.querySelectorAll(".link-item").forEach((li) => {
      const text = li.dataset.search || "";
      const matchesLocal = !localQuery || text.includes(localQuery);
      const matchesGlobal = !globalQuery || groupNameMatchesGlobal || text.includes(globalQuery);
      const visible = matchesLocal && matchesGlobal;
      li.style.display = visible ? "" : "none";
      if (visible) anyVisible = true;
    });

    const groupVisible = !globalQuery || groupNameMatchesGlobal || anyVisible;
    card.style.display = groupVisible ? "" : "none";
    card.classList.toggle("force-open", !!globalQuery && groupVisible);

    let noMatchEl = card.querySelector(".no-match");
    const ul = card.querySelector(".link-list");
    const hasRealLinks = ul.querySelector(".link-item");
    if (hasRealLinks && !anyVisible && (localQuery || globalQuery)) {
      if (!noMatchEl) {
        noMatchEl = document.createElement("div");
        noMatchEl.className = "no-match";
        noMatchEl.textContent = T.noMatch;
        ul.after(noMatchEl);
      }
    } else if (noMatchEl) {
      noMatchEl.remove();
    }
  });

  resetKeyboardSelection();
}

function getGroupIdFromCard(card) {
  return card.dataset.groupId || null;
}

function getVisibleLinkItems() {
  return Array.from(groupsList.querySelectorAll(".group-card")).filter(
    (card) => card.style.display !== "none"
  ).flatMap((card) =>
    Array.from(card.querySelectorAll(".link-item")).filter(
      (li) => li.style.display !== "none"
    )
  );
}

function resetKeyboardSelection() {
  kbdSelectedIndex = -1;
  clearKeyboardHighlight();
}

function clearKeyboardHighlight() {
  groupsList.querySelectorAll(".link-item.kbd-selected").forEach((li) => {
    li.classList.remove("kbd-selected");
  });
}

function highlightSelection(items) {
  clearKeyboardHighlight();
  if (kbdSelectedIndex < 0 || kbdSelectedIndex >= items.length) return;
  const el = items[kbdSelectedIndex];
  el.classList.add("kbd-selected");
  el.scrollIntoView({ block: "nearest" });
}

function openLinkItem(li) {
  if (!li) return;
  const main = li.querySelector(".link-main");
  if (main) main.click();
}

safeListen(globalSearch, "input", applyFilters);

safeListen(globalSearch, "keydown", (e) => {
  const items = getVisibleLinkItems();
  if (items.length === 0) return;

  if (e.key === "ArrowDown") {
    e.preventDefault();
    kbdSelectedIndex = kbdSelectedIndex < items.length - 1 ? kbdSelectedIndex + 1 : 0;
    highlightSelection(items);
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    kbdSelectedIndex = kbdSelectedIndex > 0 ? kbdSelectedIndex - 1 : items.length - 1;
    highlightSelection(items);
  } else if (e.key === "Enter") {
    e.preventDefault();
    const idx = kbdSelectedIndex >= 0 ? kbdSelectedIndex : 0;
    openLinkItem(items[idx]);
  } else if (e.key === "Escape") {
    globalSearch.value = "";
    applyFilters();
  }
});

safeListen(addGroupBtn, "click", () => {
  const name = newGroupInput.value.trim();
  if (!name) return;
  groups.push({ id: uid(), name, collapsed: false, links: [] });
  newGroupInput.value = "";
  save();
  render();
});

safeListen(newGroupInput, "keydown", (e) => {
  if (e.key === "Enter") addGroupBtn.click();
});

safeListen(addLinkBtn, "click", () => {
  const groupId = groupSelect.value;
  const url = normalizeUrl(urlInput.value);
  const title = titleInput.value.trim();
  const alias = aliasInput.value.trim();

  if (!groupId) {
    alert(T.groupRequiredAlert);
    return;
  }
  if (!url) {
    alert(T.urlEmptyAlert);
    return;
  }

  if (editingLinkId) {
    const oldGroup = groups.find((g) => g.id === editingGroupId);
    const link = oldGroup ? oldGroup.links.find((l) => l.id === editingLinkId) : null;
    if (!link) {
      exitEditMode();
      return;
    }

    if (groupId !== editingGroupId) {
      const newGroup = groups.find((g) => g.id === groupId);
      if (!newGroup) return;
      oldGroup.links = oldGroup.links.filter((l) => l.id !== editingLinkId);
      link.title = title;
      link.url = url;
      link.alias = alias;
      newGroup.links.push(link);
    } else {
      link.title = title;
      link.url = url;
      link.alias = alias;
    }

    exitEditMode();
    save();
    render();
    return;
  }

  const group = groups.find((g) => g.id === groupId);
  if (!group) return;

  group.links.push({ id: uid(), title, url, alias });
  urlInput.value = "";
  titleInput.value = "";
  aliasInput.value = "";
  save();
  render();
});

safeListen(saveTabBtn, "click", () => {
  if (groups.length === 0) {
    alert(T.saveTabGroupRequiredAlert);
    return;
  }
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    if (!tab || !tab.url) return;
    urlInput.value = tab.url;
    titleInput.value = tab.title || "";
  });
});

safeListen(exportBtn, "click", () => {
  if (groups.length === 0 && variables.length === 0) {
    alert(T.exportEmptyAlert);
    return;
  }
  const payload = {
    app: "LinkStash",
    exportedAt: new Date().toISOString(),
    groups: groups.map((g) => ({
      name: g.name,
      links: g.links.map((l) => ({ title: l.title || "", url: l.url, alias: l.alias || "" })),
    })),
    variables: variables.map((v) => ({ name: v.name, value: v.value })),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `linkstash-export-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
});

safeListen(importBtn, "click", () => {
  importFileInput.value = "";
  importFileInput.click();
});

safeListen(importFileInput, "change", () => {
  const file = importFileInput.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    let parsed;
    try {
      parsed = JSON.parse(reader.result);
    } catch (e) {
      alert(T.importInvalidAlert);
      return;
    }

    const importedGroups = Array.isArray(parsed.groups) ? parsed.groups : Array.isArray(parsed) ? parsed : [];
    const importedVars = Array.isArray(parsed.variables) ? parsed.variables : [];

    const cleanGroups = importedGroups
      .filter((g) => g && typeof g.name === "string")
      .map((g) => ({
        name: g.name,
        links: Array.isArray(g.links)
          ? g.links
              .filter((l) => l && typeof l.url === "string" && l.url.trim())
              .map((l) => ({
                title: (l.title || "").trim(),
                url: l.url.trim(),
                alias: typeof l.alias === "string" ? l.alias.trim() : "",
              }))
          : [],
      }));

    const cleanVars = importedVars
      .filter((v) => v && typeof v.name === "string" && v.name.trim())
      .map((v) => ({ name: sanitizeVarName(v.name), value: typeof v.value === "string" ? v.value : "" }));

    if (cleanGroups.length === 0 && cleanVars.length === 0) {
      alert(T.importNothingAlert);
      return;
    }

    const merge = confirm(T.importMergeConfirm(cleanGroups.length, cleanVars.length));

    if (!merge) {
      groups = [];
      variables = [];
    }

    cleanGroups.forEach((ig) => {
      let target = groups.find((g) => g.name.toLowerCase() === ig.name.toLowerCase());
      if (!target) {
        target = { id: uid(), name: ig.name, collapsed: false, links: [] };
        groups.push(target);
      }
      const existingUrls = new Set(target.links.map((l) => l.url));
      ig.links.forEach((l) => {
        if (!existingUrls.has(l.url)) {
          target.links.push({ id: uid(), title: l.title, url: l.url, alias: l.alias });
          existingUrls.add(l.url);
        }
      });
    });

    cleanVars.forEach((iv) => {
      const existing = variables.find((v) => v.name.toLowerCase() === iv.name.toLowerCase());
      if (existing) {
        existing.value = iv.value;
      } else {
        variables.push({ id: uid(), name: iv.name, value: iv.value });
      }
    });

    save();
    render();
    renderVars();
    alert(T.importDoneAlert);
  };
  reader.readAsText(file);
});

applyStaticStrings();
load();
globalSearch.focus();