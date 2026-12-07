#!/usr/bin/env node
// Gera js/vendor-three.js: só as partes do Three.js que o campo 3D das
// constelações usa (js/47-campo-3d.js), num script clássico com window.THREE.
// Uso: npm ci && node tools/build-three.mjs  (o three está nas devDependencies)
import { buildSync } from 'esbuild';
import { writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const parts = ['WebGLRenderer', 'Scene', 'Color', 'Fog', 'PerspectiveCamera', 'HemisphereLight', 'DirectionalLight', 'PointLight',
  'Mesh', 'Group', 'Line', 'BufferGeometry', 'CircleGeometry', 'CylinderGeometry', 'SphereGeometry', 'ConeGeometry', 'TorusGeometry',
  'RingGeometry', 'PlaneGeometry', 'DodecahedronGeometry', 'CapsuleGeometry', 'MeshStandardMaterial', 'MeshBasicMaterial', 'LineDashedMaterial',
  'CanvasTexture', 'Vector2', 'Vector3', 'Plane', 'Raycaster', 'MathUtils', 'SRGBColorSpace', 'ACESFilmicToneMapping', 'PCFSoftShadowMap', 'DoubleSide'];
const entry = `export { ${parts.join(', ')} } from 'three';`;
const { outputFiles } = buildSync({
  stdin: { contents: entry, resolveDir: root, loader: 'js' }, bundle: true, minify: true, format: 'iife', globalName: 'THREE',
  target: 'es2020', write: false, legalComments: 'none'
});
const version = JSON.parse((await import('node:fs')).readFileSync(join(root, 'node_modules/three/package.json'), 'utf8')).version;
const head = `/* three.js r${version.split('.')[1]} (https://threejs.org), licença MIT, Copyright 2010-2026 three.js authors.\n   Parte usada pelo campo 3D das constelações; gerado por tools/build-three.mjs. */\n`;
writeFileSync(join(root, 'js/vendor-three.js'), head + outputFiles[0].text);
console.log(`js/vendor-three.js: ${Math.round(outputFiles[0].contents.length / 1024)} KB`);
