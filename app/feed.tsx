import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Polyline } from 'react-native-svg';
import { getRecentActivities, FeedActivity, toggleLike } from '../src/features/activity/feedService';
import { AnimatedButton } from '../src/components/ui/AnimatedButton';
import { Skeleton } from '../src/components/ui/Skeleton';
import * as Haptics from 'expo-haptics';

const generateSvgPoints = (coords: { lat: number; lng: number }[]) => {
  if (!coords || coords.length < 2) return '';
  const lats = coords.map(c => c.lat);
  const lons = coords.map(c => c.lng);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLon = Math.min(...lons), maxLon = Math.max(...lons);
  const latRange = maxLat - minLat || 0.0001, lonRange = maxLon - minLon || 0.0001;
  const size = 100, padding = 10;
  return coords.map(c => {
    const x = padding + ((c.lng - minLon) / lonRange) * (size - padding * 2);
    const y = padding + ((maxLat - c.lat) / latRange) * (size - padding * 2);
    return `${x},${y}`;
  }).join(' ');
};

const formatDate = (isoString: string) => {
  const date = new Date(isoString);
  return date.toLocaleDateString('es-ES', { weekday: 'long', hour: '2-digit', minute: '2-digit' });
};

const formatTime = (totalSeconds: number) => {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}m ${s}s`;
};

export default function FeedScreen() {
  const router = useRouter();
  const [activities, setActivities] = useState<FeedActivity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getRecentActivities().then(data => {
      setActivities(data);
      setLoading(false);
    });
  }, []);

  const handleLike = async (activity: FeedActivity) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActivities(prev => prev.map(act => {
      if (act.id === activity.id) {
        return {
          ...act,
          has_liked: !act.has_liked,
          likes_count: act.has_liked ? act.likes_count - 1 : act.likes_count + 1
        };
      }
      return act;
    }));
    await toggleLike(activity.id, activity.has_liked);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <AnimatedButton onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </AnimatedButton>
        <Text style={styles.headerTitle}>Comunidad</Text>
        <View style={{ width: 44 }} />
      </View>

      {loading ? (
        <View style={{ padding: 20, gap: 20 }}>
          {[1, 2].map((i) => (
            <View key={i} style={{ backgroundColor: '#1A1C23', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: '#2A2C35' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 15, gap: 10 }}>
                <Skeleton width={40} height={40} borderRadius={20} />
                <View style={{ gap: 6 }}>
                  <Skeleton width={100} height={16} />
                  <Skeleton width={140} height={12} />
                </View>
              </View>
              <Skeleton width="70%" height={24} style={{ marginBottom: 15 }} />
              <View style={{ flexDirection: 'row', gap: 20, marginBottom: 15 }}>
                <Skeleton width={80} height={40} />
                <Skeleton width={80} height={40} />
              </View>
              <Skeleton height={150} borderRadius={16} style={{ marginBottom: 15 }} />
              <Skeleton width="100%" height={40} borderRadius={10} />
            </View>
          ))}
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {activities.length === 0 ? (
            <View style={styles.emptyStateContainer}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="footsteps" size={60} color="#0055FF" />
              </View>
              <Text style={styles.emptyTitle}>Tu Feed está vacío</Text>
              <Text style={styles.emptySubtitle}>
                Completa tu primera ruta para que aparezca aquí.
              </Text>
              <AnimatedButton style={styles.emptyButton} onPress={() => router.push('/active-route')} hapticStyle={Haptics.ImpactFeedbackStyle.Medium}>
                <Ionicons name="play" size={20} color="#FFFFFF" />
                <Text style={styles.emptyButtonText}>INICIAR RUTA</Text>
              </AnimatedButton>
            </View>
          ) : (
            activities.map((activity) => (
              <View key={activity.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>TÚ</Text>
                  </View>
                  <View>
                    <Text style={styles.userName}>Tú</Text>
                    <Text style={styles.dateText}>{formatDate(activity.started_at)}</Text>
                  </View>
                </View>

                <Text style={styles.activityTitle}>
                  {activity.sport === 'cycling' ? 'Salida en bici' : 'Carrera'}
                </Text>

                <View style={styles.statsRow}>
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Distancia</Text>
                    <Text style={styles.statValue}>{(activity.distance_m / 1000).toFixed(2)} km</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Tiempo</Text>
                    <Text style={styles.statValue}>{formatTime(activity.duration_s)}</Text>
                  </View>
                </View>

                <View style={styles.mapContainer}>
                  {activity.points.length > 1 ? (
                    <Svg height="100%" width="100%" viewBox="0 0 100 100">
                      <Polyline points={generateSvgPoints(activity.points)} fill="none" stroke="#0055FF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                  ) : (
                    <Text style={styles.noMapText}>No hay mapa disponible</Text>
                  )}
                </View>

                <View style={styles.socialRow}>
                  <AnimatedButton style={styles.socialButton} onPress={() => handleLike(activity)}>
                    <Ionicons name={activity.has_liked ? "thumbs-up" : "thumbs-up-outline"} size={22} color={activity.has_liked ? "#0055FF" : "#AAAAAA"} />
                    <Text style={[styles.socialText, activity.has_liked && { color: "#0055FF" }]}>{activity.likes_count}</Text>
                  </AnimatedButton>
                  <AnimatedButton style={styles.socialButton} onPress={() => {}}>
                    <Ionicons name="chatbubble-outline" size={22} color="#AAAAAA" />
                    <Text style={styles.socialText}>0</Text>
                  </AnimatedButton>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0B10' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20 },
  backButton: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center', backgroundColor: '#1A1C23', borderRadius: 22 },
  headerTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' },
  content: { padding: 20, paddingBottom: 50, gap: 20 },
  card: { backgroundColor: '#1A1C23', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: '#2A2C35' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0, 85, 255, 0.2)', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  avatarText: { color: '#0055FF', fontWeight: 'bold', fontSize: 14 },
  userName: { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold' },
  dateText: { color: '#AAAAAA', fontSize: 12, textTransform: 'capitalize' },
  activityTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: 'bold', marginBottom: 15 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  statItem: { flex: 1 },
  statLabel: { color: '#AAAAAA', fontSize: 12, marginBottom: 3 },
  statValue: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  mapContainer: { height: 150, backgroundColor: '#12141A', borderRadius: 16, marginBottom: 15, padding: 10, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  noMapText: { color: '#555', fontSize: 12, fontStyle: 'italic' },
  socialRow: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#2A2C35', paddingTop: 15, gap: 20 },
  socialButton: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  socialText: { color: '#AAAAAA', fontSize: 14, fontWeight: 'bold' },
  emptyStateContainer: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40, paddingHorizontal: 20 },
  emptyIconCircle: { width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(0, 85, 255, 0.1)', justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  emptyTitle: { color: '#FFFFFF', fontSize: 24, fontWeight: 'bold', marginBottom: 10, textAlign: 'center' },
  emptySubtitle: { color: '#AAAAAA', fontSize: 16, textAlign: 'center', lineHeight: 24, marginBottom: 30 },
  emptyButton: { backgroundColor: '#0055FF', flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 18, paddingHorizontal: 30, borderRadius: 30 },
  emptyButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
});