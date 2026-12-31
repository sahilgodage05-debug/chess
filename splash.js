(function () {
  var force = window.location.search.indexOf('splash=1') !== -1;
  try {
    if (!force && sessionStorage.getItem('basalshore_splash_shown') === '1') return;
    sessionStorage.setItem('basalshore_splash_shown', '1');
  } catch (e) {}

  var style = document.createElement('style');
  style.textContent =
    '#basalshore-splash{position:fixed;inset:0;z-index:100005;background:#0e1319;' +
    'width:100vw;height:100vh;height:100dvh;display:flex;align-items:center;justify-content:center;' +
    'overflow:hidden;opacity:1;transition:opacity 0.45s ease;pointer-events:all;' +
    'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);}' +
    '#basalshore-splash.bs-hide{opacity:0;pointer-events:none;}' +
    '#basalshore-splash img{width:100%;height:100%;object-fit:contain;display:block;' +
    'user-select:none;-webkit-user-select:none;-webkit-user-drag:none;' +
    'animation:bsSplashIn 0.65s cubic-bezier(0.22,1,0.36,1) both;}' +
    '@keyframes bsSplashIn{from{opacity:0;transform:scale(0.95);}to{opacity:1;transform:scale(1);}}';
  document.head.appendChild(style);

  var overlay = document.createElement('div');
  overlay.id = 'basalshore-splash';
  overlay.setAttribute('aria-label', 'Basalshore Labs Presents');

  var img = document.createElement('img');
  img.src = 'assets/basalshore-splash.jpg?v=1';
  img.alt = 'Basalshore Labs Presents';
  img.decoding = 'sync';
  img.setAttribute('fetchpriority', 'high');
  overlay.appendChild(img);
  document.body.appendChild(overlay);

  var hidden = false;
  var hideTimer = null;
  var maxTimer = null;

  function hideSplash() {
    if (hidden) return;
    hidden = true;
    if (hideTimer) clearTimeout(hideTimer);
    if (maxTimer) clearTimeout(maxTimer);
    overlay.classList.add('bs-hide');
    setTimeout(function () {
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      if (style.parentNode) style.parentNode.removeChild(style);
    }, 480);
  }

  function scheduleHide(delay) {
    if (hidden || hideTimer) return;
    hideTimer = setTimeout(hideSplash, delay);
  }

  if (img.complete && img.naturalWidth > 0) {
    scheduleHide(2200);
  } else {
    img.addEventListener('load', function () {
      scheduleHide(2000);
    }, { once: true });
    img.addEventListener('error', function () {
      scheduleHide(200);
    }, { once: true });
  }

  // Safety cap so slow networks never stall on splash
  maxTimer = setTimeout(hideSplash, 4500);

  // Tap/click to skip after initial frame
  setTimeout(function () {
    overlay.addEventListener('pointerdown', hideSplash, { once: true });
  }, 250);
})();
