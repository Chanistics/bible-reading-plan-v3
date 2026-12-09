(function () {
  'use strict';
  const classes = document.documentElement.classList;
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  let started = false;
  let closed = false;
  let shownAt = null;
  let readyPromise;
  let finishPromise;
  let fallback;

  function dismiss() {
    closed = true;
    clearTimeout(fallback);
    classes.remove('app-booting', 'app-revealing', 'app-boot-android');
    document.getElementById('app-boot-screen')?.setAttribute('aria-hidden', 'true');
  }

  async function ready() {
    if (!started || closed) return false;
    if (readyPromise) return readyPromise;
    readyPromise = (async () => {
      const image = document.getElementById('app-boot-logo');
      if (!image) return false;
      let timeout;
      try {
        await Promise.race([
          image.decode(),
          new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error('Logo timed out')), 1500); })
        ]);
        if (closed || !image.complete || !image.naturalWidth) return false;
        // Let the decoded logo paint before synchronous reading-plan setup begins.
        await new Promise(resolve => {
          const timer = setTimeout(resolve, 100);
          requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(timer); resolve(); }));
        });
        if (closed) return false;
        shownAt = performance.now();
        return true;
      } catch (_) {
        return false;
      } finally { clearTimeout(timeout); }
    })();
    return readyPromise;
  }

  function finish({ failed = false } = {}) {
    if (!started || closed) return Promise.resolve();
    if (finishPromise) return finishPromise;
    finishPromise = (async () => {
      const hasLogo = await ready();
      if (closed) return;
      if (!failed && hasLogo && !reducedMotion && document.visibilityState === 'visible') {
        const remaining = Math.max(0, 1500 - (performance.now() - shownAt));
        if (remaining) await new Promise(resolve => setTimeout(resolve, remaining));
        if (closed) return;
        classes.add('app-revealing');
        await new Promise(resolve => setTimeout(resolve, 280));
      }
    })().finally(dismiss);
    return finishPromise;
  }

  try {
    started = JSON.parse(localStorage.getItem('parashat_tracker_state') || 'null')?.hasEntered === true;
  } catch (_) { /* The welcome screen remains available if storage is unavailable. */ }
  try { started = started || sessionStorage.getItem('returnToBibleReader') === '1'; } catch (_) { /* Optional reader restore. */ }
  if (started) {
    // Match the smaller Android launch artwork before the first browser paint.
    const android = window.navigator?.userAgentData?.platform === 'Android' || /Android/i.test(window.navigator?.userAgent || '');
    if (android && window.matchMedia?.('(display-mode: standalone)').matches) classes.add('app-boot-android');
    classes.add('app-booting');
    fallback = setTimeout(dismiss, 10000);
  }
  window.AppBoot = { ready, finish };
})();
