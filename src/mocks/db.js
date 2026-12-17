import { createSeedDb } from './data/seed';
import { env } from '@/config/env';

const KEY = env.storageKey;

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function readStorage() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeStorage(db) {
  const { sessions, ...rest } = db;
  localStorage.setItem(KEY, JSON.stringify(rest));
  // sessions stay in-memory + mirrored lightly
  localStorage.setItem(`${KEY}:sessions`, JSON.stringify(sessions || {}));
}

function hydrate() {
  const stored = readStorage();
  const sessionsRaw = localStorage.getItem(`${KEY}:sessions`);
  let sessions = {};
  try {
    sessions = sessionsRaw ? JSON.parse(sessionsRaw) : {};
  } catch {
    sessions = {};
  }

  if (stored?.products?.length) {
    return { ...stored, sessions };
  }
  const fresh = createSeedDb();
  fresh.sessions = sessions;
  writeStorage(fresh);
  return fresh;
}

/** LocalStorage-backed mock database. */
export const db = hydrate();

export function persist() {
  writeStorage(db);
}

export function resetDb() {
  const fresh = createSeedDb();
  Object.keys(db).forEach((key) => {
    delete db[key];
  });
  Object.assign(db, fresh);
  persist();
}

export function getUserFromAuth(authHeader) {
  const token = String(authHeader || '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  let userId = db.sessions?.[token];
  if (!userId && token.startsWith('demo.')) {
    userId = token.split('.')[1];
    db.sessions = db.sessions || {};
    db.sessions[token] = userId;
    persist();
  }
  if (!userId) return null;
  return db.users.find((u) => u.id === userId && u.active) || null;
}

export function publicUser(user) {
  if (!user) return null;
  const { password: _pw, ...rest } = user;
  return rest;
}

export function delay(ms = 120 + Math.random() * 180) {
  return new Promise((r) => setTimeout(r, ms));
}

export function snapshot() {
  return clone(db);
}
