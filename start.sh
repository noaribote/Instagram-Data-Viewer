#!/usr/bin/env bash
set -Eeuo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

fail() {
  printf '\nErreur : %s\n' "$1" >&2
  printf 'Consultez FAQ.md pour les solutions courantes.\n' >&2
  exit 1
}

command -v node >/dev/null 2>&1 || fail "Node.js est introuvable. Installez une version LTS récente puis relancez le script."
command -v npm >/dev/null 2>&1 || fail "npm est introuvable. Réinstallez Node.js avec npm inclus."

node -e 'const [major, minor] = process.versions.node.split(".").map(Number); process.exit(major > 22 || (major === 22 && minor >= 12) ? 0 : 1)' \
  || fail "Electron nécessite Node.js 22.12.0 ou plus récent."

if [[ ! -d "$PROJECT_DIR/node_modules" ]]; then
  npm ci || fail "Installation des dépendances Node.js impossible."
fi
[[ -x node_modules/.bin/electron ]] || fail "Installation locale d’Electron absente ou non exécutable. Lancez npm ci sur ce système."
if [[ -f node_modules/electron/path.txt ]]; then
  case "$(uname -s):$(<node_modules/electron/path.txt)" in
    Linux:electron|Darwin:Electron.app/Contents/MacOS/Electron) ;;
    *) fail "Electron a été installé pour un autre système. Lancez npm ci sur ce système." ;;
  esac
fi

prepare_python() {
  local python_cmd="${PYTHON:-python3}"
  local venv_python="$PROJECT_DIR/.venv/bin/python"
  if [[ ! -x "$venv_python" ]]; then
    if [[ -z "${PYTHON:-}" ]] && ! command -v python3 >/dev/null 2>&1; then
      python_cmd=python
    fi
    "$python_cmd" -c 'import sys; sys.exit(sys.version_info < (3, 10))' || return 1
    "$python_cmd" -m venv "$PROJECT_DIR/.venv" || return 1
  fi
  export PYTHON="$venv_python"
  if ! "$PYTHON" -c 'import instaloader, playwright.sync_api' 2>/dev/null; then
    "$PYTHON" -m pip install instaloader playwright || return 1
  fi
  "$PYTHON" -m playwright install chromium
}

# La consultation des archives locales ne dépend ni de Python ni de Chromium.
prepare_python || printf 'Services de profils indisponibles ou incomplets. Vérifiez Python 3.10+, venv et Playwright dans FAQ.md.\n' >&2

unset ELECTRON_RUN_AS_NODE
exec npm start
