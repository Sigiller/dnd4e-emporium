#!/usr/bin/env bash
# Stage a module for its release: modules/<id>/staging/<id>/ gets only the files Foundry needs.
#
#   scripts/stage-module.sh <module-id>          check what the release zip would contain
#   scripts/stage-module.sh <module-id> <tag>    also set manifest/download for <tag> and write
#                                                staging/module.zip + staging/module.json (CI)
#
# Build the module first (npm run build -w modules/<module-id>).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ID="${1:?usage: stage-module.sh <module-id> [<tag>]}"
TAG="${2:-}"
REPO="${GITHUB_REPOSITORY:-Sigiller/dnd4e-emporium}"
SRC="${ROOT}/modules/${ID}"
OUT="${SRC}/staging"

fail() {
  echo "::error::${ID}: $*" >&2
  exit 1
}

[[ -f "${SRC}/module.json" ]] || fail "no module.json in ${SRC}"
[[ "$(jq -r .id "${SRC}/module.json")" == "${ID}" ]] || fail "module.json id is not ${ID}"
[[ -f "${SRC}/dist/main.js" ]] || fail "dist/main.js is missing; build the module first"

rm -rf "${OUT}"
mkdir -p "${OUT}/${ID}"

# What goes into the zip. Everything else (src, tests, docs, configs) stays out.
for entry in module.json dist lang assets packs templates README.md CHANGELOG.md LICENSE LICENSE.md LICENSE.txt; do
  if [[ -e "${SRC}/${entry}" ]]; then
    cp -R "${SRC}/${entry}" "${OUT}/${ID}/"
  fi
done

# Every path module.json points at must be in the zip.
missing=0
while IFS= read -r path; do
  [[ -z "${path}" ]] && continue
  if [[ ! -e "${OUT}/${ID}/${path}" ]]; then
    echo "::error::${ID}: module.json refers to ${path}, which is not staged" >&2
    missing=1
  fi
done < <(jq -r '[(.esmodules // [])[], (.scripts // [])[], (.styles // [])[], ((.languages // [])[] | .path), ((.packs // [])[] | .path)] | .[]' "${OUT}/${ID}/module.json")
[[ "${missing}" -eq 0 ]] || exit 1

if [[ -n "${TAG}" ]]; then
  VERSION="${TAG##*-v}"
  [[ "${TAG}" == "${ID}-v${VERSION}" ]] || fail "tag ${TAG} is not ${ID}-vX.Y.Z"
  [[ "$(jq -r .version "${SRC}/module.json")" == "${VERSION}" ]] || fail "tag ${TAG} but module.json version is $(jq -r .version "${SRC}/module.json")"

  BASE="https://github.com/${REPO}/releases/download"
  jq --arg manifest "${BASE}/${ID}-latest/module.json" --arg download "${BASE}/${TAG}/module.zip" \
    '. + {manifest: $manifest, download: $download}' "${SRC}/module.json" > "${OUT}/${ID}/module.json"
  cp "${OUT}/${ID}/module.json" "${OUT}/module.json"
  (cd "${OUT}" && zip -rq module.zip "${ID}")
  echo "Staged ${OUT}/module.zip and ${OUT}/module.json for ${TAG}"
else
  echo "Staged ${OUT}/${ID}:"
  (cd "${OUT}" && find "${ID}" -type f | sort)
fi
