const STORAGE_KEY = "linkstash_groups";

const toggleAddBtn = document.getElementById("toggleAddBtn");
const addPanel = document.getElementById("addPanel");
const globalSearch = document.getElementById("globalSearch");

const groupSelect = document.getElementById("groupSelect");
const urlInput = document.getElementById("urlInput");
const titleInput = document.getElementById("titleInput");
const addLinkBtn = document.getElementById("addLinkBtn");
const newGroupInput = document.getElementById("newGroupInput");
const addGroupBtn = document.getElementById("addGroupBtn");
const saveTabBtn = document.getElementById("saveTabBtn");
const groupsList = document.getElementById("groupsList");
const emptyState = document.getElementById("emptyState");

const varNameInput = document.getElementById("varNameInput");
const varValueInput = document.getElementById("varValueInput");
const addVarBtn = document.getElementById("addVarBtn");
const varList = document.getElementById("varList");

let groups = [];
let variables = []; // [{id, name, value}]
const groupQueries = {}; // transient, per-group local search text (not persisted)

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function normalizeUrl(raw) {
  const v = raw.trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) return v;
  if (/^\{[\w.-]+\}/.test(v)) return v; // starts with a variable placeholder, leave as-is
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

// ---------- Storage load/save (with migration from old array-only format) ----------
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
    render();
    renderVars();
  });
}

function save() {
  chrome.storage.local.set({ [STORAGE_KEY]: { groups, variables } });
}

// ---------- Add panel toggle ----------
toggleAddBtn.addEventListener("click", () => {
  const willShow = addPanel.classList.contains("hidden");
  addPanel.classList.toggle("hidden", !willShow);
  toggleAddBtn.classList.toggle("active", willShow);
  if (willShow) newGroupInput.focus();
});

// ---------- Variables ----------
function renderVars() {
  varList.innerHTML = "";
  if (variables.length === 0) {
    const li = document.createElement("li");
    li.className = "var-empty";
    li.textContent = "Belum ada variable.";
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
    editBtn.title = "Edit nilai";
    editBtn.textContent = "✎";
    editBtn.addEventListener("click", () => {
      const next = prompt(`Nilai baru untuk {${v.name}}:`, v.value);
      if (next !== null) {
        v.value = next;
        save();
        renderVars();
        render();
      }
    });

    const delBtn = document.createElement("button");
    delBtn.className = "icon-btn danger";
    delBtn.title = "Hapus variable";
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

addVarBtn.addEventListener("click", () => {
  const name = sanitizeVarName(varNameInput.value);
  const value = varValueInput.value;
  if (!name) {
    alert("Nama variable tidak boleh kosong.");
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

varValueInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") addVarBtn.click();
});

// ---------- Render groups ----------
function byNameAsc(a, b) {
  return a.name.localeCompare(b.name, "id", { sensitivity: "base" });
}

function render() {
  const sortedGroups = [...groups].sort(byNameAsc);

  groupSelect.innerHTML = "";
  if (sortedGroups.length === 0) {
    const opt = document.createElement("option");
    opt.textContent = "Buat grup dulu ↓";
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
  }

  emptyState.hidden = groups.length > 0;
  groupsList.innerHTML = "";

  sortedGroups.forEach((g) => {
    const card = document.createElement("div");
    card.className = "group-card" + (g.collapsed ? " collapsed" : "");
    card.dataset.name = g.name.toLowerCase();
    card.dataset.groupId = g.id;

    // -- head --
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
    renameBtn.title = "Ganti nama grup";
    renameBtn.textContent = "✎";
    renameBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const next = prompt("Nama baru untuk grup:", g.name);
      if (next && next.trim()) {
        g.name = next.trim();
        save();
        render();
      }
    });

    const delGroupBtn = document.createElement("button");
    delGroupBtn.className = "icon-btn danger";
    delGroupBtn.title = "Hapus grup";
    delGroupBtn.textContent = "🗑";
    delGroupBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (confirm(`Hapus grup "${g.name}" beserta semua link di dalamnya?`)) {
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

    // -- body (search + list), hidden when collapsed unless force-open by global search --
    const body = document.createElement("div");
    body.className = "group-body";

    const searchWrap = document.createElement("div");
    searchWrap.className = "group-search";
    const searchInput = document.createElement("input");
    searchInput.type = "text";
    searchInput.placeholder = "Cari di grup ini…";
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
      li.textContent = "Belum ada link di grup ini.";
      ul.appendChild(li);
    } else {
      const sortedLinks = [...g.links].sort((a, b) =>
        (a.title || a.url).localeCompare(b.title || b.url, "id", { sensitivity: "base" })
      );
      sortedLinks.forEach((link) => {
        const li = document.createElement("li");
        li.className = "link-item";
        li.dataset.search = ((link.title || "") + " " + link.url).toLowerCase();

        const main = document.createElement("div");
        main.className = "link-main";
        const resolvedUrl = resolveVars(link.url);
        main.title = "Klik untuk buka: " + resolvedUrl;

        const t = document.createElement("span");
        t.className = "link-title";
        t.textContent = link.title || link.url;

        const u = document.createElement("span");
        u.className = "link-url";
        u.textContent = link.url;

        main.append(t, u);
        main.addEventListener("click", () => {
          chrome.tabs.create({ url: resolveVars(link.url) });
        });

        const delBtn = document.createElement("button");
        delBtn.className = "icon-btn danger";
        delBtn.title = "Hapus link";
        delBtn.textContent = "✕";
        delBtn.addEventListener("click", () => {
          g.links = g.links.filter((x) => x.id !== link.id);
          save();
          render();
        });

        li.append(main, delBtn);
        ul.appendChild(li);
      });
    }

    body.appendChild(ul);
    card.appendChild(body);
    groupsList.appendChild(card);
  });

  applyFilters();
}

// ---------- Search filtering (global + per-group), pure DOM toggling ----------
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
        noMatchEl.textContent = "Tidak ada link yang cocok.";
        ul.after(noMatchEl);
      }
    } else if (noMatchEl) {
      noMatchEl.remove();
    }
  });
}

