const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../app-boot.js'), 'utf8');
const flush = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };

function fixture({ state = { hasEntered: true }, restore = false, reduced = false, decode = 'success', visible = true, installed = false, ios = false } = {}) {
  let now = 0, id = 0;
  const timers = new Map(), classes = new Set(), attributes = {};
  const schedule = (fn, ms) => { timers.set(++id, { fn, at: now + ms }); return id; };
  const logo = { complete: decode === 'success', naturalWidth: decode === 'success' ? 1024 : 0,
    decode: () => decode === 'pending' ? new Promise(() => {}) : decode === 'error' ? Promise.reject(new Error('Image failed')) : Promise.resolve() };
  const context = { window: { navigator: { standalone: ios },
    matchMedia: query => ({ matches: query === '(display-mode: standalone)' ? installed : reduced }) },
    document: { visibilityState: visible ? 'visible' : 'hidden',
      documentElement: { classList: { add: (...keys) => keys.forEach(key => classes.add(key)), remove: (...keys) => keys.forEach(key => classes.delete(key)) } },
      getElementById: name => name === 'app-boot-logo' ? logo : { setAttribute: (key, value) => { attributes[key] = value; } } },
    localStorage: { getItem: () => { if (state === 'blocked') throw new Error('Denied'); return state === 'corrupt' ? '{' : JSON.stringify(state); } },
    sessionStorage: { getItem: () => restore ? '1' : null },
    performance: { now: () => now }, setTimeout: schedule, clearTimeout: timer => timers.delete(timer),
    requestAnimationFrame: fn => schedule(fn, 16) };
  vm.runInNewContext(source, context);
  async function advance(ms) {
    const target = now + ms;
    await flush();
    while (true) {
      const next = [...timers.entries()].filter(([, timer]) => timer.at <= target).sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) break;
      now = next[1].at;
      timers.delete(next[0]);
      next[1].fn();
      await flush();
    }
    now = target;
    await flush();
  }
  return { api: context.window.AppBoot, classes, timers, attributes, advance };
}

(async () => {
  for (const state of [null, { hasEntered: false }, 'corrupt', 'blocked']) {
    const test = fixture({ state });
    assert(!test.classes.has('app-booting'));
    await test.api.ready();
    await test.api.finish();
    assert.equal(test.timers.size, 0);
  }
  const normal = fixture();
  assert(normal.classes.has('app-booting'));
  const ready = normal.api.ready();
  await normal.advance(32);
  assert.equal(await ready, true);
  const finished = normal.api.finish();
  assert.equal(normal.api.finish(), finished, 'Concurrent finish calls share one transition');
  await normal.advance(699);
  assert(!normal.classes.has('app-revealing'));
  await normal.advance(1);
  assert(normal.classes.has('app-revealing'));
  await normal.advance(280);
  await finished;
  assert.equal(normal.classes.size, 0);
  assert.equal(normal.attributes['aria-hidden'], 'true');
  assert.equal(normal.timers.size, 0);

  for (const options of [{ reduced: true }, { visible: false }, { failed: true }, { decode: 'error' }, { decode: 'pending' }]) {
    const test = fixture(options);
    const done = test.api.finish({ failed: Boolean(options.failed) });
    await test.advance(options.decode === 'pending' ? 1500 : 32);
    await done;
    assert.equal(test.classes.size, 0, JSON.stringify(options));
    assert.equal(test.timers.size, 0);
  }
  const restored = fixture({ state: null, restore: true });
  assert(restored.classes.has('app-booting'));
  await restored.advance(10000);
  assert.equal(restored.classes.size, 0, 'Missing application script cannot leave a permanent overlay');
  await restored.api.finish();
  assert.equal(restored.timers.size, 0);
  for (const options of [{ installed: true }, { ios: true }, { installed: true, decode: 'pending' }, { installed: true, decode: 'error' }]) {
    const test = fixture(options);
    assert(test.classes.has('app-native-launch'));
    assert(test.classes.has('app-booting'), 'Keep unfinished app content hidden during installed launches');
    assert.equal(await test.api.ready(), false, 'Installed launches must not wait for or display a second logo');
    await test.api.finish();
    assert.equal(test.classes.size, 0, 'Installed apps reveal the dashboard without decorative delays');
    assert.equal(test.timers.size, 0);
  }
  const installedFallback = fixture({ installed: true });
  await installedFallback.advance(10000);
  assert.equal(installedFallback.classes.size, 0, 'Installed launch still recovers from missing application code');
  console.log('Boot checks passed: browser logo/fade, installed launch without repeated logo or delay, iOS standalone, reduced motion, failed/slow images, initialization failure and timeout recovery.');
})().catch(error => { console.error(error); process.exitCode = 1; });
