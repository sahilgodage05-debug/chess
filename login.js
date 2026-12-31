import { signInWithGoogleFirebase, syncPlayerToCloud } from './firebaseClient.js?v=10';

(function () {
  'use strict';

  // Optional: Paste your Google OAuth 2.0 Client ID here when deploying live
  const GOOGLE_CLIENT_ID = '';

  const loginForm = document.getElementById('loginForm');
  const nameInput = document.getElementById('playerName');
  const emailInput = document.getElementById('playerEmail');
  const nameError = document.getElementById('nameError');
  const emailError = document.getElementById('emailError');
  const googleSignInBtn = document.getElementById('googleSignInBtn');

  const googleModal = document.getElementById('googleModal');
  const googleDemoForm = document.getElementById('googleDemoForm');
  const gDemoName = document.getElementById('gDemoName');
  const gDemoEmail = document.getElementById('gDemoEmail');
  const closeGoogleModal = document.getElementById('closeGoogleModal');

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function saveUserAndProceed(user) {
    let prevAvatar = 'assets/app-icon.png';
    try {
      const old = JSON.parse(localStorage.getItem('soldierChessUser') || 'null');
      if (old && old.avatar) prevAvatar = old.avatar;
    } catch (_) {}

    const finalAvatar = user.avatar || prevAvatar;
    localStorage.setItem('soldierChessUser', JSON.stringify({
      name: user.name.trim(),
      email: user.email.trim(),
      authMethod: user.authMethod,
      avatar: finalAvatar,
      loggedInAt: new Date().toISOString()
    }));
    syncPlayerToCloud({
      name: user.name.trim(),
      email: user.email.trim(),
      avatar: finalAvatar
    }).finally(() => {
      window.location.href = 'lobby.html';
    });
  }

  // Pre-fill if returning user
  try {
    const existing = JSON.parse(localStorage.getItem('soldierChessUser') || 'null');
    if (existing && existing.name && existing.email) {
      nameInput.value = existing.name;
      emailInput.value = existing.email;
    }
  } catch (_) {
    // ignore storage parse error
  }

  // Standard Name + Email Login
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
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

  // Google Sign-In (Live Firebase Google Auth with offline fallback)
  googleSignInBtn.addEventListener('click', async () => {
    try {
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
    } catch (err) {
      console.warn('Firebase Google Sign-In fallback:', err);
    }

    // Fallback modal if popup blocked or offline
    gDemoName.value = nameInput.value.trim() || 'Commander';
    gDemoEmail.value = emailInput.value.trim() || '';
    googleModal.classList.remove('hidden');
  });

  closeGoogleModal.addEventListener('click', () => {
    googleModal.classList.add('hidden');
  });

  googleDemoForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const gName = gDemoName.value.trim();
    const gEmail = gDemoEmail.value.trim();
    if (!gName || !EMAIL_REGEX.test(gEmail)) return;

    saveUserAndProceed({
      name: gName,
      email: gEmail,
      authMethod: 'google-preview'
    });
  });

  function tryLockLandscape() {
    if (window.innerWidth <= 950 && screen.orientation && screen.orientation.lock) {
      screen.orientation.lock('landscape').catch(() => {});
    }
  }
  window.addEventListener('pointerdown', tryLockLandscape, { once: true });
})();
