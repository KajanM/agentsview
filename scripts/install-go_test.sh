#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"

scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
export HOME="$scratch/home"
repo="$scratch/repo"
mkdir -p "$repo/scripts" "$HOME/.local/bin"
cp install-go.sh "$repo/scripts/"
printf 'module example.com/fixture\n\ngo 1.99.4\n' > "$repo/go.mod"

# A cached SDK should be used even if the requested version is not available
# online. Use a fake executable only at the downloaded SDK boundary.
sdk="$HOME/.local/share/agentsview-go/go1.99.4"
mkdir -p "$sdk/bin"
for name in go gofmt; do
    printf '#!/bin/sh\nprintf "fixture %s\\n"\n' "$name" > "$sdk/bin/$name"
    chmod +x "$sdk/bin/$name"
done

printf 'existing compiler\n' > "$HOME/.local/bin/go"
if bash "$repo/scripts/install-go.sh" > "$scratch/output" 2>&1; then
    printf 'Expected installer to refuse an unmanaged compiler\n' >&2
    exit 1
fi
grep -F 'Will not replace an existing command' "$scratch/output"
grep -Fx 'existing compiler' "$HOME/.local/bin/go"
rm -- "$HOME/.local/bin/go"

bash "$repo/scripts/install-go.sh"
bash "$repo/scripts/install-go.sh"
[[ $("$HOME/.local/bin/go") == 'fixture go' ]]
[[ $("$HOME/.local/bin/gofmt") == 'fixture gofmt' ]]
