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
    let prevAvatar = 'assets/general-king.jpg';
    try {
      const old = JSON.parse(localStorage.getItem('soldierChessUser') || 'null');
      if (old && old.avatar) prevAvatar = old.avatar;
    } catch (_) {}

    const cleanEmail = user.email.trim().toLowerCase();
    const today = new Date().toISOString().slice(0, 10);
    const bonusKey = `soldierChessLoginCoin_${cleanEmail}_${today}`;
    if (!localStorage.getItem(bonusKey)) {
      try {
        const progKey = 'soldierChessCampaign_v1';
        const prog = JSON.parse(localStorage.getItem(progKey) || 'null') || {
          unlockedLevel: 1, currentLevel: 1, wins: 0, coins: 0,
          scorePoints: 0, aiWins: 0, pvpMatches: 0, onlineWins: 0, totalMatches: 0,
          unlockedItems: [], equippedItems: []
        };
        prog.coins = (prog.coins || 0) + 5;
        localStorage.setItem(progKey, JSON.stringify(prog));
        localStorage.setItem(bonusKey, '1');
        localStorage.setItem('soldierChessLoginToast', '+5 Login Coins added!');
      } catch (_) {}
    }

    localStorage.setItem('soldierChessUser', JSON.stringify({
      name: user.name.trim(),
      email: user.email.trim(),
      authMethod: user.authMethod,
      avatar: prevAvatar,
      loggedInAt: new Date().toISOString()
    }));
    window.location.href = 'lobby.html';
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

  // Google Sign-In
  googleSignInBtn.addEventListener('click', () => {
    if (GOOGLE_CLIENT_ID && window.google && window.google.accounts) {
      // Live Google Identity Services flow when Client ID is configured
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response) => {
          try {
            const payload = JSON.parse(atob(response.credential.split('.')[1]));
            saveUserAndProceed({
              name: payload.name || 'Commander',
              email: payload.email,
              authMethod: 'google'
            });
          } catch (_) {
            alert('Google Sign-In failed. Please try again.');
          }
        }
      });
      window.google.accounts.id.prompt();
      return;
    }

    // Local preview mode fallback when Client ID isn't configured yet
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
})();
