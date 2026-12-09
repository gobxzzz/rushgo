import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { useRouteStore } from '../../lib/providers/store/routeStore';
import { GPS_RULES, judgePoint, type Sport } from './geo';
import { appendPoints, getLastPoint, getRecordingSession, type StoredPoint } from './trackDb';

export const LOCATION_TASK_NAME = 'background-location-task';

interface Cache {
  sessionId: string;
  sport: Sport;
  last: { lat: number; lng: number; t: number } | null;
  speedRejects: number;
}
let cache: Cache | null = null;

TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
  if (error) {
    console.warn('Error en la tarea de ubicación:', error.message);
    return;
  }
  const locations = (data as { locations?: Location.LocationObject[] } | undefined)?.locations;
  if (!locations || locations.length === 0) return;

  try {
    const session = await getRecordingSession();
    if (!session) return;

    if (!cache || cache.sessionId !== session.id) {
      const last = await getLastPoint(session.id);
      cache = {
        sessionId: session.id,
        sport: session.sport,
        last: last ? { lat: last.lat, lng: last.lng, t: last.t } : null,
        speedRejects: 0,
      };
    }

    const accepted: StoredPoint[] = [];
    const ordered = [...locations].sort((a, b) => a.timestamp - b.timestamp);

    for (const loc of ordered) {
      const next = { lat: loc.coords.latitude, lng: loc.coords.longitude, t: loc.timestamp, acc: loc.coords.accuracy ?? null };
      const verdict = judgePoint(cache.last, next, cache.sport);

      let segM = 0;
      if (verdict.accept) {
        segM = verdict.distM;
        cache.speedRejects = 0;
      } else if (verdict.reason === 'speed') {
        cache.speedRejects += 1;
        if (cache.speedRejects < GPS_RULES.maxConsecutiveSpeedRejects) continue;
        cache.speedRejects = 0;
      } else {
        continue;
      }

      accepted.push({ lat: next.lat, lng: next.lng, ele: loc.coords.altitude ?? null, acc: next.acc, t: next.t, seg_m: segM });
      cache.last = { lat: next.lat, lng: next.lng, t: next.t };
    }

    if (accepted.length === 0) return;

    // 1) PRIMERO actualizamos el mapa en vivo (para que se vea inmediato)
    const store = useRouteStore.getState();
    for (const p of accepted) {
      store.addCoordinate({ latitude: p.lat, longitude: p.lng }, p.seg_m / 1000);
    }

    // 2) DESPUÉS guardamos en la base de datos SQLite (en segundo plano)
    await appendPoints(session.id, accepted);
    
  } catch (e) {
    console.warn('No se pudo guardar el lote de ubicaciones:', e);
  }
});