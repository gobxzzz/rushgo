import type { Sport } from './geo';

// Keep the native module behind a runtime require so trackDb can be type-checked
// even before the expo-sqlite package is linked by the app toolchain.
declare const require: (moduleName: string) => unknown;

interface SQLiteDatabase {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, params?: unknown[]): Promise<unknown>;
  getFirstAsync<T>(source: string, params?: unknown[]): Promise<T | null>;
  getAllAsync<T>(source: string, params?: unknown[]): Promise<T[]>;
  withTransactionAsync(action: () => Promise<void>): Promise<void>;
}

interface SQLiteModule {
  openDatabaseAsync(name: string): Promise<SQLiteDatabase>;
}

let SQLite: SQLiteModule | null = null;

function loadSQLite(): SQLiteModule {
  if (!SQLite) {
    SQLite = require('expo-sqlite') as SQLiteModule;
  }
  return SQLite;
}

export type SessionState = 'recording' | 'finished';

export interface SessionRow {
  id: string;
  user_id: string;
  sport: Sport;
  route_id: string | null;
  started_at: number;
  state: SessionState;
  duration_s: number | null;
  distance_m: number | null;
  attempts: number;
  last_error: string | null;
}

export interface StoredPoint {
  lat: number;
  lng: number;
  ele: number | null;
  acc: number | null;
  t: number;
  seg_m: number;
}

let dbPromise: Promise<SQLiteDatabase> | null = null;

function getDb(): Promise<SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const sqlite = loadSQLite();
      const db = await sqlite.openDatabaseAsync('rushgo-tracking.db');
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS sessions (
          id TEXT PRIMARY KEY NOT NULL,
          user_id TEXT NOT NULL,
          sport TEXT NOT NULL,
          route_id TEXT,
          started_at INTEGER NOT NULL,
          state TEXT NOT NULL,
          duration_s INTEGER,
          distance_m INTEGER,
          attempts INTEGER NOT NULL DEFAULT 0,
          last_error TEXT
        );
        CREATE TABLE IF NOT EXISTS points (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          session_id TEXT NOT NULL,
          lat REAL NOT NULL,
          lng REAL NOT NULL,
          ele REAL,
          acc REAL,
          t INTEGER NOT NULL,
          seg_m REAL NOT NULL DEFAULT 0
        );
        CREATE INDEX IF NOT EXISTS points_session_idx ON points(session_id, id);
      `);
      return db;
    })().catch((e) => {
      dbPromise = null;
      throw e;
    });
  }
  return dbPromise;
}

export async function startSession(input: { id: string; userId: string; sport: Sport; routeId: string | null; startedAt: number; }): Promise<void> {
  const db = await getDb();
  await db.runAsync(`INSERT INTO sessions (id, user_id, sport, route_id, started_at, state) VALUES (?, ?, ?, ?, ?, 'recording')`, [input.id, input.userId, input.sport, input.routeId, input.startedAt]);
}

export async function getSession(id: string): Promise<SessionRow | null> {
  const db = await getDb();
  return db.getFirstAsync<SessionRow>(`SELECT * FROM sessions WHERE id = ?`, [id]);
}

export async function getRecordingSession(userId?: string): Promise<SessionRow | null> {
  const db = await getDb();
  return userId
    ? db.getFirstAsync<SessionRow>(`SELECT * FROM sessions WHERE state = 'recording' AND user_id = ? ORDER BY started_at DESC LIMIT 1`, [userId])
    : db.getFirstAsync<SessionRow>(`SELECT * FROM sessions WHERE state = 'recording' ORDER BY started_at DESC LIMIT 1`);
}

export async function appendPoints(sessionId: string, points: StoredPoint[]): Promise<void> {
  if (points.length === 0) return;
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    for (const p of points) {
      await db.runAsync(`INSERT INTO points (session_id, lat, lng, ele, acc, t, seg_m) VALUES (?, ?, ?, ?, ?, ?, ?)`, [sessionId, p.lat, p.lng, p.ele, p.acc, p.t, p.seg_m]);
    }
  });
}

export async function getLastPoint(sessionId: string): Promise<StoredPoint | null> {
  const db = await getDb();
  return db.getFirstAsync<StoredPoint>(`SELECT lat, lng, ele, acc, t, seg_m FROM points WHERE session_id = ? ORDER BY id DESC LIMIT 1`, [sessionId]);
}

export async function countPoints(sessionId: string): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM points WHERE session_id = ?`, [sessionId]);
  return row?.n ?? 0;
}

export async function getTotalDistanceM(sessionId: string): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ d: number }>(`SELECT COALESCE(SUM(seg_m), 0) AS d FROM points WHERE session_id = ?`, [sessionId]);
  return row?.d ?? 0;
}

export async function loadPoints(sessionId: string): Promise<StoredPoint[]> {
  const db = await getDb();
  return db.getAllAsync<StoredPoint>(`SELECT lat, lng, ele, acc, t, seg_m FROM points WHERE session_id = ? ORDER BY id`, [sessionId]);
}

export async function finishSession(id: string, durationS: number, distanceM: number): Promise<void> {
  const db = await getDb();
  await db.runAsync(`UPDATE sessions SET state = 'finished', duration_s = ?, distance_m = ? WHERE id = ?`, [Math.max(1, Math.round(durationS)), Math.max(0, Math.round(distanceM)), id]);
}

export async function recordAttempt(id: string, error: string | null): Promise<void> {
  const db = await getDb();
  await db.runAsync(`UPDATE sessions SET attempts = attempts + 1, last_error = ? WHERE id = ?`, [error, id]);
}

export async function listFinishedSessions(userId: string): Promise<SessionRow[]> {
  const db = await getDb();
  return db.getAllAsync<SessionRow>(`SELECT * FROM sessions WHERE state = 'finished' AND user_id = ? ORDER BY started_at`, [userId]);
}

export async function deleteSession(id: string): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync(`DELETE FROM points WHERE session_id = ?`, [id]);
    await db.runAsync(`DELETE FROM sessions WHERE id = ?`, [id]);
  });
}