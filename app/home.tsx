import { View, Text, StyleSheet, Pressable, ScrollView, ImageBackground } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useStatsStore } from '../src/lib/providers/store/statsStore';
import { usePlanStore } from '../src/lib/providers/store/planStore';
import { flushPendingSessions } from '../src/features/activity/activityApi';
import { AnimatedButton } from '../src/components/ui/AnimatedButton';
import { Skeleton } from '../src/components/ui/Skeleton';
import { supabase } from '../src/lib/supabase';
import * as Haptics from 'expo-haptics';

export default function HomeScreen() {
  const router = useRouter();
  const { streak, streakAtRisk, xp, level, nextLevel, totalKm, totalActivities, loadStats, loading } = useStatsStore();
  const { activePlan, fetchActivePlan } = usePlanStore();
  const [sportPref, setSportPref] = useState('running');

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase.from('profiles').select('sport_preference').eq('id', user.id).maybeSingle();
        if (data?.sport_preference) setSportPref(data.sport_preference);
      }

      await loadStats();
      await fetchActivePlan();
      const sent = await flushPendingSessions();
      if (sent > 0) await loadStats();
    })();
  }, []);

  const levelNumber = level?.level ?? 1;
  const levelName = level?.name ?? 'Principiante';
  const floorXp = level?.xp_required ?? 0;
  const ceilingXp = nextLevel?.xp_required ?? null;
  const progressPct = !level ? 0 : ceilingXp ? Math.min(100, Math.max(0, ((xp - floorXp) / (ceilingXp - floorXp)) * 100)) : 100;
  const progressLabel = ceilingXp ? `${xp} / ${ceilingXp} XP` : `${xp} XP`;
  const streakMessage = streak === 0 ? '¡Empieza hoy!' : streakAtRisk ? 'Hoy cuenta' : '¡Sigue así!';

  return (
    <ImageBackground source={require('../assets/login-bg.png')} style={styles.backgroundImage} resizeMode="cover">
      <View style={styles.overlay}>
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            
            <View style={styles.header}>
              <View>
                <Text style={styles.greeting}>¡Hola, Atleta!</Text>
                <Text style={styles.subGreeting}>¿Listo para superar tus límites hoy?</Text>
              </View>
              <AnimatedButton onPress={() => router.push('/profile')} style={styles.profileButton}>
                <Ionicons name="person-circle" size={44} color="#0055FF" />
              </AnimatedButton>
            </View>

            {/* 🔥 RACHA Y NIVEL (Con Skeleton Loading) */}
            {loading ? (
              <View style={{ gap: 15, marginBottom: 20 }}>
                <Skeleton height={80} borderRadius={20} />
                <Skeleton height={140} borderRadius={24} />
                <View style={{ flexDirection: 'row', gap: 15 }}>
                  <Skeleton height={100} borderRadius={20} style={{ flex: 1 }} />
                  <Skeleton height={100} borderRadius={20} style={{ flex: 1 }} />
                </View>
              </View>
            ) : (
              <>
                <View style={styles.streakCard}>
                  <View style={styles.streakIconContainer}>
                    <Ionicons name="flame" size={32} color="#FF3B30" />
                  </View>
                  <View style={styles.streakTextContainer}>
                    <Text style={styles.streakNumber}>{streak}</Text>
                    <Text style={styles.streakLabel}>Días de racha</Text>
                  </View>
                  <View style={styles.streakMessageBox}>
                    <Text style={styles.streakMessage}>{streakMessage}</Text>
                  </View>
                </View>

                {activePlan && (
                  <View style={styles.activePlanCard}>
                    <View style={styles.activePlanHeader}>
                      <Ionicons name="clipboard" size={24} color="#34C759" />
                      <Text style={styles.activePlanTitle}>Tu Plan Activo</Text>
                    </View>
                    <Text style={styles.activePlanName}>{activePlan.name}</Text>
                    <Text style={styles.activePlanSub}>Hoy toca entrenar según tu plan.</Text>
                  </View>
                )}

                <View style={styles.levelCard}>
                  <View style={styles.levelHeader}>
                    <View>
                      <Text style={styles.levelTitle}>NIVEL {levelNumber}</Text>
                      <Text style={styles.levelSubtitle}>{levelName}</Text>
                    </View>
                    <Ionicons name="shield-checkmark" size={40} color="#0055FF" />
                  </View>
                  <View style={styles.progressContainer}>
                    <View style={styles.progressBar}>
                      <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
                    </View>
                    <Text style={styles.progressText}>{progressLabel}</Text>
                  </View>
                </View>

                <View style={styles.statsRow}>
                  <AnimatedButton style={styles.smallStatCard} onPress={() => router.push('/progress')}>
                    <Ionicons name="footsteps" size={28} color="#34C759" />
                    <Text style={styles.smallStatValue}>{totalKm.toFixed(1)}</Text>
                    <Text style={styles.smallStatLabel}>Km Totales</Text>
                  </AnimatedButton>
                  
                  <View style={styles.smallStatCard}>
                    <Ionicons name="map" size={28} color="#0055FF" />
                    <Text style={styles.smallStatValue}>{totalActivities}</Text>
                    <Text style={styles.smallStatLabel}>Rutas</Text>
                  </View>
                </View>
              </>
            )}

            <AnimatedButton style={styles.plansButton} onPress={() => router.push('/plans')}>
              <View style={styles.plansIconBox}>
                <Ionicons name="fitness" size={28} color="#0055FF" />
              </View>
              <View style={styles.plansTextBox}>
                <Text style={styles.plansTitle}>Planes de Entrenamiento</Text>
                <Text style={styles.plansSubtitle}>Corre 5K, mejora tu fuerza o prepárate para un maratón.</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#555" />
            </AnimatedButton>

            <AnimatedButton style={[styles.plansButton, { marginTop: 15 }]} onPress={() => router.push('/feed')}>
              <View style={[styles.plansIconBox, { backgroundColor: 'rgba(255, 215, 0, 0.1)' }]}>
                <Ionicons name="people" size={28} color="#FFD700" />
              </View>
              <View style={styles.plansTextBox}>
                <Text style={styles.plansTitle}>Comunidad y Amigos</Text>
                <Text style={styles.plansSubtitle}>Mira el Feed con las rutas de todos.</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#555" />
            </AnimatedButton>

            <AnimatedButton style={[styles.plansButton, { marginTop: 15 }]} onPress={() => router.push('/friends')}>
              <View style={[styles.plansIconBox, { backgroundColor: 'rgba(0, 85, 255, 0.1)' }]}>
                <Ionicons name="map" size={28} color="#0055FF" />
              </View>
              <View style={styles.plansTextBox}>
                <Text style={styles.plansTitle}>Amigos y Mapa</Text>
                <Text style={styles.plansSubtitle}>Busca amigos y descubre dónde están.</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#555" />
            </AnimatedButton>

            {sportPref === 'both' ? (
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 30 }}>
                <AnimatedButton style={[styles.startButton, { flex: 1 }]} onPress={() => router.push('/active-route?sport=running')} hapticStyle={Haptics.ImpactFeedbackStyle.Medium}>
                  <Ionicons name="walk" size={24} color="#FFFFFF" />
                  <Text style={styles.startButtonText}>CORRER</Text>
                </AnimatedButton>
                <AnimatedButton style={[styles.startButton, { flex: 1, backgroundColor: '#FF9500', shadowColor: '#FF9500' }]} onPress={() => router.push('/active-route?sport=cycling')} hapticStyle={Haptics.ImpactFeedbackStyle.Medium}>
                  <Ionicons name="bicycle" size={24} color="#FFFFFF" />
                  <Text style={styles.startButtonText}>BICI</Text>
                </AnimatedButton>
              </View>
            ) : (
              <AnimatedButton style={[styles.startButton, { marginTop: 30, backgroundColor: sportPref === 'cycling' ? '#FF9500' : '#0055FF', shadowColor: sportPref === 'cycling' ? '#FF9500' : '#0055FF' }]} onPress={() => router.push(`/active-route?sport=${sportPref}`)} hapticStyle={Haptics.ImpactFeedbackStyle.Medium}>
                <Ionicons name={sportPref === 'cycling' ? 'bicycle' : 'walk'} size={24} color="#FFFFFF" />
                <Text style={styles.startButtonText}>{sportPref === 'cycling' ? 'INICIAR BICI' : 'INICIAR RUTA'}</Text>
              </AnimatedButton>
            )}

          </ScrollView>
        </SafeAreaView>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  backgroundImage: { flex: 1, width: '100%', height: '100%' },
  overlay: { flex: 1, backgroundColor: 'rgba(10, 11, 16, 0.88)' },
  container: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 40 },
  header: { marginTop: 20, marginBottom: 25, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { color: '#FFFFFF', fontSize: 28, fontWeight: 'bold', marginBottom: 5 },
  subGreeting: { color: '#AAAAAA', fontSize: 15 },
  profileButton: { padding: 5 },
  streakCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1A1C23', borderRadius: 20, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: 'rgba(255, 59, 48, 0.3)' },
  streakIconContainer: { width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(255, 59, 48, 0.1)', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  streakTextContainer: { flex: 1 },
  streakNumber: { color: '#FFFFFF', fontSize: 28, fontWeight: '900', lineHeight: 32 },
  streakLabel: { color: '#AAAAAA', fontSize: 14, fontWeight: '600' },
  streakMessageBox: { backgroundColor: '#2A2C35', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  streakMessage: { color: '#FFFFFF', fontSize: 12, fontWeight: 'bold' },
  activePlanCard: { backgroundColor: 'rgba(52, 199, 89, 0.1)', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: 'rgba(52, 199, 89, 0.3)', marginBottom: 20 },
  activePlanHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  activePlanTitle: { color: '#34C759', fontSize: 18, fontWeight: 'bold' },
  activePlanName: { color: '#FFFFFF', fontSize: 20, fontWeight: 'bold', marginBottom: 5 },
  activePlanSub: { color: '#AAAAAA', fontSize: 14 },
  levelCard: { backgroundColor: '#1A1C23', borderRadius: 24, padding: 24, marginBottom: 20, borderWidth: 1, borderColor: 'rgba(0, 85, 255, 0.3)' },
  levelHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  levelTitle: { color: '#0055FF', fontSize: 24, fontWeight: '900', letterSpacing: 1 },
  levelSubtitle: { color: '#AAAAAA', fontSize: 14, fontWeight: '600' },
  progressContainer: { gap: 8 },
  progressBar: { height: 12, backgroundColor: '#2A2C35', borderRadius: 6, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#0055FF', borderRadius: 6 },
  progressText: { color: '#AAAAAA', fontSize: 12, fontWeight: 'bold', textAlign: 'right' },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 15, marginBottom: 20 },
  smallStatCard: { flex: 1, backgroundColor: '#1A1C23', borderRadius: 20, padding: 20, alignItems: 'center', borderWidth: 1, borderColor: '#2A2C35' },
  smallStatValue: { color: '#FFFFFF', fontSize: 28, fontWeight: 'bold', marginTop: 10 },
  smallStatLabel: { color: '#AAAAAA', fontSize: 12, marginTop: 4, fontWeight: '600' },
  plansButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1A1C23', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#2A2C35' },
  plansIconBox: { width: 50, height: 50, borderRadius: 15, backgroundColor: 'rgba(0, 85, 255, 0.1)', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  plansTextBox: { flex: 1 },
  plansTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold', marginBottom: 4 },
  plansSubtitle: { color: '#AAAAAA', fontSize: 13 },
  startButton: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, padding: 20, borderRadius: 20, elevation: 8 },
  startButtonText: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold', letterSpacing: 1 },
});