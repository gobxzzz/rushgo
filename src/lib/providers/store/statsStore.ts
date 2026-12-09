import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { supabase } from '../../supabase'; // ← REVISA QUE ESTA RUTA SEA CORRECTA

export interface LevelInfo {
  level: number;
  name: string;
  xp_required: number;
}

export interface ServerProgress {
  awarded: boolean;
  reason?: string;
  xp_awarded?: number;
  total_xp?: number;
  level?: LevelInfo | null;
  leveled_up?: boolean;
  streak?: { current_days: number; best_days: number; freezes_available: number; extended: boolean };
  missions_completed?: { code: string; title: string; xp: number }[];
}

interface StreakRow {
  current_days: number;
  best_days: number;
  last_activity_date: string | null;
  freezes_available: number;
}

interface StatsState {
  userId: string | null;
  timezone: string;
  xp: number;
  level: LevelInfo | null;
  nextLevel: LevelInfo | null;
  streak: number;
  bestStreak: number;
  streakAtRisk: boolean;
  totalKm: number;
  totalActivities: number;
  totalDistanceM: number;
  levels: LevelInfo[];
  streakRow: StreakRow | null;
  loading: boolean;
  error: string | null;
  loadStats: () => Promise<void>;
  fetchStats: (userId?: string) => Promise<void>;
  optimisticAddActivity: (distanceM: number) => () => void;
  applyProgress: (progress: ServerProgress) => void;
  reset: () => void;
}

const EMPTY = {
  userId: null as string | null, timezone: 'UTC', xp: 0, level: null as LevelInfo | null, nextLevel: null as LevelInfo | null, streak: 0, bestStreak: 0, streakAtRisk: false, totalKm: 0, totalActivities: 0, totalDistanceM: 0, levels: [] as LevelInfo[], streakRow: null as StreakRow | null, loading: false, error: null as string | null,
};

let fetchTicket = 0;

function safeTimezone(tz?: string | null): string {
  if (!tz) return 'UTC';
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return tz; } catch { return 'UTC'; }
}

function todayKey(tz: string): string {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

function pickLevels(levels: LevelInfo[], xp: number) {
  let current: LevelInfo | null = null;
  let next: LevelInfo | null = null;
  for (const l of levels) {
    if (l.xp_required <= xp) current = l;
    else { next = l; break; }
  }
  return { current, next };
}

function effectiveStreak(row: StreakRow | null, tz: string) {
  if (!row || !row.last_activity_date) return { streak: 0, best: row?.best_days ?? 0, atRisk: false };
  const diff = daysBetween(row.last_activity_date, todayKey(tz));
  if (diff <= 0) return { streak: row.current_days, best: row.best_days, atRisk: false };
  if (diff === 1 || (diff === 2 && row.freezes_available > 0)) return { streak: row.current_days, best: row.best_days, atRisk: true };
  return { streak: 0, best: row.best_days, atRisk: false };
}

function derive(input: { xp: number; levels: LevelInfo[]; streakRow: StreakRow | null; timezone: string; totalDistanceM: number; }) {
  const { current, next } = pickLevels(input.levels, input.xp);
  const s = effectiveStreak(input.streakRow, input.timezone);
  return { level: current, nextLevel: next, streak: s.streak, bestStreak: s.best, streakAtRisk: s.atRisk, totalKm: input.totalDistanceM / 1000 };
}

async function syncDeviceTimezone(userId: string, current: string): Promise<string> {
  const device = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (!device || device === 'UTC' || current !== 'UTC' || safeTimezone(device) !== device) return current;
  const { error } = await supabase.from('profiles').update({ timezone: device }).eq('id', userId);
  return error ? current : device;
}

let legacyCleaned = false;
async function cleanLegacyLocalStats() {
  if (legacyCleaned) return;
  legacyCleaned = true;
  try { await AsyncStorage.multiRemove(['@rushgo_streak', '@rushgo_last_date']); } catch {}
}

export const useStatsStore = create<StatsState>((set, get) => ({
  ...EMPTY,

  async loadStats() {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) { get().reset(); return; }
    await get().fetchStats(user.id);
  },

  async fetchStats(userId) {
    const uid = userId ?? get().userId;
    if (!uid) return;
    const ticket = ++fetchTicket;
    if (get().userId !== uid) set({ ...EMPTY, userId: uid });
    set({ loading: true, error: null });

    try {
      const [profileRes, xpRes, streakRes, levelsRes, totalsRes] = await Promise.all([
        supabase.from('profiles').select('timezone').eq('id', uid).maybeSingle(),
        supabase.from('user_xp_totals').select('total_xp').eq('user_id', uid).maybeSingle(),
        supabase.from('streaks').select('current_days,best_days,last_activity_date,freezes_available').eq('user_id', uid).maybeSingle(),
        supabase.from('levels').select('level,name,xp_required').order('xp_required'),
        supabase.from('user_activity_totals').select('total_activities,total_distance_m').eq('user_id', uid).maybeSingle(),
      ]);

      if (ticket !== fetchTicket) return;
      const failure = profileRes.error ?? xpRes.error ?? streakRes.error ?? levelsRes.error ?? totalsRes.error;
      if (failure) throw new Error(failure.message);

      let tz = safeTimezone(profileRes.data?.timezone);
      tz = await syncDeviceTimezone(uid, tz);
      if (ticket !== fetchTicket) return;

      const xp = Number(xpRes.data?.total_xp ?? 0);
      const levels = (levelsRes.data ?? []) as LevelInfo[];
      const streakRow = (streakRes.data ?? null) as StreakRow | null;
      const totalDistanceM = Number(totalsRes.data?.total_distance_m ?? 0);

      set({ timezone: tz, xp, levels, streakRow, totalDistanceM, totalActivities: Number(totalsRes.data?.total_activities ?? 0), ...derive({ xp, levels, streakRow, timezone: tz, totalDistanceM }), loading: false, error: null });
      void cleanLegacyLocalStats();
    } catch (e) {
      if (ticket !== fetchTicket) return;
      console.warn('No se pudieron cargar las estadísticas:', e);
      set({ loading: false, error: 'No pudimos actualizar tus estadísticas. Mostramos los últimos datos que tenemos.' });
    }
  },

  optimisticAddActivity(distanceM) {
    const add = Math.max(0, Math.round(distanceM));
    set((s) => ({ totalDistanceM: s.totalDistanceM + add, totalKm: (s.totalDistanceM + add) / 1000, totalActivities: s.totalActivities + 1 }));
    let undone = false;
    return () => {
      if (undone) return;
      undone = true;
      set((s) => { const meters = Math.max(0, s.totalDistanceM - add); return { totalDistanceM: meters, totalKm: meters / 1000, totalActivities: Math.max(0, s.totalActivities - 1) }; });
    };
  },

  applyProgress(progress) {
    if (!progress.awarded) return;
    set((s) => {
      const xp = progress.total_xp ?? s.xp;
      const streakRow: StreakRow | null = progress.streak ? { current_days: progress.streak.current_days, best_days: progress.streak.best_days, last_activity_date: todayKey(s.timezone), freezes_available: progress.streak.freezes_available } : s.streakRow;
      const d = derive({ xp, levels: s.levels, streakRow, timezone: s.timezone, totalDistanceM: s.totalDistanceM });
      return { xp, streakRow, ...d, level: d.level ?? progress.level ?? null };
    });
  },

  reset() { fetchTicket++; set({ ...EMPTY }); },
}));