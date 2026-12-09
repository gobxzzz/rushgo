import type { ServerProgress } from '../../lib/providers/store/statsStore';
import { supabase } from '../../lib/supabase'; // ← REVISA QUE ESTA RUTA SEA CORRECTA
import { simplifyToMax } from '../tracking/simplify';
import {
  deleteSession,
  getSession,
  listFinishedSessions,
  loadPoints,
  recordAttempt,
} from '../tracking/trackDb';

export interface FlagMessage {
  rule: string;
  severity: number;
  message: string;
}

export type SendResult =
  | {
      ok: true;
      activityId: string;
      flags: FlagMessage[];
      progress: ServerProgress | null;
      pendingReview: boolean;
      deduplicated: boolean;
    }
  | { ok: false; message: string; retryable: boolean };

const ENDPOINT = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/activity-create`;
const ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
const TIMEOUT_MS = 45_000;
const MAX_POINTS = 10_000;
const MAX_BACKGROUND_ATTEMPTS = 8;

const inFlight = new Map<string, Promise<SendResult>>();

export function sendSession(sessionId: string): Promise<SendResult> {
  const running = inFlight.get(sessionId);
  if (running) return running;
  const promise = doSend(sessionId).finally(() => inFlight.delete(sessionId));
  inFlight.set(sessionId, promise);
  return promise;
}

async function doSend(sessionId: string): Promise<SendResult> {
  const session = await getSession(sessionId);
  if (!session || session.state !== 'finished') {
    return { ok: false, retryable: false, message: 'No encontramos esta actividad en el móvil.' };
  }

  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) {
    return {
      ok: false,
      retryable: true,
      message: 'Tu sesión caducó. Inicia sesión de nuevo y tu actividad se guardará sola.',
    };
  }
  if (data.session?.user.id !== session.user_id) {
    return {
      ok: false,
      retryable: false,
      message: 'Esta actividad pertenece a otra cuenta, así que no se puede guardar en esta.',
    };
  }

  const stored = await loadPoints(session.id);
  const points = simplifyToMax(stored, MAX_POINTS, 0.5).map((p) => ({
    lat: Math.round(p.lat * 1e6) / 1e6,
    lng: Math.round(p.lng * 1e6) / 1e6,
    ele: p.ele != null && p.ele >= -500 && p.ele <= 9000 ? Math.round(p.ele * 10) / 10 : null,
    t: new Date(p.t).toISOString(),
  }));

  const body: Record<string, unknown> = {
    client_op_id: session.id,
    sport: session.sport,
    source: 'gps',
    started_at: new Date(session.started_at).toISOString(),
    duration_s: Math.max(1, session.duration_s ?? 1),
    distance_m: Math.max(0, session.distance_m ?? 0),
    points,
  };
  if (session.route_id) body.route_id = session.route_id;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        apikey: ANON_KEY,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const json = await res.json().catch(() => null);

    if (!res.ok) {
      const message =
        typeof json?.error === 'string' ? json.error : 'No pudimos guardar la actividad. Inténtalo de nuevo.';
      await recordAttempt(session.id, message);
      return {
        ok: false,
        message,
        retryable: res.status >= 500 || res.status === 401 || res.status === 408 || res.status === 429,
      };
    }

    await recordAttempt(session.id, null);
    return {
      ok: true,
      activityId: json?.activity?.id ?? '',
      flags: Array.isArray(json?.flags) ? json.flags : [],
      progress: json?.progress ?? null,
      pendingReview: json?.pending_review === true,
      deduplicated: json?.deduplicated === true,
    };
  } catch (e) {
    const aborted = e instanceof Error && e.name === 'AbortError';
    const message = aborted
      ? 'La conexión es muy lenta y el envío tardó demasiado. Tu actividad sigue guardada en el móvil.'
      : 'No hay conexión con el servidor. Tu actividad sigue guardada en el móvil y se enviará cuando haya internet.';
    await recordAttempt(session.id, message);
    return { ok: false, retryable: true, message };
  } finally {
    clearTimeout(timer);
  }
}

export async function flushPendingSessions(): Promise<number> {
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) return 0;

  const pending = await listFinishedSessions(userId);
  let sent = 0;
  for (const s of pending) {
    if (s.attempts >= MAX_BACKGROUND_ATTEMPTS) continue;
    const result = await sendSession(s.id);
    if (result.ok) {
      await deleteSession(s.id);
      sent++;
    }
  }
  return sent;
}