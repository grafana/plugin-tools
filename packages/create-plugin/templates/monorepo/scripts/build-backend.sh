#!/bin/sh
# Builds the backend of every plugin that has one, for the shared Grafana development server.
# Docker runs a Linux container that matches this machine, so Apple Silicon needs arm64 binaries.
set -e

case "$(uname -m)" in
  arm64 | aarch64) target="build:linuxARM64" ;;
  *) target="build:linux" ;;
esac

found=0
for magefile in plugins/*/Magefile.go; do
  [ -e "$magefile" ] || continue

  if [ "$found" = 0 ] && ! command -v mage > /dev/null 2>&1; then
    echo "mage is not installed. Install it from https://magefile.org/ to build a plugin backend." >&2
    exit 1
  fi

  found=1
  dir=$(dirname "$magefile")
  echo "Building the backend of ${dir} (${target})"
  (cd "$dir" && mage -v "$target")
done

if [ "$found" = 0 ]; then
  echo "No plugin has a backend."
fi
