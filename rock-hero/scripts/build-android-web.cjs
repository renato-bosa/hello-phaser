// Mantém o site estático intacto e prepara uma cópia autossuficiente para Android.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');

function copy(source, target) {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(source, target);
}

function copyTree(source, target, accept) {
    for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
        const from = path.join(source, entry.name);
        const to = path.join(target, entry.name);
        if (!accept(entry)) continue;
        if (entry.isDirectory()) copyTree(from, to, accept);
        else if (entry.isFile()) copy(from, to);
    }
}

function replaceRequired(html, pattern, replacement) {
    if (!pattern.test(html)) throw new Error(`Index mudou: substituição obrigatória ausente (${pattern}).`);
    return html.replace(pattern, replacement);
}

// A limpeza só pode atingir esta pasta gerada, nunca um link para outro diretório.
if (path.dirname(output) !== root || fs.lstatSync(output, { throwIfNoEntry: false })?.isSymbolicLink()) {
    throw new Error('Diretório de saída inválido.');
}
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });

copyTree(path.join(root, 'js'), path.join(output, 'js'), entry => entry.isDirectory() || entry.name.endsWith('.js'));
const excludedFolders = new Set(['off', '_map-previews', 'piskel']);
const assetExtensions = new Set(['.json', '.png', '.jpg', '.jpeg', '.webp', '.gif', '.mp3', '.ogg']);
copyTree(path.join(root, 'assets'), path.join(output, 'assets'), entry =>
    entry.isDirectory() ? !excludedFolders.has(entry.name) : assetExtensions.has(path.extname(entry.name).toLowerCase()));

copy(path.join(root, 'node_modules/phaser/dist/phaser.min.js'), path.join(output, 'vendor/phaser.min.js'));
copy(path.join(root, 'node_modules/phaser/LICENSE.md'), path.join(output, 'vendor/PHASER-LICENSE.md'));
copy(path.join(root, 'node_modules/@capacitor/core/dist/capacitor.js'), path.join(output, 'vendor/capacitor.js'));
copy(path.join(root, 'node_modules/@capacitor/core/LICENSE'), path.join(output, 'vendor/CAPACITOR-LICENSE.txt'));
copy(path.join(root, 'node_modules/@capacitor/app/LICENSE'), path.join(output, 'vendor/CAPACITOR-APP-LICENSE.txt'));
const fontRoot = path.join(root, 'node_modules/@fontsource/rock-salt');
copy(path.join(fontRoot, 'files/rock-salt-latin-400-normal.woff2'), path.join(output, 'vendor/rock-salt.woff2'));
copy(path.join(fontRoot, 'LICENSE'), path.join(output, 'vendor/ROCK-SALT-LICENSE.txt'));
fs.writeFileSync(path.join(output, 'vendor/fonts.css'), `@font-face {
    font-family: 'Rock Salt'; font-style: normal; font-weight: 400; font-display: swap;
    src: url('./rock-salt.woff2') format('woff2');
}\n`);
copy(path.join(root, 'mobile/native.js'), path.join(output, 'native.js'));
copy(path.join(root, 'mobile/native.css'), path.join(output, 'native.css'));

let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
html = replaceRequired(html, /<title>[^<]*<\/title>/, '<title>The Lost Band</title>');
html = replaceRequired(html, /<link rel="preconnect" href="https:\/\/fonts.googleapis.com">[\s\S]*?<link href="https:\/\/fonts.googleapis.com\/css2[^>]+>/,
    '<link rel="stylesheet" href="vendor/fonts.css">');
html = replaceRequired(html, /https:\/\/cdn.jsdelivr.net\/npm\/phaser@3\.80\.1\/dist\/phaser.min.js/, 'vendor/phaser.min.js');
html = replaceRequired(html, /<\/head>/, '<link rel="stylesheet" href="native.css">\n</head>');
html = replaceRequired(html, /<\/body>/, '<script src="vendor/capacitor.js"></script>\n<script src="native.js"></script>\n</body>');
html = html.replace('initial-scale=1.0, user-scalable=no', 'initial-scale=1.0, user-scalable=no, viewport-fit=cover');
if (/(?:src|href)=["']https?:\/\//i.test(html)) throw new Error('O pacote ainda contém recurso externo no HTML.');
fs.writeFileSync(path.join(output, 'index.html'), html);

let count = 0, bytes = 0;
for (const file of fs.readdirSync(output, { recursive: true })) {
    const stat = fs.statSync(path.join(output, file));
    if (stat.isFile()) { count++; bytes += stat.size; }
}
console.log(`Android web: ${count} arquivos, ${(bytes / 1024 / 1024).toFixed(1)} MiB em dist/.`);
