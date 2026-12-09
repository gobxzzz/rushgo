import { View, Text, StyleSheet, Pressable, Alert, Linking } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useState, useEffect, useRef } from 'react';
import { Ionicons } from '@expo/vector-icons';
import * as Crypto from 'expo-crypto';
import * as Location from 'expo-location';
import MapView, { Polyline } from 'react-native-maps';
import { useRouteStore } from '../src/lib/providers/store/routeStore';
import { supabase } from '../src/lib/supabase';
import { LOCATION_TASK_NAME } from '../src/features/tracking/backgroundTask';
import { formatClock, type Sport } from '../src/features/tracking/geo';
import {
  countPoints,
  deleteSession,
  finishSession,
  getRecordingSession,
  getTotalDistanceM,
  loadPoints,
  startSession,
} from '../src/features/tracking/trackDb';

type PermissionState = 'checking' | 'full' | 'foreground' | 'denied';

const PERMISSION_SLOW_MS = 8000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function getUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

async function stopUpdatesSafe() {
  try {
    if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME)) {
      await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
    }
  } catch {
    // ya estaba detenido
  }
}

export default function ActiveRouteScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ sport?: string; routeId?: string }>();
  const sport: Sport = params.sport === 'cycling' ? 'cycling' : 'running';
  const routeId = params.routeId && UUID_RE.test(params.routeId) ? params.routeId : null;

  const { isTracking, routeCoordinates, distance, startRoute, stopRoute, incrementSeconds } = useRouteStore();

  const [permission, setPermission] = useState<PermissionState>('checking');
  const [permissionSlow, setPermissionSlow] = useState(false);
  const [elapsedS, setElapsedS] = useState(0);
  const [busy, setBusy] = useState(false);

  const sessionIdRef = useRef<string | null>(null);
  const startedAtRef = useRef<number | null>(null);

  const hasPermission = permission === 'full' || permission === 'foreground';

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (isTracking) {
      interval = setInterval(() => {
        incrementSeconds();
      }, 1000);
    }
    return () => {
      if (interval !== undefined) clearInterval(interval);
    };
  }, [isTracking, incrementSeconds]);

  useEffect(() => {
    if (!isTracking) return;
    const tick = () => {
      if (startedAtRef.current) setElapsedS(Math.floor((Date.now() - startedAtRef.current) / 1000));
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [isTracking]);

  useEffect(() => {
    let cancelled = false;
    const slowTimer = setTimeout(() => {
      if (!cancelled) setPermissionSlow(true);
    }, PERMISSION_SLOW_MS);

    (async () => {
      try {
        const fg = await Location.requestForegroundPermissionsAsync();
        if (cancelled) return;
        if (fg.status !== 'granted') {
          setPermission('denied');
          return;
        }
        const bg = await Location.requestBackgroundPermissionsAsync();
        if (cancelled) return;
        setPermission(bg.status === 'granted' ? 'full' : 'foreground');
      } catch {
        if (!cancelled) setPermission('denied');
      } finally {
        clearTimeout(slowTimer);
        if (!cancelled) setPermissionSlow(false);
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(slowTimer);
    };
  }, []);

  useEffect(() => {
    (async () => {
      const userId = await getUserId();
      if (!userId) return;
      const session = await getRecordingSession(userId);
      if (!session) return;

      if (useRouteStore.getState().isTracking) {
        sessionIdRef.current = session.id;
        startedAtRef.current = session.started_at;
        return;
      }

      Alert.alert(
        'Tienes una actividad sin terminar',
        'La app se cerró mientras grababas. ¿Quieres terminarla y guardarla?',
        [
          {
            text: 'Descartar',
            style: 'destructive',
            onPress: async () => {
              await stopUpdatesSafe();
              await deleteSession(session.id);
            },
          },
          {
            text: 'Terminar y guardar',
            onPress: async () => {
              const pts = await loadPoints(session.id);
              const lastT = pts.length > 0 ? pts[pts.length - 1].t : session.started_at;
              await finishAndOpenSummary(session.id, session.started_at, lastT);
            },
          },
        ],
      );
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function finishAndOpenSummary(sessionId: string, startedAtMs: number, endMs: number) {
    const count = await countPoints(sessionId);
    if (count < 2) {
      await deleteSession(sessionId);
      Alert.alert('Recorrido demasiado corto', 'No se registraron suficientes puntos GPS para guardar esta actividad.');
      return;
    }
    const durationS = Math.max(1, Math.round((endMs - startedAtMs) / 1000));
    const distanceM = await getTotalDistanceM(sessionId);
    await finishSession(sessionId, durationS, distanceM);
    router.push({ pathname: '/route-summary', params: { sessionId } });
  }

  const handleStart = async () => {
    if (busy) return;

    if (permission === 'checking') {
      Alert.alert('Un momento', 'Responde al aviso de permisos de ubicación para empezar.');
      return;
    }
    if (permission === 'denied') {
      Alert.alert('Permisos denegados', 'RushGo necesita acceso a tu ubicación para grabar tu ruta.', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Abrir ajustes', onPress: () => Linking.openSettings() },
      ]);
      return;
    }

    setBusy(true);
    try {
      const userId = await getUserId();
      if (!userId) {
        Alert.alert('Sesión caducada', 'Inicia sesión de nuevo para grabar tu actividad.');
        return;
      }

      const sessionId = Crypto.randomUUID();
      const startedAt = Date.now();
      await startSession({ id: sessionId, userId, sport, routeId, startedAt });

      sessionIdRef.current = sessionId;
      startedAtRef.current = startedAt;
      setElapsedS(0);
      startRoute();

      try {
        await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
          accuracy: Location.Accuracy.BestForNavigation, // Máxima precisión
          timeInterval: 1000, // Cada 1 segundo
          distanceInterval: 1, // Cada 1 metro
          activityType: Location.ActivityType.Fitness,
          pausesUpdatesAutomatically: false,
          showsBackgroundLocationIndicator: true,
          foregroundService: {
            notificationTitle: 'RushGo está activo',
            notificationBody: 'Tu ruta se está grabando...',
            notificationColor: '#0055FF',
          },
        });
      } catch (e) {
        stopRoute();
        await deleteSession(sessionId);
        sessionIdRef.current = null;
        startedAtRef.current = null;
        Alert.alert('No pudimos activar el GPS', 'Comprueba que la ubicación del móvil está activada e inténtalo de nuevo.');
        return;
      }

      if (permission === 'foreground') {
        Alert.alert(
          'Para no perder tu ruta',
          'Con el permiso actual, la grabación puede cortarse si bloqueas el móvil. Activa "Permitir siempre" en los ajustes de ubicación de RushGo.',
          [
            { text: 'Seguir así', style: 'cancel' },
            { text: 'Abrir ajustes', onPress: () => Linking.openSettings() },
          ],
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleStop = async () => {
    if (busy) return;
    const sessionId = sessionIdRef.current;
    const startedAt = startedAtRef.current;
    if (!sessionId || !startedAt) return;

    setBusy(true);
    try {
      const count = await countPoints(sessionId);
      if (count < 2) {
        Alert.alert(
          'Recorrido demasiado corto',
          'Aún no hay suficientes puntos GPS para guardar esta actividad.',
          [
            { text: 'Seguir grabando', style: 'cancel' },
            {
              text: 'Descartar',
              style: 'destructive',
              onPress: async () => {
                stopRoute();
                await stopUpdatesSafe();
                await deleteSession(sessionId);
                sessionIdRef.current = null;
                startedAtRef.current = null;
                router.back();
              },
            },
          ],
        );
        return;
      }

      stopRoute();
      await stopUpdatesSafe();
      await finishAndOpenSummary(sessionId, startedAt, Date.now());
      sessionIdRef.current = null;
      startedAtRef.current = null;
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.mapContainer}>
        {routeCoordinates.length > 0 ? (
          <MapView
            style={styles.map}
            showsUserLocation={true}
            followsUserLocation={true}
            initialRegion={{
              latitude: routeCoordinates[0].latitude,
              longitude: routeCoordinates[0].longitude,
              latitudeDelta: 0.005,
              longitudeDelta: 0.005,
            }}
          >
            {routeCoordinates.length > 1 && (
              <Polyline coordinates={routeCoordinates} strokeColor="#0055FF" strokeWidth={5} />
            )}
          </MapView>
        ) : (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>
              {permission === 'checking' ? 'Esperando permiso de ubicación...' : 'Buscando señal GPS...'}
            </Text>
            {permission === 'checking' && permissionSlow ? (
              <Pressable onPress={() => Linking.openSettings()} style={{ marginTop: 14 }}>
                <Text style={[styles.loadingText, { color: '#0055FF', textDecorationLine: 'underline' }]}>
                  ¿No ves el aviso? Abre los ajustes
                </Text>
              </Pressable>
            ) : null}
          </View>
        )}

        <View style={[styles.gpsIndicator, !hasPermission && { backgroundColor: 'rgba(255, 59, 48, 0.15)' }]}>
          <View style={[styles.gpsDot, !hasPermission && { backgroundColor: '#FF3B30' }]} />
          <Text style={[styles.gpsText, !hasPermission && { color: '#FF3B30' }]}>
            {hasPermission ? 'GPS' : permission === 'checking' ? 'PERMISO...' : 'SIN SEÑAL'}
          </Text>
        </View>
      </View>

      <View style={styles.bottomCard}>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{formatClock(elapsedS)}</Text>
            <Text style={styles.statLabel}>TIEMPO</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{distance.toFixed(2)}</Text>
            <Text style={styles.statLabel}>KM</Text>
          </View>
        </View>

        {!isTracking ? (
          <Pressable style={styles.startButton} onPress={handleStart} disabled={busy}>
            <Ionicons name="play-circle" size={28} color="#FFFFFF" />
            <Text style={styles.stopButtonText}>COMENZAR RUTA</Text>
          </Pressable>
        ) : (
          <Pressable style={styles.stopButton} onPress={handleStop} disabled={busy}>
            <Ionicons name="stop-circle-outline" size={24} color="#FFFFFF" />
            <Text style={styles.stopButtonText}>DETENER RUTA</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0B10' },
  mapContainer: { flex: 1, position: 'relative', overflow: 'hidden' },
  map: { ...StyleSheet.absoluteFill },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#12141A' },
  loadingText: { color: '#AAAAAA', fontSize: 16, fontWeight: 'bold' },
  gpsIndicator: { position: 'absolute', top: 50, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(52, 199, 89, 0.15)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, gap: 6 },
  gpsDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#34C759' },
  gpsText: { color: '#34C759', fontSize: 14, fontWeight: 'bold', letterSpacing: 1 },
  bottomCard: { backgroundColor: '#1A1C23', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 24, paddingBottom: 40, shadowColor: '#000', shadowOffset: { width: 0, height: -5 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 20 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', marginBottom: 30 },
  statItem: { alignItems: 'center', flex: 1 },
  statDivider: { width: 1, height: '80%', backgroundColor: '#2A2C35' },
  statValue: { color: '#FFFFFF', fontSize: 38, fontWeight: 'bold', fontVariant: ['tabular-nums'], letterSpacing: -1 },
  statLabel: { color: '#AAAAAA', fontSize: 12, letterSpacing: 2, fontWeight: 'bold', marginTop: 5 },
  stopButton: { backgroundColor: '#FF3B30', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, padding: 18, borderRadius: 20, shadowColor: '#FF3B30', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 10, elevation: 8 },
  startButton: { backgroundColor: '#34C759', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, padding: 18, borderRadius: 20, shadowColor: '#34C759', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 10, elevation: 8 },
  stopButtonText: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold', letterSpacing: 1 }
});