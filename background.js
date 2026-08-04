const STORAGE_KEY = "linkstash_groups";
const PARENT_PAGE = "linkstash_save_page";
const PARENT_LINK = "linkstash_save_link";

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// Reads storage and normalizes old (array-only) and new ({groups, variables}) shapes.
function getData(cb) {
  chrome.storage.local.get([STORAGE_KEY], (res) => {
    const data = res[STORAGE_KEY];
    if (Array.isArray(data)) {
      cb({ groups: data, variables: [] });
    } else if (data && typeof data === "object") {
      cb({ groups: Array.isArray(data.groups) ? data.groups : [], variables: Array.isArray(data.variables) ? data.variables : [] });
    } else {
      cb({ groups: [], variables: [] });
    }
  });
}

function setData(data) {
  chrome.storage.local.set({ [STORAGE_KEY]: data });
}

function rebuildMenus() {
  chrome.contextMenus.removeAll(() => {
    getData(({ groups }) => {
      chrome.contextMenus.create({
        id: PARENT_PAGE,
        title: "Simpan halaman ini ke LinkStash",
        contexts: ["page"],
      });
      chrome.contextMenus.create({
        id: PARENT_LINK,
        title: "Simpan link ini ke LinkStash",
        contexts: ["link"],
      });

      if (groups.length === 0) {
        chrome.contextMenus.create({
          id: "linkstash_no_group_page",
          parentId: PARENT_PAGE,
          title: "(Buat grup dulu lewat popup)",
          enabled: false,
          contexts: ["page"],
        });
        chrome.contextMenus.create({
          id: "linkstash_no_group_link",
          parentId: PARENT_LINK,
          title: "(Buat grup dulu lewat popup)",
          enabled: false,
          contexts: ["link"],
        });
        return;
      }

      groups.forEach((g) => {
        chrome.contextMenus.create({
          id: "page:" + g.id,
          parentId: PARENT_PAGE,
          title: g.name,
          contexts: ["page"],
        });
        chrome.contextMenus.create({
          id: "link:" + g.id,
          parentId: PARENT_LINK,
          title: g.name,
          contexts: ["link"],
        });
      });
    });
  });
}

chrome.runtime.onInstalled.addListener(rebuildMenus);
chrome.runtime.onStartup.addListener(rebuildMenus);

// Keep menus in sync whenever groups change (e.g. added/renamed/deleted in popup)
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes[STORAGE_KEY]) rebuildMenus();
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  const [type, groupId] = info.menuItemId.split(":");
  if (type !== "page" && type !== "link") return;

  const url = type === "link" ? info.linkUrl : info.pageUrl;
  const title = type === "link" ? (info.linkUrl || "") : (tab && tab.title) || "";

  getData((data) => {
    const group = data.groups.find((g) => g.id === groupId);
    if (!group || !url) return;

    group.links.push({ id: uid(), title, url });
    setData(data);
    chrome.action.setBadgeText({ text: "✓" });
    chrome.action.setBadgeBackgroundColor({ color: "#5b8def" });
    setTimeout(() => chrome.action.setBadgeText({ text: "" }), 1200);
  });
});
