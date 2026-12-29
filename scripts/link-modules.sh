#!/usr/bin/env bash
# Point Foundry at the monorepo: ~/Foundry12/Data/modules/<id> becomes a symlink to modules/<id>.
# An existing real folder there is moved to ~/Foundry12/Backups/modules-pre-monorepo/<id> first.
#
#   scripts/link-modules.sh <module-id> [<module-id> ...]
#
# Stop the world (Return to Setup) before running it; relaunch the world afterwards so Foundry
# reads module.json again.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
FOUNDRY_DATA="${FOUNDRY_DATA:-${HOME}/Foundry12/Data}"
BACKUPS="${FOUNDRY_BACKUPS:-${HOME}/Foundry12/Backups/modules-pre-monorepo}"

[[ $# -gt 0 ]] || { echo "usage: link-modules.sh <module-id> [<module-id> ...]" >&2; exit 1; }

for id in "$@"; do
  source="${ROOT}/modules/${id}"
  target="${FOUNDRY_DATA}/modules/${id}"

  if [[ ! -f "${source}/module.json" ]]; then
    echo "${id}: no module.json in ${source}, skipped" >&2
    continue
  fi

  if [[ -L "${target}" ]]; then
    if [[ "$(readlink "${target}")" == "${source}" ]]; then
      echo "${id}: already linked"
      continue
    fi
    echo "${id}: ${target} is a symlink to $(readlink "${target}"), left as is" >&2
    continue
  fi

  if [[ -e "${target}" ]]; then
    if [[ -e "${BACKUPS}/${id}" ]]; then
      echo "${id}: ${BACKUPS}/${id} already exists, not overwriting it; skipped" >&2
      continue
    fi
    mkdir -p "${BACKUPS}"
    mv "${target}" "${BACKUPS}/${id}"
    echo "${id}: moved the old folder to ${BACKUPS}/${id}"
  fi

  ln -s "${source}" "${target}"
  echo "${id}: ${target} -> ${source}"
done
