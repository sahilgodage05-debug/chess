(function () {
  var force = window.location.search.indexOf('splash=1') !== -1;
  try {
    if (!force && sessionStorage.getItem('nexagrid_splash_shown') === '1') return;
    sessionStorage.setItem('nexagrid_splash_shown', '1');
  } catch (e) {}

  var style = document.createElement('style');
  style.textContent =
    '#nexagrid-splash{position:fixed;inset:0;z-index:99999;background:#12161b;' +
    'display:flex;align-items:center;justify-content:center;' +
    'opacity:1;transition:opacity 0.45s ease;pointer-events:all;}' +
    '#nexagrid-splash.ng-hide{opacity:0;pointer-events:none;}' +
    '#nexagrid-splash img{width:min(70vw,360px);max-height:72vh;object-fit:contain;' +
    'animation:ngZoomIn 0.7s cubic-bezier(0.22,1,0.36,1) both;}' +
    '@keyframes ngZoomIn{from{opacity:0;transform:scale(0.9);}to{opacity:1;transform:scale(1);}}';
  document.head.appendChild(style);

  var overlay = document.createElement('div');
  overlay.id = 'nexagrid-splash';
  var img = document.createElement('img');
  img.src = 'assets/nexagrid-splash.jpg';
  img.alt = 'NexaGrid Labs';
  overlay.appendChild(img);
  document.body.appendChild(overlay);

  setTimeout(function () {
    overlay.classList.add('ng-hide');
    setTimeout(function () {
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    }, 480);
  }, 2000);
})();
