import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const version = pkg.version || '4.0.1';
const tag = process.env.GITHUB_REF_NAME || `v${version}`;

const skipDirs = new Set(['node_modules', '.git', 'src', 'android', 'assets', '.github', 'win-unpacked', 'mac', 'linux-unpacked']);
const exes = [];

function walk(dir, depth = 0) {
  if (depth > 4) return;
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of entries) {
    if (skipDirs.has(e.name) || /unpacked/i.test(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, depth + 1);
    else if (/\.exe$/i.test(e.name) && !/(unins|elevate|squirrel|7za|makensis|app-builder)/i.test(e.name)) {
      const st = fs.statSync(full);
      if (st.size > 5 * 1024 * 1024) exes.push({ full, name: e.name, size: st.size });
    }
  }
}

walk('.');
exes.sort((a, b) => {
  const aSetup = /setup|install/i.test(a.name) ? 1 : 0;
  const bSetup = /setup|install/i.test(b.name) ? 1 : 0;
  if (aSetup !== bSetup) return bSetup - aSetup;
  return b.size - a.size;
});

if (!exes.length) {
  console.error('Installer .exe file nahi mili!');
  process.exit(1);
}

const picked = exes[0];
const outDir = path.dirname(picked.full);
const cleanExeName = `JJ-Plast-Works-ERP-Setup-${version}.exe`;
const cleanExePath = path.join(outDir, cleanExeName);

if (path.resolve(picked.full) !== path.resolve(cleanExePath)) {
  fs.copyFileSync(picked.full, cleanExePath);
}

const buf = fs.readFileSync(cleanExePath);
const sha512 = crypto.createHash('sha512').update(buf).digest('base64');
const size = buf.length;
const releaseDate = new Date().toISOString();

const latestYmlPath = path.join(outDir, 'latest.yml');
const ymlContent = [
  `version: ${version}`,
  'files:',
  `  - url: ${cleanExeName}`,
  `    sha512: ${sha512}`,
  `    size: ${size}`,
  `path: ${cleanExeName}`,
  `sha512: ${sha512}`,
  `releaseDate: '${releaseDate}'`,
  '',
].join('\n');
fs.writeFileSync(latestYmlPath, ymlContent, 'utf8');
console.log('Generated latest.yml:', latestYmlPath, '->', cleanExeName, `(${size} bytes)`);

const filesToUpload = [latestYmlPath, cleanExePath];
const srcBlockmap = picked.full + '.blockmap';
const dstBlockmap = cleanExePath + '.blockmap';
if (fs.existsSync(srcBlockmap)) {
  if (path.resolve(srcBlockmap) !== path.resolve(dstBlockmap)) fs.copyFileSync(srcBlockmap, dstBlockmap);
  filesToUpload.push(dstBlockmap);
}

const runGh = (args) => execFileSync('gh', args, { stdio: 'inherit', env: process.env });

let exists = false;
try {
  execFileSync('gh', ['release', 'view', tag], { stdio: 'ignore', env: process.env });
  exists = true;
} catch {}

if (!exists) {
  try {
    runGh(['release', 'create', tag, '--title', `JJ Plast Works ERP ${tag}`, '--notes', `Auto-update release ${tag}`]);
  } catch {}
}

try { runGh(['release', 'edit', tag, '--draft=false']); } catch {}
try { runGh(['release', 'edit', tag, '--latest']); } catch {}

runGh(['release', 'upload', tag, ...filesToUpload, '--clobber']);
console.log('AUTO-UPDATE READY! Uploaded latest.yml + Setup to Release:', tag);
