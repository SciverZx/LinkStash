# LinkStash 🔗

**LinkStash** is a simple and efficient Google Chrome extension designed to help you manage and trigger fast link shortcuts. It supports link grouping and dynamic variables for ultimate URL flexibility.

---

## 🚀 Key Features

* **Link Groups:** Organize your shortcuts into custom categories (e.g., *Work*, *Personal*, *Dev*).
* **Dynamic Variables:** Use variables like `{base_url}` inside your links for flexible and fast redirects.
* **Fast Redirects:** Instantly navigate to your target links without remembering long URLs.
* **Clean & Simple UI:** A lightweight and intuitive popup interface directly inside your Chrome browser.
* **Export & Import:** Back up your groups and shortcuts to a file, or import them on another device to restore your setup in seconds.

---

## 🛠️ Installation Guide (Developer Mode)

Since this extension is currently running locally, you can load it in Developer Mode:

1. **Clone this repository:**
   ```bash
   git clone https://github.com/SciverZx/LinkStash.git
   ```
2. Open Google Chrome and navigate to the Extensions page: `chrome://extensions/`
3. Enable **Developer mode** using the toggle switch in the top-right corner.
4. Click the **Load unpacked** button in the top-left corner.
5. Select your local `LinkStash` project directory.

LinkStash is now ready to use! 🎉

---

## 💡 How to Use

### 1. Creating Groups & Shortcuts

1. Click the LinkStash icon in your Chrome toolbar.
2. Create a new group or select an existing one.
3. Add a new shortcut name along with its destination URL.

### 2. Using the `{base_url}` Variable

You can leverage dynamic variables when defining destination URLs.

**Example configuration:**

| Field | Value |
|---|---|
| Variable | `{base_url}` = `https://github.com` |
| Target Link | `{base_url}/SciverZx/LinkStash` |
| Result | `https://github.com/SciverZx/LinkStash` |

The extension automatically resolves the variable and redirects to the final URL.

### 3. Exporting & Importing Data

Use this to back up your shortcuts or move them to another browser/device:

1. Click the LinkStash icon in your Chrome toolbar.
2. Open the **Export/Import** menu in the popup.
3. **To export:** click **Export**, and your groups & shortcuts will be saved as a file (e.g. `.json`) to your downloads.
4. **To import:** click **Import**, select a previously exported file, and your groups & shortcuts will be restored.

> ⚠️ Importing will merge or overwrite existing data depending on your current setup, so it's a good idea to export a backup first before importing new data.

---

## 📁 Project Structure

```
LinkStash/
├── icons/            # Extension icons (16px, 32px, 48px, 128px)
├── manifest.json     # Chrome Extension Manifest V3 configuration
├── popup.html        # Main user interface
├── popup.css         # UI styling
├── popup.js          # App logic & shortcut management
└── background.js     # Background scripts for handling redirects
```

---

## 📄 License

This project is created for personal use and open for further development.
