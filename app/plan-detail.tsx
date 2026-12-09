import { View, Text, StyleSheet, Pressable, SafeAreaView, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function PlanDetailScreen() {
  const router = useRouter();
  const { title } = useLocalSearchParams();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </Pressable>
        <Text style={styles.headerTitle}>{title || 'Mi Plan'}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.weekCard}>
          <View style={styles.weekHeader}>
            <Text style={styles.weekTitle}>10 feb - 16 feb</Text>
            <View style={styles.badge}><Text style={styles.badgeText}>SEMANA 1</Text></View>
          </View>
          <Text style={styles.weekTotal}>Total: 15.5 km</Text>

          <View style={styles.daysList}>
            <View style={styles.dayRow}>
              <Text style={styles.dayName}>LUN</Text>
              <View style={styles.restBox}><Text style={styles.restText}>Descanso</Text></View>
            </View>
            <View style={styles.dayRow}>
              <Text style={styles.dayName}>MAR</Text>
              <View style={[styles.workoutBox, { borderLeftColor: '#FFD700' }]}>
                <Text style={styles.workoutTitle}>Carrera suave</Text>
                <Text style={styles.workoutDesc}>5 km • 30 min</Text>
              </View>
            </View>
            <View style={styles.dayRow}>
              <Text style={styles.dayName}>MIÉ</Text>
              <View style={[styles.workoutBox, { borderLeftColor: '#0055FF' }]}>
                <Text style={styles.workoutTitle}>Entrenamiento de fuerza</Text>
                <Text style={styles.workoutDesc}>40 min</Text>
              </View>
            </View>
            <View style={styles.dayRow}>
              <Text style={styles.dayName}>JUE</Text>
              <View style={styles.restBox}><Text style={styles.restText}>Descanso</Text></View>
            </View>
            <View style={styles.dayRow}>
              <Text style={styles.dayName}>VIE</Text>
              <View style={[styles.workoutBox, { borderLeftColor: '#34C759' }]}>
                <Text style={styles.workoutTitle}>Carrera rápida</Text>
                <Text style={styles.workoutDesc}>3 km • Ritmo alto</Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0B10' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20 },
  backButton: { padding: 5 },
  headerTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' },
  content: { padding: 20 },
  weekCard: { backgroundColor: '#1A1C23', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#2A2C35' },
  weekHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 5 },
  weekTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  badge: { backgroundColor: '#0055FF', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  badgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: 'bold' },
  weekTotal: { color: '#AAAAAA', fontSize: 14, marginBottom: 20 },
  daysList: { gap: 12 },
  dayRow: { flexDirection: 'row', alignItems: 'center' },
  dayName: { color: '#AAAAAA', width: 40, fontWeight: 'bold', fontSize: 12 },
  restBox: { flex: 1, paddingVertical: 15, paddingHorizontal: 10 },
  restText: { color: '#555', fontStyle: 'italic', fontSize: 14 },
  workoutBox: { flex: 1, backgroundColor: '#12141A', padding: 15, borderRadius: 12, borderLeftWidth: 4 },
  workoutTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold', marginBottom: 4 },
  workoutDesc: { color: '#AAAAAA', fontSize: 13 },
});