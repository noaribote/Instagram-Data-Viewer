const path = require("path");
const { app, BrowserWindow, Menu, nativeTheme, shell } = require("electron");
const ModelRepository = require("../models/ModelRepository");
const CopyService = require("../models/CopyService");
const ModelController = require("./ModelController");

class AppController {
  constructor() {
    this.mainWindow = null;
  }

  createWindow() {
    const icon = path.join(__dirname, "..", "assets", "images", "logo.png");
    this.mainWindow = new BrowserWindow({
      icon,
      width: 1420,
      height: 880,
      minWidth: 1100,
      minHeight: 700,
      fullscreen: false,
      resizable: true,
      show: false,
      webPreferences: {
        devTools: true,
        preload: path.join(__dirname, "..", "preload.js"),
        contextIsolation: true,
        nodeIntegration: false,
      },
    });
    if (process.platform === "darwin") app.dock?.setIcon(icon);
    else Menu.setApplicationMenu(null);
    this.mainWindow.webContents.setWindowOpenHandler(({ url }) => {
      try {
        const parsed = new URL(url);
        if (
          ["http:", "https:"].includes(parsed.protocol) &&
          parsed.hostname &&
          !parsed.username &&
          !parsed.password
        ) {
          shell
            .openExternal(parsed.href)
            .catch((error) =>
              console.error("Impossible d’ouvrir le lien externe :", error),
            );
        }
      } catch (error) {
        console.error("Lien externe invalide :", error);
      }
      return { action: "deny" };
    });
    this.mainWindow.once("ready-to-show", () => {
      this.mainWindow.maximize();
      this.mainWindow.show();
    });
    this.mainWindow.loadFile(path.join(__dirname, "..", "views/home.html"));
    return this.mainWindow;
  }

  start() {
    // Finder ne charge pas le PATH du terminal, notamment pour Homebrew.
    if (app.isPackaged && process.platform === "darwin") {
      process.env.PATH = `/opt/homebrew/bin:/usr/local/bin:${process.env.PATH || "/usr/bin:/bin"}`;
    }
    // L'archive app.asar est en lecture seule et Python ne peut pas l'ouvrir.
    const project = path.resolve(__dirname, "..");
    const repository = new ModelRepository(
      path.join(app.isPackaged ? app.getPath("userData") : project, "model"),
      path.join(app.isPackaged ? process.resourcesPath : project, "services"),
    );
    const copyService = new CopyService(repository.rootPath);
    new ModelController(
      repository,
      copyService,
      () => this.mainWindow,
    ).register();
    app.whenReady().then(() => {
      this.createWindow();
      nativeTheme.themeSource = "dark";
      app.on("activate", () => {
        if (BrowserWindow.getAllWindows().length === 0) this.createWindow();
      });
    });
    app.on("window-all-closed", () => {
      if (process.platform !== "darwin") app.quit();
    });
  }
}

module.exports = AppController;
