#!/bin/sh
# Fabrique outil.js à partir de src/ (il faut : npm i three@0.160.0 esbuild)
D=/home/claude/jeux/outils/pnj; mkdir -p $D/donnees $D/src $D/fabrication
cd /home/claude/pnj_src && NODE_PATH=/home/claude/work/node_modules /home/claude/work/node_modules/.bin/esbuild src/main.js --bundle --minify --target=es2020 --format=iife --outfile=$D/outil.js --log-level=warning
cp src/*.js $D/src/; cp src/index.html src/style.css $D/; cp fab/*.py fab/lod.mjs fab/tout.sh construire.sh $D/fabrication/; cp sortie/*.webp sortie/anims.* sortie/corps.* $D/donnees/; cp /home/claude/jeux/outils/batiments/f?.woff2 $D/
