const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { fileURLToPath } = require("node:url");
const { setTimeout: delay } = require("node:timers/promises");
const { app, session } = require("electron");

async function waitFor(check, description) {
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    if (await check()) return;
    await delay(50);
  }
  throw new Error("Délai dépassé pour " + description);
}

async function verify(win) {
  const page = win.webContents;
  const evaluate = (code) => page.executeJavaScript(code);
  await waitFor(() => win.isVisible() && evaluate('document.body.classList.contains("app-loaded")'), "l’accueil");
  assert.equal(await evaluate("document.title"), "Instagram Data Viewer");
  const base = await evaluate("window.electronAPI.getModelBaseUrl()");
  assert.equal(path.resolve(fileURLToPath(base)), path.join(__dirname, "model"));
  assert.deepEqual(await evaluate("window.electronAPI.listModelJson()"), []);

  const media = path.join(__dirname, "media");
  const json = path.join(__dirname, "archive.json");
  fs.mkdirSync(media);
  fs.copyFileSync(path.join(__dirname, "assets", "images", "logo.png"), path.join(media, "vue #1.png"));
  fs.writeFileSync(json, JSON.stringify({ caption: "TestLocal", uri: "media/vue #1.png" }));
  const sources = JSON.stringify([json, media]);
  const result = await evaluate(`window.electronAPI.startCopyPaths(${sources})`);
  assert.equal(result.success, true, result.error);
  const matches = await evaluate('window.electronAPI.searchModelJson("TestLocal")');
  assert.equal(matches[0].path, "archive.json");
  await waitFor(() => evaluate('!!document.querySelector("#json-file-list button")'), "le bouton JSON");
  await evaluate('document.querySelector("#json-file-list button").click()');
  const frame = page.mainFrame.frames.find((item) => item.url.endsWith("/DataView.html"));
  assert.ok(frame, "Vue des données introuvable");
  await waitFor(() => frame.executeJavaScript(
    'document.body.textContent.includes("TestLocal") && document.querySelector("img.media-thumbnail")?.naturalWidth > 0',
  ), "la photo dans le JSON");
  await verifyMessageTable(evaluate, frame);
}

async function verifyMessageTable(evaluate, frame) {
  const group = "utilisateurinstagram".repeat(3) + "and4others";
  const message = {
    sender_name: "Utilisateur Instagram",
    timestamp_ms: 1700000000000,
    content: "Bonjour",
    share: { link: "https://example.org/", share_text: "Un partage" },
    is_geoblocked_for_viewer: false,
  };
  const conversation = {
    type: "instagram-json",
    messageGroup: true,
    path: `instagram_demo/your_instagram_activity/messages/message_requests/${group}_123456789012345/message_1.json`,
    label: `Messages avec ${group}`,
    data: {
      title: "Utilisateur Instagram, ".repeat(2) + "Utilisateur Instagram and 4 others",
      is_still_participant: true,
      thread_path: `message_requests/${group}_123456789012345`,
      is_pending: true,
      participants: [{ name: "Utilisateur Instagram" }],
      messages: [message, { ...message, content: "Bonsoir" }],
      magic_words: [],
      joinable_mode: {},
    },
  };
  await evaluate(`document.querySelector("#json-view").contentWindow.postMessage(${JSON.stringify(conversation)}, "*")`);
  const run = (code) => frame.executeJavaScript(code);
  await waitFor(() => run('!!document.querySelector(".table-tabs")'), "les onglets de la conversation");
  await run('[...document.querySelectorAll(".table-tabs button")].find(tab => tab.textContent === "Messages").click()');

  // Dimensions de la zone de données, une fois la barre latérale déduite.
  for (const [width, height] of [[1090, 748], [750, 660]]) {
    await evaluate(`document.querySelector("#json-view").style.cssText = "width: ${width}px; height: ${height}px"`);
    await waitFor(() => run(`innerWidth === ${width} && innerHeight === ${height}`), "le redimensionnement");
    // Une ligne peut exister dans le DOM tout en étant masquée par les en-têtes fixes.
    const visible = await run(`Array.from(
      document.querySelectorAll(".table-section:not([hidden]) tbody tr"),
      row => {
        const cell = row.cells[2];
        const { left, top, bottom } = cell.getBoundingClientRect();
        const visibleAt = y => cell.contains(document.elementFromPoint(left + 5, y));
        return visibleAt(top + 2) && visibleAt(bottom - 2) ? cell.textContent : null;
      }
    )`);
    assert.deepEqual(visible, ["Bonjour", "Bonsoir"], `Messages coupés en ${width} × ${height}`);
  }
}

function fail(error) {
  console.error(error);
  app.exit(1);
}

console.log("Entrée Electron");
process.on("uncaughtException", fail);
process.on("unhandledRejection", fail);
setTimeout(() => fail(new Error("Electron ne répond pas")), 90000);
app.whenReady().then(() => {
  console.log("Electron prêt");
  // Aucun accès à Instagram ni aux feuilles de style distantes pendant le test.
  session.defaultSession.webRequest.onBeforeRequest(
    { urls: ["http://*/*", "https://*/*"] },
    (_details, callback) => callback({ cancel: true }),
  );
});
app.once("browser-window-created", (_event, win) => {
  console.log("Fenêtre créée");
  win.webContents.on("console-message", (details) => console.log(details.message));
  win.webContents.on("did-fail-load", (_event, code, error) => fail(new Error(code + " " + error)));
  win.webContents.once("preload-error", (_event, _file, error) => fail(error));
  win.webContents.once("render-process-gone", (_event, details) => fail(details));
  win.webContents.once("did-finish-load", () => {
    console.log("Chargement terminé");
    verify(win).then(() => {
      fs.writeFileSync(path.join(__dirname, "success"), "ok");
      app.exit(0);
    }).catch(fail);
  });
});
require("./main.js");
