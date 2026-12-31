import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import {
  getDatabase,
  ref,
  set,
  get,
  update,
  push,
  remove,
  onValue,
  onChildAdded,
  onDisconnect,
  runTransaction,
  query,
  limitToLast
} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-database.js';

export const firebaseConfig = {
  apiKey: 'AIzaSyC0UaLwm1GvlceTmfnMEfCdxKrB1VIh_-A',
  authDomain: 'soldier-chess-3d.firebaseapp.com',
  databaseURL: 'https://soldier-chess-3d-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'soldier-chess-3d',
  storageBucket: 'soldier-chess-3d.firebasestorage.app',
  messagingSenderId: '599464173291',
  appId: '1:599464173291:web:f27aa7d4f8f1d5c76fa8ae'
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

export function emailToKey(email) {
  return String(email || '').trim().toLowerCase().replace(/[.#$[\]/]/g, '_');
}

let _authModulePromise = null;
let _authReadyPromise = null;
let _anonWarned = false;

function loadAuthModule() {
  if (!_authModulePromise) {
    _authModulePromise = import('https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js');
  }
  return _authModulePromise;
}

export async function ensureFirebaseAuth() {
  try {
    const authMod = await loadAuthModule();
    const auth = authMod.getAuth(app);
    if (auth.currentUser) return auth.currentUser;
    if (_authReadyPromise) return await _authReadyPromise;

    _authReadyPromise = (async () => {
      // Wait for Firebase to restore any existing Google/Anonymous session first
      const restored = await new Promise((resolve) => {
        let settled = false;
        const timer = setTimeout(() => {
          if (!settled) {
            settled = true;
            resolve(auth.currentUser || null);
          }
        }, 4000);
        const unsub = authMod.onAuthStateChanged(
          auth,
          (u) => {
            if (!settled) {
              settled = true;
              clearTimeout(timer);
              try { unsub(); } catch (_) {}
              resolve(u || null);
            }
          },
          () => {
            if (!settled) {
              settled = true;
              clearTimeout(timer);
              resolve(null);
            }
          }
        );
      });
      if (restored) return restored;
      const cred = await authMod.signInAnonymously(auth);
      return cred.user || null;
    })();

    const user = await _authReadyPromise;
    if (!user) _authReadyPromise = null;
    return user;
  } catch (err) {
    _authReadyPromise = null;
    if (!_anonWarned) {
      _anonWarned = true;
      console.warn('Firebase Anonymous Auth unavailable (enable Anonymous provider in Firebase Console):', err?.code || err?.message || err);
    }
    return null;
  }
}

function attachAuthedListener(subscribeFn) {
  let cancelled = false;
  let realUnsub = null;
  ensureFirebaseAuth()
    .catch(() => null)
    .then(() => {
      if (cancelled) return;
      realUnsub = subscribeFn();
    });
  return () => {
    cancelled = true;
    if (typeof realUnsub === 'function') {
      try { realUnsub(); } catch (_) {}
    }
  };
}

// Warm up auth silently in background without blocking lobby/login render
if (typeof window !== 'undefined') {
  setTimeout(() => { ensureFirebaseAuth().catch(() => {}); }, 0);
}

export async function signInWithGoogleFirebase() {
  const { getAuth, GoogleAuthProvider, signInWithPopup } = await loadAuthModule();
  const auth = getAuth(app);
  const googleProvider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, googleProvider);
  const u = result.user;
  _authReadyPromise = Promise.resolve(u);
  return {
    name: u.displayName || (u.email ? u.email.split('@')[0] : 'Commander'),
    email: u.email || '',
    avatar: u.photoURL || 'assets/app-icon.png',
    uid: u.uid
  };
}

export async function syncPlayerToCloud(profile) {
  const key = emailToKey(profile?.email);
  if (!key) return;
  try {
    await ensureFirebaseAuth();
    const pRef = ref(db, `players/${key}`);
    await update(pRef, {
      name: profile.name || 'Commander',
      email: (profile.email || '').trim().toLowerCase(),
      username: profile.username || '',
      usernameLower: profile.username ? String(profile.username).toLowerCase() : '',
      avatar: profile.avatar || 'assets/app-icon.png',
      rank: profile.rank || '🔰 Recruit I',
      level: profile.level || 1,
      coins: profile.coins ?? 0,
      wins: profile.wins || 0,
      matches: profile.matches || 0,
      xp: profile.xp || 0,
      equippedItems: Array.isArray(profile.equippedItems) ? profile.equippedItems : [],
      online: true,
      lastSeen: Date.now()
    });
    onDisconnect(ref(db, `players/${key}/online`)).set(false);
  } catch (_) {}
}

export async function deletePlayerFromCloud(email, username = '') {
  const key = emailToKey(email);
  if (!key) return { ok: false, reason: 'missing-email' };
  try {
    await ensureFirebaseAuth();
    const ops = [
      remove(ref(db, `players/${key}`)),
      remove(ref(db, `invites/${key}`)),
      remove(ref(db, `squadInvites/${key}`)),
      remove(ref(db, `teamInvites/${key}`)),
      remove(ref(db, `gifts/${key}`))
    ];
    const uname = String(username || '').trim().toLowerCase().replace(/^@+/, '');
    if (uname) ops.push(remove(ref(db, `usernames/${uname}`)));
    const results = await Promise.allSettled(ops);
    const failed = results.filter((r) => r.status === 'rejected').length;
    return { ok: failed === 0, failed };
  } catch (err) {
    return { ok: false, reason: String(err?.message || err) };
  }
}

export async function fetchPlayerByEmail(email) {
  const key = emailToKey(email);
  if (!key) return null;
  try {
    await ensureFirebaseAuth();
    const snap = await get(ref(db, `players/${key}`));
    return snap.exists() ? snap.val() : null;
  } catch (_) {
    return null;
  }
}

export function pickHigherRankBoard(whiteMeta, blackMeta) {
  const wEq = Array.isArray(whiteMeta?.equippedItems) ? whiteMeta.equippedItems : [];
  const bEq = Array.isArray(blackMeta?.equippedItems) ? blackMeta.equippedItems : [];
  const wRP = Number(whiteMeta?.rankPoints) || 0;
  const bRP = Number(blackMeta?.rankPoints) || 0;
  const wLvl = Number(whiteMeta?.level) || 1;
  const bLvl = Number(blackMeta?.level) || 1;
  const blackIsHigher = bRP > wRP || (bRP === wRP && bLvl > wLvl);
  const winnerEq = blackIsHigher ? bEq : wEq;
  return winnerEq.find((id) => typeof id === 'string' && id.startsWith('board-')) || null;
}

export async function fetchMatchData(matchId) {
  if (!matchId) return null;
  try {
    await ensureFirebaseAuth();
    const snap = await get(ref(db, `matches/${matchId}`));
    return snap.exists() ? snap.val() : null;
  } catch (_) {
    return null;
  }
}

export async function sendCloudInvite(fromUser, toEmail, fromMeta = null) {
  const toKey = emailToKey(toEmail);
  const fromKey = emailToKey(fromUser?.email);
  if (!toKey || !fromKey) return null;
  const matchId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  try {
    await ensureFirebaseAuth();
    const invRef = push(ref(db, `invites/${toKey}`));
    await set(invRef, {
      id: invRef.key,
      fromName: fromUser.name || 'Commander',
      fromEmail: (fromUser.email || '').trim().toLowerCase(),
      toEmail: toEmail.trim().toLowerCase(),
      fromMeta: fromMeta || null,
      matchId,
      status: 'pending',
      createdAt: Date.now()
    });
    return { inviteId: invRef.key, matchId };
  } catch (_) {
    return null;
  }
}

export function listenForInvites(myEmail, onInvite) {
  const key = emailToKey(myEmail);
  if (!key) return () => {};
  return attachAuthedListener(() => {
    const invRef = ref(db, `invites/${key}`);
    return onChildAdded(invRef, (snap) => {
      const val = snap.val();
      if (val && val.status === 'pending') {
        onInvite({ ...val, id: snap.key });
      }
    });
  });
}

export async function acceptCloudInvite(myEmail, invite, myMeta = null) {
  const key = emailToKey(myEmail);
  if (!key || !invite?.matchId) return;
  const whiteMeta = invite.fromMeta || { equippedItems: [], level: 1, rankPoints: 0 };
  const blackMeta = myMeta || { equippedItems: [], level: 1, rankPoints: 0 };
  const boardTheme = pickHigherRankBoard(whiteMeta, blackMeta);
  try {
    await ensureFirebaseAuth();
    await set(ref(db, `matches/${invite.matchId}`), {
      white: invite.fromEmail,
      black: myEmail.trim().toLowerCase(),
      whiteMeta,
      blackMeta,
      boardTheme,
      status: 'active',
      createdAt: Date.now()
    });
    await remove(ref(db, `invites/${key}/${invite.id}`));
  } catch (_) {}
}

export async function declineCloudInvite(myEmail, inviteId) {
  const key = emailToKey(myEmail);
  if (!key || !inviteId) return;
  try {
    await ensureFirebaseAuth();
    await remove(ref(db, `invites/${key}/${inviteId}`));
  } catch (_) {}
}

export function listenMatchReady(matchId, onReady) {
  if (!matchId) return () => {};
  return attachAuthedListener(() => {
    const mRef = ref(db, `matches/${matchId}/status`);
    return onValue(mRef, (snap) => {
      if (snap.val() === 'active') onReady();
    });
  });
}

export async function joinMatchmakingQueue(myUser, myMetaOrCb, maybeCb) {
  const myMeta = typeof myMetaOrCb === 'function' ? null : myMetaOrCb;
  const onMatched = typeof myMetaOrCb === 'function' ? myMetaOrCb : maybeCb;
  const myEmail = (myUser?.email || '').trim().toLowerCase();
  const myKey = emailToKey(myEmail);
  if (!myKey) return () => {};

  const qRef = ref(db, 'matchmaking');
  try {
    await ensureFirebaseAuth();
    const snap = await get(qRef);
    const waiting = snap.exists() ? snap.val() : {};
    const now = Date.now();
    // Try atomic runTransaction claim across all eligible waiting peers so two players NEVER double-match into empty rooms!
    const peerKeys = Object.keys(waiting).filter(
      (k) => k !== myKey && waiting[k] && waiting[k].email && (now - (waiting[k].ts || 0)) < 60000 && !waiting[k].matchId
    );
    for (const peerKey of peerKeys) {
      const peer = waiting[peerKey];
      const matchId = `m_${now}_${Math.random().toString(36).slice(2, 7)}`;
      const txRes = await runTransaction(ref(db, `matchmaking/${peerKey}`), (cur) => {
        if (!cur || !cur.email || cur.matchId || (Date.now() - (cur.ts || 0)) >= 60000) return;
        return { ...cur, matchId, side: 'w', opponent: myEmail };
      });
      if (txRes.committed && txRes.snapshot.val()?.matchId === matchId) {
        const whiteMeta = peer.meta || { equippedItems: [], level: 1, rankPoints: 0 };
        const blackMeta = myMeta || { equippedItems: [], level: 1, rankPoints: 0 };
        const boardTheme = pickHigherRankBoard(whiteMeta, blackMeta);
        await set(ref(db, `matches/${matchId}`), {
          white: peer.email,
          black: myEmail,
          whiteMeta,
          blackMeta,
          boardTheme,
          status: 'active',
          createdAt: now
        });
        onMatched({ matchId, side: 'b', opponent: peer.email });
        return () => {};
      }
    }

    // No free peer to claim — wait in queue atomically for an incoming player!
    const myRef = ref(db, `matchmaking/${myKey}`);
    await set(myRef, {
      email: myEmail,
      name: myUser.name || 'Commander',
      meta: myMeta || { equippedItems: [], level: 1, rankPoints: 0 },
      ts: now
    });
    onDisconnect(myRef).remove();
    let settled = false;
    const unsub = onValue(myRef, (s) => {
      if (settled) return;
      const val = s.val();
      if (val && val.matchId) {
        settled = true;
        try { unsub(); } catch (_) {}
        remove(myRef).catch(() => {});
        onMatched({ matchId: val.matchId, side: val.side || 'w', opponent: val.opponent || '' });
      }
    });
    return () => {
      settled = true;
      try { unsub(); } catch (_) {}
      remove(myRef).catch(() => {});
    };
  } catch (err) {
    console.warn('joinMatchmakingQueue error:', err);
    return () => {};
  }
}

export function pickHigherRankBoardMulti(metas = []) {
  let best = null;
  for (const m of metas) {
    if (!m) continue;
    const rp = Number(m.rankPoints) || 0;
    const lvl = Number(m.level) || 1;
    if (!best || rp > best.rp || (rp === best.rp && lvl > best.lvl)) {
      best = { rp, lvl, eq: Array.isArray(m.equippedItems) ? m.equippedItems : [] };
    }
  }
  return best ? (best.eq.find((id) => typeof id === 'string' && id.startsWith('board-')) || null) : null;
}

export async function pushOnlineMove(matchId, moveData) {
  if (!matchId) return;
  try {
    await ensureFirebaseAuth();
    await set(ref(db, `matches/${matchId}/moves/${moveData.idx}`), {
      fromR: moveData.fromR,
      fromC: moveData.fromC,
      toR: moveData.toR,
      toC: moveData.toC,
      promo: moveData.promo || null,
      by: moveData.by,
      byEmail: moveData.byEmail || '',
      ts: Date.now()
    });
  } catch (_) {}
}

export function listenOnlineMoves(matchId, onMove) {
  if (!matchId) return () => {};
  return attachAuthedListener(() => {
    const movesRef = ref(db, `matches/${matchId}/moves`);
    return onChildAdded(movesRef, (snap) => {
      const val = snap.val();
      if (val) onMove({ ...val, idx: Number(snap.key) });
    });
  });
}

// ==================== ATOMIC SHARED-BOARD TURN LOCK (2v2) ====================
export async function claimTurnLock(matchId, moveIdx, byEmail) {
  if (!matchId) return true;
  try {
    await ensureFirebaseAuth();
    const lockRef = ref(db, `matches/${matchId}/turnLock/${moveIdx}`);
    const res = await runTransaction(lockRef, (cur) => {
      if (cur !== null) return; // already claimed by teammate
      return { byEmail: String(byEmail || ''), ts: Date.now() };
    });
    return Boolean(res.committed && res.snapshot.val()?.byEmail === String(byEmail || ''));
  } catch (_) {
    return true; // fallback if offline
  }
}

// ==================== SHARED CHAT TTL (6 HOURS FOR GLOBAL & TEAM/SQUAD) ====================
export const CHAT_TTL_MS = 6 * 60 * 60 * 1000;
function isChatMessageExpired(ts, now = Date.now()) {
  const n = Number(ts);
  if (!Number.isFinite(n) || n <= 0) return false;
  return (now - n) >= CHAT_TTL_MS;
}
function shouldAutoExpireLobbyRoom(roomId) {
  const r = String(roomId || '');
  return r === 'global' || r.startsWith('squad_');
}
export async function pruneExpiredLobbyChat(roomId) {
  if (!shouldAutoExpireLobbyRoom(roomId)) return 0;
  try {
    await ensureFirebaseAuth();
    const snap = await get(ref(db, `lobbyChat/${roomId}`));
    if (!snap.exists()) return 0;
    const now = Date.now();
    const deletions = [];
    snap.forEach((child) => {
      const val = child.val();
      if (val && isChatMessageExpired(val.ts, now)) {
        deletions.push(remove(ref(db, `lobbyChat/${roomId}/${child.key}`)).catch(() => {}));
      }
    });
    if (deletions.length > 0) await Promise.all(deletions);
    return deletions.length;
  } catch (_) {
    return 0;
  }
}

// ==================== LIVE IN-MATCH CHAT (1v1 + 2v2 TEAM/ALL) ====================
export async function pushMatchChat(matchId, msg) {
  if (!matchId || !msg?.text) return;
  try {
    await ensureFirebaseAuth();
    const chatRef = push(ref(db, `matches/${matchId}/chat`));
    await set(chatRef, {
      text: String(msg.text).slice(0, 140),
      senderName: String(msg.senderName || 'Commander').slice(0, 32),
      senderEmail: String(msg.senderEmail || '').toLowerCase(),
      team: msg.team === 'b' ? 'b' : 'w',
      channel: msg.channel === 'team' ? 'team' : 'all',
      ts: Date.now()
    });
  } catch (_) {}
}

export function listenMatchChat(matchId, onMsg) {
  if (!matchId) return () => {};
  return attachAuthedListener(() =>
    onChildAdded(query(ref(db, `matches/${matchId}/chat`), limitToLast(50)), (snap) => {
      const val = snap.val();
      if (!val) return;
      if (isChatMessageExpired(val.ts)) {
        remove(snap.ref).catch(() => {});
        return;
      }
      onMsg({ ...val, id: snap.key });
    })
  );
}

// ==================== ADVENTURE 2v2 POWER CARDS SYNC ====================
export async function pushCardPlay(matchId, cardEvent) {
  if (!matchId || !cardEvent?.cardId) return;
  try {
    await ensureFirebaseAuth();
    const cRef = push(ref(db, `matches/${matchId}/cards`));
    await set(cRef, {
      ...cardEvent,
      ts: Date.now()
    });
  } catch (_) {}
}

export function listenCardPlays(matchId, onCard) {
  if (!matchId) return () => {};
  return attachAuthedListener(() =>
    onChildAdded(ref(db, `matches/${matchId}/cards`), (snap) => {
      const val = snap.val();
      if (val) onCard({ ...val, id: snap.key });
    })
  );
}

// ==================== FLEXIBLE SQUAD LOBBY (1v1 / 2v2 / 3v3, MAX 3 PER TEAM) ====================
function getSquadMembers(sq) {
  if (!sq) return [];
  if (Array.isArray(sq.members) && sq.members.length) return sq.members.filter(Boolean);
  return [sq.leader, sq.partner].filter(Boolean);
}

export async function sendSquadInvite(fromMeta, toEmail, teamSize = 2, existingSquadId = null) {
  const toKey = emailToKey(toEmail);
  const fromKey = emailToKey(fromMeta?.email);
  if (!toKey || !fromKey || toKey === fromKey) return null;
  const clampedSize = Math.max(2, Math.min(3, Number(teamSize) || 2));
  try {
    await ensureFirebaseAuth();
    let squadId = existingSquadId;
    if (squadId) {
      const snap = await get(ref(db, `squads/${squadId}`));
      if (!snap.exists()) {
        squadId = null;
      } else {
        const cur = snap.val();
        const mems = getSquadMembers(cur);
        if (mems.length >= clampedSize) return { full: true, squadId };
        await update(ref(db, `squads/${squadId}`), { teamSize: clampedSize });
      }
    }
    if (!squadId) {
      squadId = `sq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await set(ref(db, `squads/${squadId}`), {
        id: squadId,
        teamSize: clampedSize,
        leader: fromMeta,
        partner: null,
        members: [fromMeta],
        status: 'forming',
        activeMatchId: null,
        createdAt: Date.now()
      });
    }
    const invRef = push(ref(db, `squadInvites/${toKey}`));
    await set(invRef, {
      id: invRef.key,
      squadId,
      teamSize: clampedSize,
      fromName: fromMeta.name || 'Commander',
      fromEmail: (fromMeta.email || '').toLowerCase(),
      status: 'pending',
      createdAt: Date.now()
    });
    return { squadId, inviteId: invRef.key, teamSize: clampedSize };
  } catch (_) {
    return null;
  }
}

export function listenSquadInvites(myEmail, onInvite) {
  const key = emailToKey(myEmail);
  if (!key) return () => {};
  return attachAuthedListener(() =>
    onChildAdded(ref(db, `squadInvites/${key}`), (snap) => {
      const val = snap.val();
      if (val && val.status === 'pending') onInvite({ ...val, id: snap.key });
    })
  );
}

export async function acceptSquadInvite(partnerMeta, invite) {
  const key = emailToKey(partnerMeta?.email);
  if (!key || !invite?.squadId) return null;
  try {
    await ensureFirebaseAuth();
    const sqRef = ref(db, `squads/${invite.squadId}`);
    const snap = await get(sqRef);
    if (!snap.exists()) {
      await remove(ref(db, `squadInvites/${key}/${invite.id}`));
      return null;
    }
    const sq = snap.val();
    const maxTeam = Math.max(2, Math.min(3, Number(sq.teamSize || invite.teamSize) || 2));
    const mems = getSquadMembers(sq);
    const pEmail = (partnerMeta.email || '').toLowerCase();
    if (!mems.some((m) => (m.email || '').toLowerCase() === pEmail)) {
      if (mems.length >= maxTeam) {
        await remove(ref(db, `squadInvites/${key}/${invite.id}`));
        return null;
      }
      mems.push(partnerMeta);
    }
    await update(sqRef, {
      teamSize: maxTeam,
      members: mems,
      partner: mems[1] || null,
      status: mems.length >= maxTeam ? 'ready' : 'forming'
    });
    await remove(ref(db, `squadInvites/${key}/${invite.id}`));
    return invite.squadId;
  } catch (_) {
    return null;
  }
}

export async function declineSquadInvite(myEmail, inviteId) {
  const key = emailToKey(myEmail);
  if (!key || !inviteId) return;
  try {
    await ensureFirebaseAuth();
    await remove(ref(db, `squadInvites/${key}/${inviteId}`));
  } catch (_) {}
}

export function listenSquad(squadId, onSquad) {
  if (!squadId) return () => {};
  return attachAuthedListener(() =>
    onValue(ref(db, `squads/${squadId}`), (snap) => {
      onSquad(snap.exists() ? snap.val() : null);
    })
  );
}

export async function leaveSquad(squadId, myEmail) {
  if (!squadId) return;
  try {
    await ensureFirebaseAuth();
    const snap = await get(ref(db, `squads/${squadId}`));
    if (!snap.exists()) return;
    const sq = snap.val();
    const em = (myEmail || '').toLowerCase();
    const mems = getSquadMembers(sq).filter((m) => (m.email || '').toLowerCase() !== em);
    if (mems.length === 0) {
      await remove(ref(db, `squads/${squadId}`));
      return;
    }
    const newLeader = ((sq.leader?.email || '').toLowerCase() === em) ? mems[0] : sq.leader;
    await update(ref(db, `squads/${squadId}`), {
      leader: newLeader,
      members: mems,
      partner: mems[1] || null,
      status: 'forming'
    });
  } catch (_) {}
}

export async function transferSquadLeader(squadId, fromEmail, targetEmail) {
  if (!squadId || !fromEmail || !targetEmail) return { ok: false, error: 'Missing details' };
  try {
    await ensureFirebaseAuth();
    const sqRef = ref(db, `squads/${squadId}`);
    const snap = await get(sqRef);
    if (!snap.exists()) return { ok: false, error: 'Squad not found' };
    const sq = snap.val();
    const curLeadEmail = (sq.leader?.email || '').toLowerCase();
    if (curLeadEmail !== String(fromEmail).trim().toLowerCase()) {
      return { ok: false, error: 'Only Team Lead can shift leadership!' };
    }
    const tEmail = String(targetEmail).trim().toLowerCase();
    const mems = getSquadMembers(sq);
    const targetIdx = mems.findIndex((m) => (m.email || '').toLowerCase() === tEmail);
    if (targetIdx === -1) return { ok: false, error: 'Teammate not in squad' };
    const [newLeader] = mems.splice(targetIdx, 1);
    mems.unshift(newLeader);
    await update(sqRef, {
      leader: newLeader,
      members: mems,
      partner: mems[1] || null
    });
    return { ok: true, leader: newLeader };
  } catch (_) {
    return { ok: false, error: 'Network error' };
  }
}

// ==================== 1v1 / 2v2 / 3v3 ADVENTURE TEAM INVITES & MATCHMAKING ====================
export async function sendTeamInvite(mySquad, toLeaderEmail, teamSize = 2) {
  const toKey = emailToKey(toLeaderEmail);
  if (!toKey || !mySquad?.id || !mySquad?.leader) return null;
  const clampedSize = Math.max(1, Math.min(3, Number(teamSize || mySquad.teamSize) || 1));
  const members = getSquadMembers(mySquad);
  const matchId = `sqmatch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  try {
    await ensureFirebaseAuth();
    const invRef = push(ref(db, `teamInvites/${toKey}`));
    await set(invRef, {
      id: invRef.key,
      matchId,
      teamSize: clampedSize,
      fromSquadId: mySquad.id,
      fromSquadName: members.map((m) => m.name || 'Player').join(' & '),
      fromWhiteSquad: { ...mySquad, teamSize: clampedSize, members },
      status: 'pending',
      createdAt: Date.now()
    });
    return { inviteId: invRef.key, matchId, teamSize: clampedSize };
  } catch (_) {
    return null;
  }
}

export function listenTeamInvites(myEmail, onInvite) {
  const key = emailToKey(myEmail);
  if (!key) return () => {};
  return attachAuthedListener(() =>
    onChildAdded(ref(db, `teamInvites/${key}`), (snap) => {
      const val = snap.val();
      if (val && val.status === 'pending') onInvite({ ...val, id: snap.key });
    })
  );
}

export async function acceptTeamInvite(myEmail, mySquad, invite) {
  const key = emailToKey(myEmail);
  if (!key || !invite?.matchId || !invite?.fromWhiteSquad || !mySquad?.leader) return;
  const wSq = invite.fromWhiteSquad;
  const bSq = mySquad;
  const teamSize = Math.max(1, Math.min(3, Number(invite.teamSize || wSq.teamSize) || 1));
  const metas = [...getSquadMembers(wSq), ...getSquadMembers(bSq)];
  const boardTheme = pickHigherRankBoardMulti(metas);
  try {
    await ensureFirebaseAuth();
    await set(ref(db, `matches/${invite.matchId}`), {
      mode: 'squad',
      teamSize,
      white: wSq.leader.email,
      black: bSq.leader.email,
      whiteSquad: wSq,
      blackSquad: bSq,
      whiteMeta: wSq.leader,
      blackMeta: bSq.leader,
      boardTheme,
      status: 'active',
      createdAt: Date.now()
    });
    if (wSq.id && !String(wSq.id).startsWith('sq_solo_')) {
      await update(ref(db, `squads/${wSq.id}`), { activeMatchId: invite.matchId, activeSide: 'w', activeTeamSize: teamSize });
    }
    if (bSq.id && !String(bSq.id).startsWith('sq_solo_')) {
      await update(ref(db, `squads/${bSq.id}`), { activeMatchId: invite.matchId, activeSide: 'b', activeTeamSize: teamSize });
    }
    await remove(ref(db, `teamInvites/${key}/${invite.id}`));
  } catch (_) {}
}

export async function declineTeamInvite(myEmail, inviteId) {
  const key = emailToKey(myEmail);
  if (!key || !inviteId) return;
  try {
    await ensureFirebaseAuth();
    await remove(ref(db, `teamInvites/${key}/${inviteId}`));
  } catch (_) {}
}

export async function joinSquadMatchmakingQueue(mySquad, teamSizeOrCb, maybeCb) {
  const teamSize = Math.max(1, Math.min(3, typeof teamSizeOrCb === 'number' ? teamSizeOrCb : Number(mySquad?.teamSize || 2)));
  const onMatched = typeof teamSizeOrCb === 'function' ? teamSizeOrCb : maybeCb;
  const mySqId = mySquad?.id;
  if (!mySqId || !mySquad?.leader) return () => {};
  const qRef = ref(db, `squadMatchmaking/${teamSize}`);
  try {
    await ensureFirebaseAuth();
    const snap = await get(qRef);
    const waiting = snap.exists() ? snap.val() : {};
    const now = Date.now();
    const peerKey = Object.keys(waiting).find(
      (k) => k !== mySqId && waiting[k] && waiting[k].squad && (now - (waiting[k].ts || 0)) < 60000 && !waiting[k].matchId
    );
    if (peerKey) {
      const peerSq = waiting[peerKey].squad;
      const matchId = `sqmatch_${now}_${Math.random().toString(36).slice(2, 6)}`;
      const metas = [...getSquadMembers(peerSq), ...getSquadMembers(mySquad)];
      const boardTheme = pickHigherRankBoardMulti(metas);
      await set(ref(db, `matches/${matchId}`), {
        mode: 'squad',
        teamSize,
        white: peerSq.leader.email,
        black: mySquad.leader.email,
        whiteSquad: peerSq,
        blackSquad: mySquad,
        whiteMeta: peerSq.leader,
        blackMeta: mySquad.leader,
        boardTheme,
        status: 'active',
        createdAt: now
      });
      await update(ref(db, `squadMatchmaking/${teamSize}/${peerKey}`), { matchId, side: 'w', teamSize });
      if (peerSq.id && !String(peerSq.id).startsWith('sq_solo_')) {
        await update(ref(db, `squads/${peerSq.id}`), { activeMatchId: matchId, activeSide: 'w', activeTeamSize: teamSize });
      }
      if (!String(mySqId).startsWith('sq_solo_')) {
        await update(ref(db, `squads/${mySqId}`), { activeMatchId: matchId, activeSide: 'b', activeTeamSize: teamSize });
      }
      onMatched({ matchId, side: 'b', teamSize });
      return () => {};
    }

    const myRef = ref(db, `squadMatchmaking/${teamSize}/${mySqId}`);
    await set(myRef, { squad: { ...mySquad, teamSize, members: getSquadMembers(mySquad) }, ts: now });
    onDisconnect(myRef).remove();
    const unsub = onValue(myRef, (s) => {
      const val = s.val();
      if (val && val.matchId) {
        remove(myRef).catch(() => {});
        onMatched({ matchId: val.matchId, side: val.side || 'w', teamSize });
      }
    });
    return () => {
      unsub();
      remove(myRef).catch(() => {});
    };
  } catch (_) {
    return () => {};
  }
}

// ==================== PLAYER-TO-PLAYER COINS & CARDS GIFTING ====================
export async function sendCloudGift(fromUser, toEmail, gift) {
  const toKey = emailToKey(toEmail);
  const fromEmail = String(fromUser?.email || '').trim().toLowerCase();
  if (!toKey || !fromEmail || !gift || (gift.type !== 'coins' && gift.type !== 'card')) return null;
  if (toKey === emailToKey(fromEmail)) return null;
  try {
    await ensureFirebaseAuth();
    const gRef = push(ref(db, `gifts/${toKey}`));
    await set(gRef, {
      id: gRef.key,
      fromName: String(fromUser.name || 'Commander').slice(0, 32),
      fromEmail,
      type: gift.type,
      amount: gift.type === 'coins' ? Math.max(1, Math.floor(Number(gift.amount) || 0)) : 0,
      cardId: gift.type === 'card' ? String(gift.cardId || '') : null,
      count: gift.type === 'card' ? Math.max(1, Math.floor(Number(gift.count) || 1)) : 0,
      status: 'pending',
      ts: Date.now()
    });
    return { giftId: gRef.key };
  } catch (_) {
    return null;
  }
}

export function listenCloudGifts(myEmail, onGift) {
  const key = emailToKey(myEmail);
  if (!key) return () => {};
  return attachAuthedListener(() =>
    onChildAdded(ref(db, `gifts/${key}`), (snap) => {
      const val = snap.val();
      if (val && val.status === 'pending') onGift({ ...val, id: snap.key });
    })
  );
}

export async function claimCloudGift(myEmail, giftId) {
  const key = emailToKey(myEmail);
  if (!key || !giftId) return null;
  try {
    await ensureFirebaseAuth();
    const gRef = ref(db, `gifts/${key}/${giftId}`);
    let claimed = null;
    const res = await runTransaction(gRef, (cur) => {
      if (!cur || cur.status !== 'pending') return;
      claimed = cur;
      return null; // remove atomically so it can never be double-claimed
    });
    return res.committed ? claimed : null;
  } catch (_) {
    return null;
  }
}

// ==================== LIVE LOBBY CHAT (GLOBAL / SQUAD / FRIEND DM) ====================
export function getDmRoomId(emailA, emailB) {
  const a = emailToKey(emailA);
  const b = emailToKey(emailB);
  return [a, b].sort().join('__');
}

export async function pushLobbyChat(roomId, msg) {
  if (!roomId || !msg?.text) return;
  try {
    await ensureFirebaseAuth();
    const cRef = push(ref(db, `lobbyChat/${roomId}`));
    await set(cRef, {
      text: String(msg.text).slice(0, 140),
      senderName: String(msg.senderName || 'Commander').slice(0, 32),
      senderEmail: String(msg.senderEmail || '').trim().toLowerCase(),
      ts: Date.now()
    });
    if (shouldAutoExpireLobbyRoom(roomId)) {
      pruneExpiredLobbyChat(roomId).catch(() => {});
    }
  } catch (_) {}
}

export function listenLobbyChat(roomId, onMsg) {
  if (!roomId) return () => {};
  const autoExpire = shouldAutoExpireLobbyRoom(roomId);
  if (autoExpire) {
    pruneExpiredLobbyChat(roomId).catch(() => {});
  }
  return attachAuthedListener(() =>
    onChildAdded(query(ref(db, `lobbyChat/${roomId}`), limitToLast(40)), (snap) => {
      const val = snap.val();
      if (!val) return;
      if (autoExpire && isChatMessageExpired(val.ts)) {
        remove(snap.ref).catch(() => {});
        return;
      }
      onMsg({ ...val, id: snap.key });
    })
  );
}

// ==================== UNIQUE 8-CHARACTER USERNAME SYSTEM ====================
export function validateUsername(raw) {
  const clean = String(raw || '').trim().replace(/^@+/, '');
  if (clean.length !== 8) {
    return { ok: false, clean, lower: clean.toLowerCase(), error: 'Username must be EXACTLY 8 characters.' };
  }
  if (!/^[A-Za-z0-9]{8}$/.test(clean)) {
    return { ok: false, clean, lower: clean.toLowerCase(), error: 'Use only letters (A-Z) and numbers (0-9).' };
  }
  if (!/[A-Za-z]/.test(clean) || !/[0-9]/.test(clean)) {
    return { ok: false, clean, lower: clean.toLowerCase(), error: 'Must include at least 1 letter AND 1 number.' };
  }
  return { ok: true, clean, lower: clean.toLowerCase(), error: '' };
}

export async function isUsernameAvailable(raw) {
  const v = validateUsername(raw);
  if (!v.ok) return { ok: false, available: false, error: v.error };
  try {
    await ensureFirebaseAuth();
    const snap = await get(ref(db, `usernames/${v.lower}`));
    return { ok: true, available: !snap.exists(), username: v.clean, error: snap.exists() ? 'Username already taken!' : '' };
  } catch (_) {
    return { ok: false, available: false, error: 'Could not check availability right now.' };
  }
}

export async function claimUniqueUsername(user, raw) {
  const v = validateUsername(raw);
  if (!v.ok) return { ok: false, error: v.error };
  const email = String(user?.email || '').trim().toLowerCase();
  const key = emailToKey(email);
  if (!key) return { ok: false, error: 'Sign in first to claim a username.' };
  try {
    await ensureFirebaseAuth();
    const uRef = ref(db, `usernames/${v.lower}`);
    const tx = await runTransaction(uRef, (cur) => {
      if (cur !== null && cur.email !== email) return; // already taken by another user
      return {
        username: v.clean,
        email,
        emailKey: key,
        name: user.name || 'Commander',
        ts: Date.now()
      };
    });
    if (!tx.committed) {
      return { ok: false, error: 'Username already taken! Choose another.' };
    }
    await update(ref(db, `players/${key}`), {
      username: v.clean,
      usernameLower: v.lower
    });
    return { ok: true, username: v.clean };
  } catch (_) {
    return { ok: false, error: 'Network error while claiming username.' };
  }
}

export async function fetchPlayerByUsername(raw) {
  const clean = String(raw || '').trim().replace(/^@+/, '').toLowerCase();
  if (!clean) return null;
  try {
    await ensureFirebaseAuth();
    const uSnap = await get(ref(db, `usernames/${clean}`));
    if (!uSnap.exists()) return null;
    const uData = uSnap.val();
    const pKey = uData.emailKey || emailToKey(uData.email);
    if (!pKey) return null;
    const pSnap = await get(ref(db, `players/${pKey}`));
    if (pSnap.exists()) {
      return { ...pSnap.val(), username: pSnap.val().username || uData.username || clean };
    }
    return { name: uData.name || uData.username, email: uData.email, username: uData.username, level: 1, coins: 0, rank: '🔰 Recruit I' };
  } catch (_) {
    return null;
  }
}

export async function resolvePlayerByIdentifier(identifier) {
  const raw = String(identifier || '').trim();
  if (!raw) return null;
  // Direct email fallback (contains @ inside the string, not just leading @)
  if (/.+@.+\..+/.test(raw)) {
    return await fetchPlayerByEmail(raw.toLowerCase());
  }
  return await fetchPlayerByUsername(raw);
}
