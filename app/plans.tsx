import { View, Text, StyleSheet, Pressable, SafeAreaView, ScrollView, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { usePlanStore } from '../src/lib/providers/store/planStore';
import { supabase } from '../src/lib/supabase';

// 🗂️ EL CATÁLOGO MAESTRO DE PLANES
// Aquí guardamos todos los planes disponibles. La app elegirá cuáles mostrar.
const MASTER_PLANS = [
  // --- PLANES DE RUNNING ---
  { id: 'run_race_5k', sport: 'running', goal: 'race', level: 'beginner', emoji: '🏁', title: 'Tu primera carrera 5K', desc: 'Prepárate para cruzar tu primera meta en 8 semanas.' },
  { id: 'run_race_10k', sport: 'running', goal: 'race', level: 'athlete', emoji: '🏆', title: 'Rompe tu récord en 10K', desc: 'Entrenamiento avanzado para bajar de los 50 minutos.' },
  { id: 'run_weight', sport: 'running', goal: 'lose_weight', level: 'beginner', emoji: '🔥', title: 'Quema grasa corriendo', desc: 'Rutinas de cardio para perder peso sin lesionarte.' },
  { id: 'run_endurance', sport: 'running', goal: 'endurance', level: 'athlete', emoji: '🫁', title: 'Resistencia de Acero', desc: 'Aumenta tu capacidad pulmonar y corre más tiempo.' },
  { id: 'run_start', sport: 'running', goal: 'stay_fit', level: 'returning', emoji: '🥚', title: 'De cero a 5K', desc: 'El plan perfecto si llevas tiempo sin moverte.' },

  // --- PLANES DE CICLISMO ---
  { id: 'cyc_endurance', sport: 'cycling', goal: 'endurance', level: 'beginner', emoji: '🚴', title: 'Rodadas de Resistencia', desc: 'Acostumbra a tus piernas a largas distancias en bici.' },
  { id: 'cyc_race', sport: 'cycling', goal: 'race', level: 'athlete', emoji: '⚡', title: 'Ciclismo de Competencia', desc: 'Series de potencia y velocidad para competir.' },
  { id: 'cyc_weight', sport: 'cycling', goal: 'lose_weight', level: 'beginner', emoji: '⚖️', title: 'Pedaleo Quema-Grasa', desc: 'Rutas de ritmo constante para bajar de peso.' },
  { id: 'cyc_start', sport: 'cycling', goal: 'stay_fit', level: 'returning', emoji: '🌄', title: 'Descubre el Ciclismo', desc: 'Rutas suaves para reconectar con la bici.' },

  // --- PLANES HÍBRIDOS ---
  { id: 'both_start', sport: 'both', goal: 'stay_fit', level: 'beginner', emoji: '🌟', title: 'Plan Híbrido Activo', desc: 'Combina bici y running para mantenerte saludable.' }
];

export default function PlansScreen() {
  const router = useRouter();
  const setActivePlan = usePlanStore((s) => s.setActivePlan);
  const [loading, setLoading] = useState(true);
  const [recommendedPlans, setRecommendedPlans] = useState<any[]>([]);
  const [userProfile, setUserProfile] = useState({ sport: 'running', level: 'beginner', goal: 'stay_fit' });

  useEffect(() => {
    (async () => {
      // 1. Obtener el perfil del usuario
      const { data: { user } } = await supabase.auth.getUser();
      let profile = { sport: 'running', level: 'beginner', goal: 'stay_fit' };
      
      if (user) {
        const { data } = await supabase
          .from('profiles')
          .select('sport_preference, fitness_level, main_goal')
          .eq('id', user.id)
          .maybeSingle();

        if (data) {
          profile = {
            sport: data.sport_preference || 'running',
            level: data.fitness_level || 'beginner',
            goal: data.main_goal || 'stay_fit'
          };
        }
      }
      setUserProfile(profile);

      // 2. Filtrar los planes mágicamente
      let filtered = [];
      
      if (profile.sport === 'both') {
        // Si eligió AMBOS, le damos 2 planes de running y 2 de ciclismo que encajen con su objetivo/nivel
        const runs = MASTER_PLANS.filter(p => p.sport === 'running' && (p.goal === profile.goal || p.level === profile.level));
        const cycles = MASTER_PLANS.filter(p => p.sport === 'cycling' && (p.goal === profile.goal || p.level === profile.level));
        
        // Tomamos los primeros 2 de cada uno para que la lista no sea eterna
        filtered = [...runs.slice(0, 2), ...cycles.slice(0, 2)];
        
        // Si por lo que sea no hay suficientes, metemos el plan híbrido
        const hybridPlan = MASTER_PLANS.find(p => p.id === 'both_start');
        if (filtered.length < 2 && hybridPlan) filtered.push(hybridPlan);
      } else {
        // Si eligió un solo deporte, filtramos por ese deporte
        filtered = MASTER_PLANS.filter(p => p.sport === profile.sport);
        
        // Los ordenamos para que los que coincidan con el objetivo salgan primero
        filtered.sort((a, b) => {
          if (a.goal === profile.goal && b.goal !== profile.goal) return -1;
          if (b.goal === profile.goal && a.goal !== profile.goal) return 1;
          return 0;
        });
      }

      setRecommendedPlans(filtered);
      setLoading(false);
    })();
  }, []);

  const handleSelectPlan = async (id: string, title: string) => {
    await setActivePlan(id, title);
    router.push({ pathname: '/plan-detail', params: { title } });
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#0055FF" />
        <Text style={{ color: '#AAAAAA', marginTop: 15 }}>Diseñando tus planes...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Planes para ti</Text>
        <Text style={styles.subtitle}>
          Recomendados según tu objetivo de {userProfile.goal === 'race' ? 'competir' : userProfile.goal === 'lose_weight' ? 'bajar de peso' : 'mantenerte en forma'}.
        </Text>

        <View style={styles.goalsList}>
          {recommendedPlans.map((goal) => (
            <Pressable 
              key={goal.id} 
              style={styles.goalCard}
              onPress={() => handleSelectPlan(goal.id, goal.title)}
            >
              <View style={styles.emojiContainer}>
                <Text style={styles.emoji}>{goal.emoji}</Text>
              </View>
              <View style={styles.goalTextContainer}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <Text style={styles.goalTitle}>{goal.title}</Text>
                  {/* Etiqueta de deporte */}
                  <Ionicons 
                    name={goal.sport === 'running' ? 'walk' : goal.sport === 'cycling' ? 'bicycle' : 'flash'} 
                    size={14} 
                    color={goal.sport === 'running' ? '#0055FF' : goal.sport === 'cycling' ? '#FF9500' : '#34C759'} 
                  />
                </View>
                <Text style={styles.goalDesc}>{goal.desc}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#555" />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0B10' },
  header: { paddingHorizontal: 20, paddingTop: 10 },
  backButton: { width: 40, height: 40, justifyContent: 'center' },
  content: { padding: 20, paddingBottom: 50 },
  title: { color: '#FFFFFF', fontSize: 32, fontWeight: 'bold', textAlign: 'center', marginBottom: 10 },
  subtitle: { color: '#AAAAAA', fontSize: 16, textAlign: 'center', marginBottom: 30, lineHeight: 22 },
  goalsList: { gap: 12 },
  goalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1C23',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2A2C35',
  },
  emojiContainer: {
    width: 50,
    height: 50,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  emoji: { fontSize: 24 },
  goalTextContainer: { flex: 1 },
  goalTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold', marginBottom: 4 },
  goalDesc: { color: '#AAAAAA', fontSize: 13, lineHeight: 18 },
});