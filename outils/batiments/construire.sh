#!/bin/sh
# Fabrique outil.js à partir de src/ (il faut : npm i three@0.160.0 esbuild)
cd /home/claude && NODE_PATH=/home/claude/node_modules npx esbuild jeux/outils/batiments/src/main.js --bundle --minify --target=es2020 --format=iife --outfile=jeux/outils/batiments/outil.js --log-level=warning
