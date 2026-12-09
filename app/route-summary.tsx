import {
  View, Text, StyleSheet, Pressable, SafeAreaView, ScrollView, Modal, Alert, ActivityIndicator, ImageBackground,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useState, useEffect, useRef, useMemo, type ComponentRef } from 'react';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Polyline } from 'react-native-maps';
import * as ImagePicker from 'expo-image-picker';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { useStatsStore } from '../src/lib/providers/store/statsStore';
import { useSessionStore } from '../src/lib/providers/store/sessionStore';
import { sendSession } from '../src/features/activity/activityApi';
import {
  deleteSession, getSession, loadPoints, type SessionRow, type StoredPoint,
} from '../src/features/tracking/trackDb';

const AUTO_SAVE = true;
const BRAND_NAME = 'RUSHGO';

function formatDurationLabel(totalS: number): string {
  const s = Math.max(0, Math.round(totalS));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${m}min`;
  if (m > 0) return `${m}min ${sec}s`;
  return `${sec}s`;
}

function formatPace(distanceM: number, durationS: number): string {
  if (distanceM < 10 || durationS <= 0) return '--:--';
  const secPerKm = durationS / (distanceM / 1000);
  let m = Math.floor(secPerKm / 60);
  let s = Math.round(secPerKm % 60);
  if (s === 60) { m += 1; s = 0; }
  return `${m}:${String(s).padStart(2, '0')} /km`;
}

function formatSpeed(distanceM: number, durationS: number): string {
  if (durationS <= 0) return '0,0 km/h';
  return `${((distanceM / durationS) * 3.6).toFixed(1).replace('.', ',')} km/h`;
}

function formatDate(dateString: string) {
  const date = new Date(dateString);
  return date.toLocaleDateString('es-ES', { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase();
}

type Phase = 'loading' | 'missing' | 'ready';
type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export default function RouteSummaryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ sessionId?: string | string[] }>();
  const sessionId = Array.isArray(params.sessionId) ? params.sessionId[0] : params.sessionId;

  const [phase, setPhase] = useState<Phase>('loading');
  const [session, setSession] = useState<SessionRow | null>(null);
  const [points, setPoints] = useState<StoredPoint[]>([]);
  
  // Opciones visuales
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null); // null = Mapa, string = Foto
  const [isNeon, setIsNeon] = useState(true);
  
  // Estados de guardado y racha
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [infoLines, setInfoLines] = useState<string[]>([]);
  const [streakDays, setStreakDays] = useState<number | null>(null);

  const user = useSessionStore((s) => s.user);
  const displayName = user?.user_metadata?.displayName || user?.user_metadata?.username || 'Atleta RushGo';

  const cardRef = useRef<ComponentRef<typeof View>>(null);
  const savingRef = useRef(false);
  const mountedRef = useRef(true);

  // Calcular la región del mapa basada en la ruta
  const mapRegion = useMemo(() => {
    if (!points || points.length === 0) return { latitude: 10.4806, longitude: -66.9036, latitudeDelta: 0.01, longitudeDelta: 0.01 };
    const lats = points.map(p => p.lat);
    const lons = points.map(p => p.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);
    
    return {
      latitude: (minLat + maxLat) / 2,
      longitude: (minLon + maxLon) / 2,
      latitudeDelta: Math.max(0.005, (maxLat - minLat) * 1.5),
      longitudeDelta: Math.max(0.005, (maxLon - minLon) * 1.5),
    };
  }, [points]);

  // Coordenadas para el Polyline del mapa
  const polylineCoords = useMemo(() => points.map(p => ({ latitude: p.lat, longitude: p.lng })), [points]);

  async function save(s: SessionRow) {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaveState('saving');
    setSaveMessage(null);
    setInfoLines([]);

    const stats = useStatsStore.getState();
    const undo = stats.optimisticAddActivity(s.distance_m ?? 0);
    const result = await sendSession(s.id);
    savingRef.current = false;

    if (!result.ok) {
      undo();
      if (mountedRef.current) {
        setSaveState('error');
        setSaveMessage(result.message);
      }
      return;
    }

    if (result.deduplicated) undo();
    if (result.progress) stats.applyProgress(result.progress);
    void stats.fetchStats();
    await deleteSession(s.id);

    if (!mountedRef.current) return;

    const p = result.progress;
    const lines: string[] = [];
    if (p?.awarded) {
      if (p.leveled_up && p.level) lines.push(`¡Subiste al nivel ${p.level.level}: ${p.level.name}!`);
    } else if (result.pendingReview) {
      lines.push('La revisaremos en breve y, si todo está bien, sumará XP.');
    }
    for (const f of result.flags) lines.push(f.message);

    setInfoLines(lines.slice(0, 3));
    setSaveMessage(p?.awarded ? `Actividad guardada · +${p.xp_awarded ?? 0} XP` : 'Actividad guardada');
    setSaveState('saved');

    if (p?.awarded && p.streak?.extended) {
      setTimeout(() => { if (mountedRef.current) setStreakDays(p.streak!.current_days); }, 500);
    }
  }

  useEffect(() => {
    mountedRef.current = true;
    (async () => {
      if (!sessionId) { setPhase('missing'); return; }
      const s = await getSession(sessionId);
      if (!s || s.state !== 'finished') { setPhase('missing'); return; }
      const pts = await loadPoints(s.id);
      if (!mountedRef.current) return;
      setSession(s);
      setPoints(pts);
      setPhase('ready');
      if (AUTO_SAVE) void save(s);
    })();
    return () => { mountedRef.current = false; };
  }, [sessionId]);

  // 🚀 LÓGICA DE SELECCIÓN DE FONDO (Cámara o Galería)
  const pickBackground = () => {
    Alert.alert(
      "Foto de fondo",
      "¿Cómo quieres conseguir la foto para tu tarjeta?",
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Tomar Foto 📸", onPress: openCamera },
        { text: "Desde Galería 🖼️", onPress: openGallery }
      ]
    );
  };

  const openCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') return Alert.alert('Permiso denegado', 'Necesitamos acceso a tu cámara.');
    
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [9, 16],
      quality: 1,
    });

    if (!result.canceled) {
      setBackgroundImage(result.assets[0].uri);
    }
  };

  const openGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return Alert.alert('Permiso denegado', 'Necesitamos acceso a tus fotos.');
    
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [9, 16],
      quality: 1,
    });

    if (!result.canceled) {
      setBackgroundImage(result.assets[0].uri);
    }
  };

  async function handleShare() {
    try {
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert('No disponible', 'Tu dispositivo no permite compartir imágenes.');
        return;
      }
      await new Promise(r => setTimeout(r, 500)); 
      const uri = await captureRef(cardRef as any, { format: 'png', quality: 1, result: 'tmpfile' });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Comparte tu actividad' });
    } catch {
      Alert.alert('Error', 'No pudimos crear la imagen.');
    }
  }

  if (phase === 'loading') return <SafeAreaView style={[styles.container, styles.center]}><ActivityIndicator color="#0055FF" size="large" /></SafeAreaView>;
  if (phase === 'missing' || !session) return <SafeAreaView style={[styles.container, styles.center]}><Text style={styles.label}>No hay actividad</Text><Pressable style={styles.backButton} onPress={() => router.replace('/home')}><Text style={styles.backButtonText}>VOLVER</Text></Pressable></SafeAreaView>;

  const distanceM = session.distance_m ?? 0;
  const durationS = session.duration_s ?? 0;
  const isCycling = session.sport === 'cycling';

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* 🎨 LA TARJETA DE COMPARTIR (Se captura como foto) */}
        <View ref={cardRef} collapsable={false} style={styles.shareCard}>
          
          {/* Capa de Fondo: Mapa o Foto */}
          {backgroundImage ? (
            <ImageBackground source={{ uri: backgroundImage }} style={styles.backgroundMedia} resizeMode="cover">
              <View style={styles.darkOverlay} />
            </ImageBackground>
          ) : (
            <View style={styles.backgroundMedia}>
              <MapView
                style={StyleSheet.absoluteFill}
                region={mapRegion}
                customMapStyle={darkMapStyle}
                scrollEnabled={false}
                zoomEnabled={false}
                pitchEnabled={false}
                rotateEnabled={false}
              >
                {polylineCoords.length > 1 && (
                  <>
                    {isNeon && <Polyline coordinates={polylineCoords} strokeColor="rgba(0, 85, 255, 0.3)" strokeWidth={12} />}
                    <Polyline coordinates={polylineCoords} strokeColor="#0055FF" strokeWidth={5} />
                  </>
                )}
              </MapView>
              <View style={styles.darkOverlay} />
            </View>
          )}

          {/* Contenido sobre el fondo */}
          <View style={styles.cardContent}>
            <View style={styles.shareHeader}>
              <View>
                <Text style={styles.shareName}>{displayName}</Text>
                <Text style={styles.shareDate}>{session.started_at ? formatDate(new Date(session.started_at).toISOString()) : ''}</Text>
              </View>
              <Text style={styles.shareLogo}>{BRAND_NAME}</Text>
            </View>

            <View style={styles.mainStats}>
              <Text style={styles.shareLabel}>DISTANCIA</Text>
              <Text style={styles.shareValue} numberOfLines={1} adjustsFontSizeToFit>
                {(distanceM / 1000).toFixed(2).replace('.', ',')} <Text style={styles.shareUnit}>km</Text>
              </Text>
            </View>

            <View style={styles.subStatsContainer}>
              <View style={styles.subStatBox}>
                <Text style={styles.shareSubLabel}>TIEMPO</Text>
                <Text style={styles.shareSubValue}>{formatDurationLabel(durationS)}</Text>
              </View>
              <View style={styles.subStatDivider} />
              <View style={styles.subStatBox}>
                <Text style={styles.shareSubLabel}>{isCycling ? 'VELOCIDAD' : 'RITMO'}</Text>
                <Text style={styles.shareSubValue}>{isCycling ? formatSpeed(distanceM, durationS) : formatPace(distanceM, durationS)}</Text>
              </View>
            </View>
            
            <Text style={styles.watermark}>RushGo App</Text>
          </View>
        </View>
      </ScrollView>

      {/* BOTONES DE ACCIÓN */}
      <View style={styles.actionsContainer}>
        
        {/* Guardado Estado */}
        <View style={styles.statusBox}>
          {saveState === 'saving' && <ActivityIndicator color="#AAAAAA" size="small" />}
          {saveState === 'saved' && <Text style={[styles.statusText, { color: '#34C759' }]}>{saveMessage}</Text>}
          {saveState === 'error' && (
            <>
              <Text style={[styles.statusText, { color: '#FF3B30' }]}>{saveMessage}</Text>
              <Pressable style={styles.saveButton} onPress={() => save(session)}><Text style={styles.saveButtonText}>REINTENTAR</Text></Pressable>
            </>
          )}
        </View>

        <View style={styles.toolsRow}>
          <Pressable style={[styles.toolBtn, backgroundImage !== null && styles.toolBtnActive]} onPress={pickBackground}>
            <Ionicons name="image" size={20} color={backgroundImage ? "#0055FF" : "#FFF"} />
            <Text style={styles.toolText}>Fondo</Text>
          </Pressable>
          
          <Pressable style={[styles.toolBtn, isNeon && styles.toolBtnActive]} onPress={() => setIsNeon(!isNeon)}>
            <Ionicons name="flash" size={20} color={isNeon ? "#0055FF" : "#FFF"} />
            <Text style={styles.toolText}>Neón</Text>
          </Pressable>

          <Pressable style={styles.shareBtn} onPress={handleShare}>
            <Ionicons name="share-social" size={20} color="#FFF" />
            <Text style={styles.shareBtnText}>Compartir</Text>
          </Pressable>
        </View>

        <Pressable style={styles.backButton} onPress={() => router.replace('/home')}>
          <Text style={styles.backButtonText}>VOLVER AL INICIO</Text>
        </Pressable>
      </View>

      {/* MODAL DE RACHA */}
      <Modal animationType="fade" transparent={true} visible={streakDays !== null} onRequestClose={() => setStreakDays(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalIconBox}><Text style={{ fontSize: 50 }}>🔥</Text></View>
            <Text style={styles.modalNumber}>{streakDays}</Text>
            <Text style={styles.modalTitle}>Días de racha</Text>
            <Text style={styles.modalSubtitle}>¡Sigue así, no rompas la cadena!</Text>
            <Pressable style={styles.modalButton} onPress={() => setStreakDays(null)}><Text style={styles.modalButtonText}>MANTÉN TU RACHA</Text></Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const darkMapStyle = [
  { "elementType": "geometry", "stylers": [{ "color": "#1A1C23" }] },
  { "elementType": "labels.text.fill", "stylers": [{ "color": "#AAAAAA" }] },
  { "elementType": "labels.text.stroke", "stylers": [{ "color": "#1A1C23" }] },
  { "featureType": "administrative", "elementType": "geometry", "stylers": [{ "color": "#2A2C35" }] },
  { "featureType": "poi", "elementType": "geometry", "stylers": [{ "color": "#12141A" }] },
  { "featureType": "road", "elementType": "geometry", "stylers": [{ "color": "#2A2C35" }] },
  { "featureType": "water", "elementType": "geometry", "stylers": [{ "color": "#0A0B10" }] }
];

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0B10' },
  center: { justifyContent: 'center', alignItems: 'center' },
  label: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  
  // 🎨 ESTILOS DE LA TARJETA COMPARTIBLE
  shareCard: {
    backgroundColor: '#000000',
    borderRadius: 30,
    width: '100%',
    aspectRatio: 9 / 16, // Formato Historia de Instagram
    overflow: 'hidden',
    position: 'relative',
  },
  backgroundMedia: {
    ...StyleSheet.absoluteFill,
  },
  darkOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.4)', // Humo para leer el texto
  },
  cardContent: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 25,
  },
  shareHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  shareName: { color: '#FFFFFF', fontSize: 22, fontWeight: 'bold', textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: {width: 1, height: 1}, textShadowRadius: 3 },
  shareDate: { color: '#DDDDDD', fontSize: 12, marginTop: 4, letterSpacing: 1, textTransform: 'uppercase' },
  shareLogo: { color: '#0055FF', fontSize: 22, fontWeight: '900', letterSpacing: 2 },
  
  mainStats: {
    alignItems: 'center',
    marginTop: 40,
  },
  shareLabel: { color: '#DDDDDD', fontSize: 14, letterSpacing: 2, fontWeight: 'bold', marginBottom: 5 },
  shareValue: { color: '#FFFFFF', fontSize: 90, fontWeight: '900', letterSpacing: -4, fontVariant: ['tabular-nums'], textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: {width: 2, height: 2}, textShadowRadius: 5 },
  shareUnit: { fontSize: 40, color: '#DDDDDD', fontWeight: '600' },

  subStatsContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.6)', // Cajita semitransparente
    borderRadius: 20,
    paddingVertical: 15,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  subStatBox: { alignItems: 'center', flex: 1 },
  shareSubLabel: { color: '#AAAAAA', fontSize: 12, letterSpacing: 1, marginBottom: 4 },
  shareSubValue: { color: '#FFFFFF', fontSize: 22, fontWeight: 'bold', fontVariant: ['tabular-nums'] },
  subStatDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.2)' },
  watermark: { color: 'rgba(255,255,255,0.4)', fontSize: 12, textAlign: 'center', fontWeight: 'bold', letterSpacing: 2, textTransform: 'uppercase' },

  // 🎮 ESTILOS DE LOS BOTONES
  actionsContainer: { padding: 20, paddingBottom: 40 },
  statusBox: { alignItems: 'center', minHeight: 30, marginBottom: 15 },
  statusText: { fontSize: 14, fontWeight: 'bold', textAlign: 'center', marginBottom: 5 },
  saveButton: { backgroundColor: '#FF3B30', paddingVertical: 10, paddingHorizontal: 20, borderRadius: 15 },
  saveButtonText: { color: '#FFF', fontWeight: 'bold' },

  toolsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 20,
  },
  toolBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#1A1C23', paddingVertical: 12, paddingHorizontal: 16,
    borderRadius: 20, borderWidth: 1, borderColor: '#2A2C35',
  },
  toolBtnActive: { backgroundColor: 'rgba(0, 85, 255, 0.15)', borderColor: '#0055FF' },
  toolText: { color: '#FFF', fontSize: 14, fontWeight: '600' },
  
  shareBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#0055FF', paddingVertical: 12, paddingHorizontal: 24,
    borderRadius: 20,
  },
  shareBtnText: { color: '#FFF', fontSize: 14, fontWeight: 'bold' },

  backButton: { padding: 15, alignItems: 'center' },
  backButtonText: { color: '#AAAAAA', fontSize: 14, fontWeight: 'bold', textDecorationLine: 'underline' },

  // MODAL RACHA
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.85)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '85%', backgroundColor: '#1A1C23', borderRadius: 30, padding: 30, alignItems: 'center', borderWidth: 2, borderColor: 'rgba(255, 59, 48, 0.5)' },
  modalIconBox: { width: 90, height: 90, borderRadius: 45, backgroundColor: 'rgba(255, 59, 48, 0.1)', justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  modalNumber: { color: '#FFD700', fontSize: 70, fontWeight: '900', lineHeight: 80 },
  modalTitle: { color: '#FFFFFF', fontSize: 24, fontWeight: 'bold', marginBottom: 5 },
  modalSubtitle: { color: '#AAAAAA', fontSize: 15, textAlign: 'center', marginBottom: 30 },
  modalButton: { backgroundColor: '#FF3B30', width: '100%', padding: 18, borderRadius: 20, alignItems: 'center' },
  modalButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold', letterSpacing: 1 },
});