#!/bin/bash
set -e

DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
ROOT_DIR="$DIR/.."

echo "Building vcam-writer..."
cd "$ROOT_DIR/native/vcam-writer"
make clean
make

echo "Building vcam-plugin..."
cd "$ROOT_DIR/native/vcam-plugin"
make clean
make

echo "Build complete."
