import { ensureFirebaseAuth, signInWithGoogleFirebase, syncPlayerToCloud } from './firebaseClient.js?v=11';

(function () {
  'use strict';

  const loginForm = document.getElementById('loginForm');
  const guestPlayBtn = document.getElementById('guestPlayBtn');
  const nameInput = document.getElementById('playerName');
  const emailInput = document.getElementById('playerEmail');
  const nameError = document.getElementById('nameError');
  const emailError = document.getElementById('emailError');
  const googleSignInBtn = document.getElementById('googleSignInBtn');
  const authNotice = document.getElementById('authNotice');

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const GUEST_PROFILE_KEY = 'soldierChessGuestProfile';

  function showNotice(msg, isError = false) {
    if (!authNotice) return;
    authNotice.textContent = msg;
    authNotice.classList.remove('hidden');
    authNotice.classList.toggle('is-error', isError);
  }

  function clearNotice() {
    if (!authNotice) return;
    authNotice.textContent = '';
    authNotice.classList.add('hidden');
    authNotice.classList.remove('is-error');
  }

  function detectEmbeddedOrWebView() {
    let isIframe = false;
    try {
      isIframe = window.self !== window.top;
    } catch (_) {
      isIframe = true;
    }
    const ua = navigator.userAgent || '';
    const isAndroidWebView = /;\s*wv\)/i.test(ua);
    const isIOSWebView = /iphone|ipad|ipod/i.test(ua) && !/safari/i.test(ua);
    return { isIframe, isAndroidWebView, isIOSWebView, isRestricted: isIframe || isAndroidWebView || isIOSWebView };
  }

  function getOrCreateGuestProfile() {
    try {
      const saved = JSON.parse(localStorage.getItem(GUEST_PROFILE_KEY) || 'null');
      if (saved && saved.name && saved.email) return saved;
    } catch (_) {}

    const num = Math.floor(1000 + Math.random() * 9000);
    const suffix = Math.random().toString(36).slice(2, 8);
    const profile = {
      name: `Commander_${num}`,
      email: `guest_${num}_${suffix}@guest.local`,
      avatar: 'assets/app-icon.png',
      authMethod: 'guest'
    };
    try {
      localStorage.setItem(GUEST_PROFILE_KEY, JSON.stringify(profile));
    } catch (_) {}
    return profile;
  }

  function setButtonsBusy(busy) {
    if (guestPlayBtn) guestPlayBtn.disabled = busy;
    if (googleSignInBtn && !env.isRestricted) googleSignInBtn.disabled = busy;
  }

  function saveUserAndProceed(user) {
    let prevAvatar = 'assets/app-icon.png';
    try {
      const old = JSON.parse(localStorage.getItem('soldierChessUser') || 'null');
      if (old && old.avatar) prevAvatar = old.avatar;
    } catch (_) {}

    const finalAvatar = user.avatar || prevAvatar;
    const cleanName = user.name.trim();
    const cleanEmail = user.email.trim();
    try {
      localStorage.setItem('soldierChessUser', JSON.stringify({
        name: cleanName,
        email: cleanEmail,
        authMethod: user.authMethod,
        avatar: finalAvatar,
        loggedInAt: new Date().toISOString()
      }));
    } catch (_) {}

    setButtonsBusy(true);
    const syncTask = syncPlayerToCloud({
      name: cleanName,
      email: cleanEmail,
      avatar: finalAvatar
    }).catch(() => {});
    const timeoutTask = new Promise((resolve) => setTimeout(resolve, 1500));
    Promise.race([syncTask, timeoutTask]).finally(() => {
      window.location.href = 'lobby.html';
    });
  }

  const env = detectEmbeddedOrWebView();
  if (env.isRestricted && googleSignInBtn) {
    googleSignInBtn.disabled = true;
    googleSignInBtn.classList.add('is-disabled');
    googleSignInBtn.title = 'Google Sign-In is unavailable inside embedded portals or WebViews.';
    showNotice('Playing in embedded/app view: use Play as Guest or Name & Email to enter.');
  }

  // Pre-fill if returning non-guest user
  try {
    const existing = JSON.parse(localStorage.getItem('soldierChessUser') || 'null');
    if (existing && existing.name && existing.email && existing.authMethod !== 'guest') {
      nameInput.value = existing.name;
      emailInput.value = existing.email;
    }
  } catch (_) {}

  // Instant Guest Play (portal-friendly, persistent across sessions)
  if (guestPlayBtn) {
    guestPlayBtn.addEventListener('click', () => {
      clearNotice();
      guestPlayBtn.textContent = 'Entering Lobby...';
      ensureFirebaseAuth().catch(() => {});
      const guest = getOrCreateGuestProfile();
      saveUserAndProceed(guest);
    });
  }

  // Standard Name + Email Login
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    clearNotice();
    let valid = true;

    const nameVal = nameInput.value.trim();
    const emailVal = emailInput.value.trim();

    if (nameVal.length < 2) {
      nameError.textContent = 'Please enter at least 2 characters for your name.';
      nameInput.classList.add('invalid');
      valid = false;
    } else {
      nameError.textContent = '';
      nameInput.classList.remove('invalid');
    }

    if (!EMAIL_REGEX.test(emailVal)) {
      emailError.textContent = 'Please enter a valid email address.';
      emailInput.classList.add('invalid');
      valid = false;
    } else {
      emailError.textContent = '';
      emailInput.classList.remove('invalid');
    }

    if (!valid) return;

    saveUserAndProceed({
      name: nameVal,
      email: emailVal,
      authMethod: 'email'
    });
  });

  // Google Sign-In (normal browser only; clean inline fallback on error)
  if (googleSignInBtn) {
    googleSignInBtn.addEventListener('click', async () => {
      clearNotice();
      if (env.isRestricted) {
        showNotice('Google Sign-In popup is blocked here. Tap Play as Guest or enter your Name & Email.');
        return;
      }
      try {
        googleSignInBtn.disabled = true;
        const gUser = await signInWithGoogleFirebase();
        if (gUser && gUser.email) {
          saveUserAndProceed({
            name: gUser.name,
            email: gUser.email,
            avatar: gUser.avatar,
            authMethod: 'google'
          });
          return;
        }
        showNotice('Google Sign-In could not complete. Try Play as Guest or Name & Email.', true);
      } catch (err) {
        const code = err?.code || '';
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
          showNotice('Google Sign-In cancelled. You can also tap Play as Guest anytime.');
        } else if (code === 'auth/popup-blocked') {
          showNotice('Popup blocked by browser. Allow popups or tap Play as Guest.', true);
        } else if (code === 'auth/unauthorized-domain') {
          showNotice('Google Sign-In is not enabled for this domain yet. Tap Play as Guest or use Email.', true);
        } else {
          showNotice('Google Sign-In unavailable right now. Tap Play as Guest or use Email.', true);
        }
      } finally {
        if (!env.isRestricted) googleSignInBtn.disabled = false;
      }
    });
  }

  function tryLockLandscape() {
    if (window.innerWidth <= 950 && screen.orientation && screen.orientation.lock) {
      screen.orientation.lock('landscape').catch(() => {});
    }
  }
  window.addEventListener('pointerdown', tryLockLandscape, { once: true });
})();
