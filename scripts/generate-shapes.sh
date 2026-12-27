#!/usr/bin/env bash
# Usage: scripts/generate-shapes.sh <path to an m3shapes checkout>
# https://github.com/soramanew/m3shapes
set -euo pipefail

m3shapes=$(realpath "${1:?path to an m3shapes checkout}")
cd "$(dirname "$0")/.."

build=$(mktemp -d)
trap 'rm -rf "$build"' EXIT

read -ra qt_flags <<< "$(pkg-config --cflags --libs Qt6Core)"
clang++ -std=c++20 -fPIC -Wall -Wextra -I"$m3shapes/include" \
    scripts/generate-shapes.cpp "$m3shapes"/src/{core,morph,shapes}/*.cpp \
    "${qt_flags[@]}" -o "$build/generate-shapes"
"$build/generate-shapes"
npx prettier --write components/{home/modules,layout/header,docs/bar}/_shapes.scss components/home/hero/outlines.ts
