#!/usr/bin/env node
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const data = JSON.parse(read('assets/branding/asset-index.json'));
const html = read('index.html');
const manifest = JSON.parse(read('manifest.json'));
const master = fs.readFileSync(path.join(root, data.source));
assert.equal(master.subarray(1, 4).toString(), 'PNG');
const masterSize = master.readUInt32BE(16);
assert.equal(master.readUInt32BE(20), masterSize, 'App icon master must be square');
assert(masterSize >= 1024, 'App icon master must support the largest published icon without enlargement');
assert.equal(manifest.background_color, data.background, 'Native launch background must match the icon palette');
assert(html.includes(`background: ${data.background};`), 'The boot screen must match the native launch background');
const release = JSON.parse(read('sw.js').match(/const RELEASE = (\{[^\n]+\});/)[1]);
const base = 'https://chanistics.github.io/bible-reading-plan-v3/';
assert.equal(new URL(manifest.id, base).href, new URL('./index.html', base).href, 'Keep the existing installed-app identity');
assert.equal(manifest.start_url, './index.html');
assert.equal(manifest.scope, './');
assert(html.includes('rel="manifest" href="manifest.json?v=2"'), 'The installed manifest URL must stay stable');
assert.equal(data.records.length, data.shell.length);
assert.equal(new Set(data.shell).size, data.shell.length);
for (const record of data.records) {
  const bytes = fs.readFileSync(path.join(root, record.path));
  const hash = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 12);
  assert(record.path.includes('-' + hash + '.'), `${record.path}: filename must change with image contents`);
  assert(data.shell.includes('./' + record.path));
  assert(release.assets.some(asset => asset.url === './' + record.path));
  if (record.path.endsWith('.png')) {
    assert.equal(bytes.subarray(1, 4).toString(), 'PNG');
    assert.equal(bytes.readUInt32BE(16), record.width);
    assert.equal(bytes.readUInt32BE(20), record.height);
  } else {
    assert.equal(bytes.subarray(8, 12).toString(), 'WEBP');
    assert(read('branding.css').includes(record.path));
  }
  if (record.kind === 'startup') {
    const landscape = record.orientation === 'landscape';
    assert.equal(record.width, (landscape ? record.cssHeight : record.cssWidth) * record.scale);
    assert.equal(record.height, (landscape ? record.cssWidth : record.cssHeight) * record.scale);
    assert(record.logoSize <= masterSize, 'Never enlarge the logo master');
    assert(html.includes(`href="${record.path}" media="screen and (device-width: ${record.cssWidth}px) and (device-height: ${record.cssHeight}px) and (-webkit-device-pixel-ratio: ${record.scale}) and (orientation: ${record.orientation})"`));
  }
}
assert.equal(data.records.filter(record => record.kind === 'startup').length, 38);
for (const icon of manifest.icons) {
  const record = data.records.find(item => item.path === icon.src);
  assert(record);
  assert.equal(icon.sizes, `${record.width}x${record.height}`);
  assert.equal(icon.purpose, record.kind === 'maskable' ? 'maskable' : 'any');
}
assert.deepEqual(manifest.icons.filter(icon => icon.purpose === 'any').map(icon => icon.sizes), ['192x192', '512x512', '1024x1024']);
assert.equal(manifest.icons.filter(icon => icon.purpose === 'maskable').length, 2);
assert(!read('style.css').includes("url('hero.png')"));

const bootIcon = manifest.icons.find(icon => icon.sizes === '1024x1024' && icon.purpose === 'any');
assert(html.includes(`<link rel="preload" as="image" href="${bootIcon.src}" fetchpriority="high">`));
assert(html.includes(`<img id="app-boot-logo" src="${bootIcon.src}"`), 'Boot artwork always uses the full-resolution asset');
assert(html.includes('<script src="app-boot.js?v=2"></script>'));
assert(release.assets.some(asset => asset.url === './app-boot.js?v=2'));
assert(html.includes('.app-native-launch .app-boot-screen img { display: none; }'), 'Installed launches must not replay the logo');
assert(html.includes('prefers-reduced-motion: reduce'));
(async () => {
  for (const fails of [false, true]) {
    let prepared = false, finished = false;
    const element = { addEventListener() {}, classList: { add() {}, remove() {} } };
    const context = { console, Date, setTimeout, clearTimeout,
      window: { addEventListener() {}, AppBoot: { async ready() { prepared = true; }, async finish({ failed }) { assert.equal(failed, fails); finished = true; } } },
      document: { getElementById: () => element },
      localStorage: { getItem: () => null, setItem() {} }, sessionStorage: { getItem: () => null } };
    vm.createContext(context);
    vm.runInContext(read('app.js'), context);
    await vm.runInContext(`appInitializationPromise = ${fails ? 'Promise.reject(new Error("test"))' : 'Promise.resolve()'}; enterApplication();`, context);
    assert(prepared && finished, 'Successful and failed initialization must both complete the boot sequence');
  }
  console.log(`Branding checks passed: ${data.records.length} versioned image assets, 38 pixel-matched launch screens, stable app identity, offline release inclusion and boot recovery.`);
})().catch(error => { console.error(error); process.exitCode = 1; });
