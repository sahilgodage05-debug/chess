import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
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
  onDisconnect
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
const auth = getAuth(app);
const db = getDatabase(app);
const googleProvider = new GoogleAuthProvider();

export function emailToKey(email) {
  return String(email || '').trim().toLowerCase().replace(/[.#$[\]/]/g, '_');
}

export async function signInWithGoogleFirebase() {
  const result = await signInWithPopup(auth, googleProvider);
  const u = result.user;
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
    const pRef = ref(db, `players/${key}`);
    await update(pRef, {
      name: profile.name || 'Commander',
      email: (profile.email || '').trim().toLowerCase(),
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

export async function fetchPlayerByEmail(email) {
  const key = emailToKey(email);
  if (!key) return null;
  try {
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
  const invRef = ref(db, `invites/${key}`);
  return onChildAdded(invRef, (snap) => {
    const val = snap.val();
    if (val && val.status === 'pending') {
      onInvite({ ...val, id: snap.key });
    }
  });
}

export async function acceptCloudInvite(myEmail, invite, myMeta = null) {
  const key = emailToKey(myEmail);
  if (!key || !invite?.matchId) return;
  const whiteMeta = invite.fromMeta || { equippedItems: [], level: 1, rankPoints: 0 };
  const blackMeta = myMeta || { equippedItems: [], level: 1, rankPoints: 0 };
  const boardTheme = pickHigherRankBoard(whiteMeta, blackMeta);
  try {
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
    await remove(ref(db, `invites/${key}/${inviteId}`));
  } catch (_) {}
}

export function listenMatchReady(matchId, onReady) {
  if (!matchId) return () => {};
  const mRef = ref(db, `matches/${matchId}/status`);
  return onValue(mRef, (snap) => {
    if (snap.val() === 'active') onReady();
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
    const snap = await get(qRef);
    const waiting = snap.exists() ? snap.val() : {};
    const now = Date.now();
    const peerKey = Object.keys(waiting).find(
      (k) => k !== myKey && waiting[k] && waiting[k].email && (now - (waiting[k].ts || 0)) < 60000 && !waiting[k].matchId
    );
    if (peerKey) {
      const peer = waiting[peerKey];
      const matchId = `m_${now}_${Math.random().toString(36).slice(2, 7)}`;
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
      await update(ref(db, `matchmaking/${peerKey}`), { matchId, side: 'w', opponent: myEmail });
      onMatched({ matchId, side: 'b', opponent: peer.email });
      return () => {};
    }

    // Wait in queue for another player to pair with us
    const myRef = ref(db, `matchmaking/${myKey}`);
    await set(myRef, {
      email: myEmail,
      name: myUser.name || 'Commander',
      meta: myMeta || { equippedItems: [], level: 1, rankPoints: 0 },
      ts: now
    });
    onDisconnect(myRef).remove();
    const unsub = onValue(myRef, (s) => {
      const val = s.val();
      if (val && val.matchId) {
        remove(myRef).catch(() => {});
        onMatched({ matchId: val.matchId, side: val.side || 'w', opponent: val.opponent || '' });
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

export async function pushOnlineMove(matchId, moveData) {
  if (!matchId) return;
  try {
    await set(ref(db, `matches/${matchId}/moves/${moveData.idx}`), {
      fromR: moveData.fromR,
      fromC: moveData.fromC,
      toR: moveData.toR,
      toC: moveData.toC,
      promo: moveData.promo || null,
      by: moveData.by,
      ts: Date.now()
    });
  } catch (_) {}
}

export function listenOnlineMoves(matchId, onMove) {
  if (!matchId) return () => {};
  const movesRef = ref(db, `matches/${matchId}/moves`);
  return onChildAdded(movesRef, (snap) => {
    const val = snap.val();
    if (val) onMove({ ...val, idx: Number(snap.key) });
  });
}
