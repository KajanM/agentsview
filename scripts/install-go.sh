#!/usr/bin/env bash
# Install the Go version required by this checkout on Linux, without sudo.
set -euo pipefail

repo=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
version=$(awk '$1 == "go" { print $2; exit }' "$repo/go.mod")
if [[ ! $version =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
    printf 'Expected a Go release version in go.mod, got %s\n' "$version" >&2
    exit 1
fi

case "$(uname -s)/$(uname -m)" in
    Linux/x86_64) arch=amd64 ;;
    Linux/aarch64) arch=arm64 ;;
    *) printf 'This installer supports Linux on amd64 and arm64. See https://go.dev/doc/install.\n' >&2; exit 1 ;;
esac

root="$HOME/.local/share/agentsview-go"
bin="$HOME/.local/bin"
toolchain="$root/go$version"
archive="go$version.linux-$arch.tar.gz"

for name in go gofmt; do
    link="$bin/$name"
    if [[ -e $link || -L $link ]]; then
        case "$(readlink -- "$link" || true)" in
            "$root"/go*/bin/"$name") ;;
            *) printf 'Will not replace an existing command at %s\n' "$link" >&2; exit 1 ;;
        esac
    fi
done

mkdir -p -- "$root" "$bin"
if [[ ! -x $toolchain/bin/go || ! -x $toolchain/bin/gofmt ]]; then
    tmp=$(mktemp -d "$root/.install.XXXXXX")
    trap 'rm -rf -- "$tmp"' EXIT
    checksum=$(curl -fsSL 'https://go.dev/dl/?mode=json&include=all' | python3 -c '
import json, re, sys
for release in json.load(sys.stdin):
    for archive in release["files"]:
        if archive["filename"] == sys.argv[1] and re.fullmatch(r"[0-9a-f]{64}", archive["sha256"]):
            print(archive["sha256"])
            sys.exit(0)
sys.exit(f"No verified Go release found for {sys.argv[1]}")
' "$archive")
    curl -fsSL "https://go.dev/dl/$archive" -o "$tmp/$archive"
    (cd -- "$tmp" && printf '%s  %s\n' "$checksum" "$archive" | sha256sum --check)
    tar -xzf "$tmp/$archive" -C "$tmp"
    mv -T -- "$tmp/go" "$toolchain"
fi

for name in go gofmt; do
    ln -sfn -- "$toolchain/bin/$name" "$bin/$name"
done
printf 'Go %s installed. Ensure %s is on PATH, then run go version.\n' "$version" "$bin"
