const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

function getPythonCommand(baseDir = path.resolve(__dirname, "..")) {
  if (process.env.PYTHON) return process.env.PYTHON;
  const interpreter = process.platform === "win32"
    ? "Scripts/python.exe"
    : "bin/python";
  const local = path.join(baseDir, ".venv", interpreter);
  if (fs.existsSync(local)) return local;
  return process.platform === "win32" ? "python" : "python3";
}

function runPython(servicesDir, modelDir, script, args) {
  const python = getPythonCommand(path.dirname(modelDir));
  return spawn(python, [path.join(servicesDir, script), ...args], {
    cwd: path.dirname(servicesDir),
    windowsHide: true,
    env: {
      ...process.env,
      IDV_MODEL_DIR: modelDir,
      PYTHONIOENCODING: "utf-8",
      PYTHONUNBUFFERED: "1",
    },
  });
}

module.exports = { getPythonCommand, runPython };
