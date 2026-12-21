const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { spawnSync } = require("node:child_process");
const { fileURLToPath } = require("node:url");
const { EventEmitter } = require("node:events");
const vm = require("node:vm");
const ModelRepository = require("../models/ModelRepository");
const { getPythonCommand } = require("../models/PythonRuntime");

function sandbox(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "IDV test "));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
}

// Les simulations du contrôleur complètent le lancement natif en fin de suite.
for (const platform of ["win32", "linux", "darwin"]) {
  test(`Simulation ${platform} – chemins installés, icône et fermeture`, async () => {
    const paths = platform === "win32" ? path.win32 : path.posix;
    const root = platform === "win32" ? "C:\\App" : "/app";
    const resourcesPath = paths.join(root, "resources");
    const userData = paths.join(root, "Profil local");
    let repository, dockIcon, quit = false;
    const app = Object.assign(new EventEmitter(), {
      isPackaged: true,
      getPath: (key) => { assert.equal(key, "userData"); return userData; },
      whenReady: () => Promise.resolve(),
      quit: () => { quit = true; },
      dock: { setIcon: (icon) => { dockIcon = icon; } },
    });
    const modules = {
      path: paths,
      electron: {
        app,
        BrowserWindow: class extends EventEmitter {
          constructor(options) {
            super();
            this.icon = options.icon;
            this.webContents = { setWindowOpenHandler() {} };
          }
          loadFile(file) { this.file = file; }
        },
        nativeTheme: {},
        Menu: { setApplicationMenu() { assert.notEqual(platform, "darwin"); } },
      },
      "../models/ModelRepository": class {
        constructor(rootPath, servicesDir) { repository = { rootPath, servicesDir }; }
      },
      "../models/CopyService": class {},
      "./ModelController": class { register() {} },
    };
    const context = {
      module: {},
      require: (name) => modules[name],
      process: { platform, resourcesPath, env: {} },
      __dirname: paths.join(resourcesPath, "app.asar", "controllers"),
    };
    const source = fs.readFileSync(require.resolve("../controllers/AppController"), "utf8");
    vm.runInNewContext(source, context);
    const controller = new context.module.exports();
    controller.start();
    await app.whenReady();
    assert.equal(repository.rootPath, paths.join(userData, "model"));
    assert.equal(repository.servicesDir, paths.join(resourcesPath, "services"));
    assert.equal(controller.mainWindow.file, paths.join(resourcesPath, "app.asar", "views", "home.html"));
    assert.equal(dockIcon, platform === "darwin" ? controller.mainWindow.icon : undefined);
    app.emit("window-all-closed");
    assert.equal(quit, platform !== "darwin");
  });
}

test("les médias des profils utilisent le dossier de données de l’utilisateur", async (t) => {
  const root = path.join(sandbox(t), "Données", "model");
  const posts = path.join(root, "users", "media", "demo", "posts");
  fs.mkdirSync(posts, { recursive: true });
  const image = path.join(posts, "vue #1%.png");
  fs.writeFileSync(image, "");
  const repo = new ModelRepository(root);
  const [media] = await repo.listUserMedia("@demo");
  assert.equal(media.path, "users/media/demo/posts/vue #1%.png");
  assert.equal(fileURLToPath(media.url), image);
});

test("le service Python écrit le cache dans le profil choisi, hors de l’application", async (t) => {
  const dir = sandbox(t);
  const python = getPythonCommand(dir);
  const check = spawnSync(python, ["-c", "import sys; sys.exit(sys.version_info < (3, 10))"]);
  if (check.status !== 0) return t.skip("Python 3.10+ indisponible");
  const services = path.join(dir, "resources", "services");
  const model = path.join(dir, "Profil partagé", "model");
  fs.mkdirSync(services, { recursive: true });
  fs.copyFileSync(path.join(__dirname, "../services/scraper.py"), path.join(services, "scraper.py"));
  // Remplacer uniquement le client réseau pour exécuter le vrai script hors ligne.
  fs.writeFileSync(path.join(services, "instaloader.py"), `
class Instaloader:
    def __init__(self, **options):
        self.context = None

class Profile:
    is_private = True
    @staticmethod
    def from_username(context, username):
        return Profile()
    def _asdict(self):
        return {"username": "demo", "full_name": "Mélanie"}
`);
  const profile = await new ModelRepository(model, services).fetchPublicUser("@demo");
  assert.equal(profile.full_name, "Mélanie");
  assert.ok(fs.existsSync(path.join(model, "users", "demo.json")));
  assert.ok(!fs.existsSync(path.join(dir, "resources", "model")));
});

test(`Electron sur ${process.platform} – accueil, import, recherche, média et tableau des messages`, (t) => {
  // Copier les sources permet de lancer le vrai main.js sans ouvrir le model du projet.
  const dir = sandbox(t);
  for (const file of ["main.js", "preload.js", "renderer.js", "controllers", "models", "assets", "views"]) {
    fs.cpSync(path.join(__dirname, "..", file), path.join(dir, file), { recursive: true });
  }
  const entry = path.join(dir, "electron-smoke.js");
  fs.copyFileSync(path.join(__dirname, "electron-smoke.js"), entry);
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  const result = spawnSync(require("electron"), [entry, "--user-data-dir=" + path.join(dir, "profile")], {
    cwd: dir, env, encoding: "utf8", timeout: 120000,
  });
  if (result.error) {
    console.error(result.stdout, result.stderr);
    throw result.error;
  }
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.ok(fs.existsSync(path.join(dir, "success")), result.stdout + result.stderr);
});