function getGroupIdFromCard(card) {
  return card.dataset.groupId || null;
}

globalSearch.addEventListener("input", applyFilters);

// ---------- Group / link creation ----------
addGroupBtn.addEventListener("click", () => {
  const name = newGroupInput.value.trim();
  if (!name) return;
  groups.push({ id: uid(), name, collapsed: false, links: [] });
  newGroupInput.value = "";
  save();
  render();
});

newGroupInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") addGroupBtn.click();
});

addLinkBtn.addEventListener("click", () => {
  const groupId = groupSelect.value;
  const url = normalizeUrl(urlInput.value);
  const title = titleInput.value.trim();

  if (!groupId) {
    alert("Buat grup dulu sebelum menambahkan link.");
    return;
  }
  if (!url) {
    alert("URL tidak boleh kosong.");
    return;
  }

  const group = groups.find((g) => g.id === groupId);
  if (!group) return;

  group.links.push({ id: uid(), title, url });
  urlInput.value = "";
  titleInput.value = "";
  save();
  render();
});

saveTabBtn.addEventListener("click", () => {
  if (groups.length === 0) {
    alert("Buat grup dulu sebelum menyimpan tab ini.");
    return;
  }
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    if (!tab || !tab.url) return;
    urlInput.value = tab.url;
    titleInput.value = tab.title || "";
  });
});

// ---------- Export / Import ----------
const exportBtn = document.getElementById("exportBtn");
const importBtn = document.getElementById("importBtn");
const importFileInput = document.getElementById("importFileInput");

exportBtn.addEventListener("click", () => {
  if (groups.length === 0 && variables.length === 0) {
    alert("Belum ada data untuk di-export.");
    return;
  }
  const payload = {
    app: "LinkStash",
    exportedAt: new Date().toISOString(),
    groups: groups.map((g) => ({
      name: g.name,
      links: g.links.map((l) => ({ title: l.title || "", url: l.url })),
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

importBtn.addEventListener("click", () => {
  importFileInput.value = "";
  importFileInput.click();
});

importFileInput.addEventListener("change", () => {
  const file = importFileInput.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    let parsed;
    try {
      parsed = JSON.parse(reader.result);
    } catch (e) {
      alert("File tidak valid. Pastikan ini file JSON hasil export LinkStash.");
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
              .map((l) => ({ title: (l.title || "").trim(), url: l.url.trim() }))
          : [],
      }));

    const cleanVars = importedVars
      .filter((v) => v && typeof v.name === "string" && v.name.trim())
      .map((v) => ({ name: sanitizeVarName(v.name), value: typeof v.value === "string" ? v.value : "" }));

    if (cleanGroups.length === 0 && cleanVars.length === 0) {
      alert("Tidak ada grup atau variable valid yang ditemukan di file ini.");
      return;
    }

    const merge = confirm(
      `Ditemukan ${cleanGroups.length} grup dan ${cleanVars.length} variable di file ini.\n\n` +
        `OK = gabungkan dengan data yang sudah ada\nBatal = timpa semua data yang ada sekarang`
    );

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
          target.links.push({ id: uid(), title: l.title, url: l.url });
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
    alert("Import selesai.");
  };
  reader.readAsText(file);
});

load();
globalSearch.focus();