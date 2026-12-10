import { useState } from 'react';
import { View, Text, StyleSheet, Pressable, SafeAreaView, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../src/lib/supabase';
import { AnimatedButton } from '../src/components/ui/AnimatedButton';
import * as Haptics from 'expo-haptics';

export default function PreferencesScreen() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);

  // Respuestas del usuario
  const [sport, setSport] = useState<string | null>(null);
  const [level, setLevel] = useState<string | null>(null);
  const [goal, setGoal] = useState<string | null>(null);

  const handleNext = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (step < 3) setStep(step + 1);
  };

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (step > 1) setStep(step - 1);
  };

  const handleFinish = async () => {
    if (saving) return;
    setSaving(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase.from('profiles').update({
        sport_preference: sport,
        fitness_level: level,
        main_goal: goal,
      }).eq('id', user.id);
    }

    router.replace('/home');
  };

  return (
    <SafeAreaView style={styles.container}>
      
      {/* Cabecera con progreso */}
      <View style={styles.header}>
        {step > 1 ? (
          <Pressable onPress={handleBack} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </Pressable>
        ) : <View style={{ width: 24 }} />}
        
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${(step / 3) * 100}%` }]} />
        </View>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        {/* 🏃 PASO 1: DEPORTE */}
        {step === 1 && (
          <View style={styles.stepContainer}>
            <Text style={styles.title}>¿Cuál es tu deporte principal?</Text>
            <Text style={styles.subtitle}>Elige cómo te gusta moverte.</Text>

            <View style={styles.options}>
              <Pressable style={[styles.card, sport === 'running' && styles.cardSelected]} onPress={() => setSport('running')}>
                <Ionicons name="walk" size={40} color={sport === 'running' ? '#0055FF' : '#AAAAAA'} />
                <Text style={[styles.cardText, sport === 'running' && styles.textSelected]}>Running</Text>
              </Pressable>
              
              <Pressable style={[styles.card, sport === 'cycling' && styles.cardSelectedOrange]} onPress={() => setSport('cycling')}>
                <Ionicons name="bicycle" size={40} color={sport === 'cycling' ? '#FF9500' : '#AAAAAA'} />
                <Text style={[styles.cardText, sport === 'cycling' && { color: '#FF9500' }]}>Ciclismo</Text>
              </Pressable>
              
              <Pressable style={[styles.card, sport === 'both' && styles.cardSelectedGreen]} onPress={() => setSport('both')}>
                <Ionicons name="flash" size={40} color={sport === 'both' ? '#34C759' : '#AAAAAA'} />
                <Text style={[styles.cardText, sport === 'both' && { color: '#34C759' }]}>Ambos</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* 💪 PASO 2: NIVEL FÍSICO */}
        {step === 2 && (
          <View style={styles.stepContainer}>
            <Text style={styles.title}>¿Cómo está tu forma física?</Text>
            <Text style={styles.subtitle}>Sé honesto, esto nos ayuda a no exigirte de más.</Text>

            <View style={styles.listOptions}>
              <Pressable style={[styles.listCard, level === 'returning' && styles.listCardSelected]} onPress={() => setLevel('returning')}>
                <View style={styles.iconCircle}><Ionicons name="bed-outline" size={24} color={level === 'returning' ? '#0055FF' : '#AAAAAA'} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listTitle}>Llevo tiempo sin entrenar</Text>
                  <Text style={styles.listDesc}>Voy a empezar desde cero o retomar después de una pausa.</Text>
                </View>
              </Pressable>

              <Pressable style={[styles.listCard, level === 'beginner' && styles.listCardSelected]} onPress={() => setLevel('beginner')}>
                <View style={styles.iconCircle}><Ionicons name="leaf-outline" size={24} color={level === 'beginner' ? '#0055FF' : '#AAAAAA'} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listTitle}>Entreno desde hace poco</Text>
                  <Text style={styles.listDesc}>Llevo unas semanas o meses intentándolo.</Text>
                </View>
              </Pressable>

              <Pressable style={[styles.listCard, level === 'athlete' && styles.listCardSelected]} onPress={() => setLevel('athlete')}>
                <View style={styles.iconCircle}><Ionicons name="barbell-outline" size={24} color={level === 'athlete' ? '#0055FF' : '#AAAAAA'} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listTitle}>Entreno regularmente</Text>
                  <Text style={styles.listDesc}>Tengo una rutina establecida y buen estado físico.</Text>
                </View>
              </Pressable>
            </View>
          </View>
        )}

        {/* 🎯 PASO 3: OBJETIVO */}
        {step === 3 && (
          <View style={styles.stepContainer}>
            <Text style={styles.title}>¿Cuál es tu gran objetivo?</Text>
            <Text style={styles.subtitle}>Hacia dónde quieres ir.</Text>

            <View style={styles.listOptions}>
              <Pressable style={[styles.listCard, goal === 'lose_weight' && styles.listCardSelected]} onPress={() => setGoal('lose_weight')}>
                <Text style={{ fontSize: 24, marginRight: 15 }}>⚖️</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listTitle}>Perder peso / Ponerme en forma</Text>
                </View>
              </Pressable>

              <Pressable style={[styles.listCard, goal === 'endurance' && styles.listCardSelected]} onPress={() => setGoal('endurance')}>
                <Text style={{ fontSize: 24, marginRight: 15 }}>🫁</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listTitle}>Mejorar mi resistencia</Text>
                </View>
              </Pressable>

              <Pressable style={[styles.listCard, goal === 'race' && styles.listCardSelected]} onPress={() => setGoal('race')}>
                <Text style={{ fontSize: 24, marginRight: 15 }}>🏁</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listTitle}>Prepararme para una carrera</Text>
                </View>
              </Pressable>

              <Pressable style={[styles.listCard, goal === 'stay_fit' && styles.listCardSelected]} onPress={() => setGoal('stay_fit')}>
                <Text style={{ fontSize: 24, marginRight: 15 }}>❤️</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listTitle}>Mantenerme activo y saludable</Text>
                </View>
              </Pressable>
            </View>
          </View>
        )}

      </ScrollView>

      {/* Botón inferior dinámico */}
      <View style={styles.footer}>
        {step < 3 ? (
          <AnimatedButton 
            style={[styles.nextButton, ((step === 1 && !sport) || (step === 2 && !level)) && styles.buttonDisabled]} 
            onPress={handleNext}
            disabled={(step === 1 && !sport) || (step === 2 && !level)}
          >
            <Text style={styles.nextButtonText}>SIGUIENTE</Text>
            <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
          </AnimatedButton>
        ) : (
          <AnimatedButton 
            style={[styles.nextButton, { backgroundColor: '#34C759', shadowColor: '#34C759' }, !goal && styles.buttonDisabled]} 
            onPress={handleFinish}
            disabled={!goal || saving}
            hapticStyle={Haptics.ImpactFeedbackStyle.Heavy}
          >
            <Text style={styles.nextButtonText}>{saving ? 'GUARDANDO...' : '¡COMENZAR A ENTRENAR!'}</Text>
            <Ionicons name="checkmark" size={20} color="#FFFFFF" />
          </AnimatedButton>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0B10' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 20, paddingBottom: 10 },
  backButton: { padding: 5 },
  progressBar: { flex: 1, height: 6, backgroundColor: '#1A1C23', borderRadius: 3, marginHorizontal: 20, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#0055FF', borderRadius: 3 },
  
  content: { padding: 24, flexGrow: 1, justifyContent: 'center' },
  stepContainer: { flex: 1, justifyContent: 'center' },
  title: { color: '#FFFFFF', fontSize: 28, fontWeight: '900', marginBottom: 10, letterSpacing: -0.5, textAlign: 'center' },
  subtitle: { color: '#AAAAAA', fontSize: 16, textAlign: 'center', marginBottom: 40 },

  // Opciones horizontales (Paso 1)
  options: { flexDirection: 'row', gap: 12, justifyContent: 'center' },
  card: { flex: 1, backgroundColor: '#1A1C23', padding: 20, borderRadius: 20, alignItems: 'center', borderWidth: 2, borderColor: '#2A2C35', gap: 10 },
  cardSelected: { borderColor: '#0055FF', backgroundColor: 'rgba(0, 85, 255, 0.1)' },
  cardSelectedOrange: { borderColor: '#FF9500', backgroundColor: 'rgba(255, 149, 0, 0.1)' },
  cardSelectedGreen: { borderColor: '#34C759', backgroundColor: 'rgba(52, 199, 89, 0.1)' },
  cardText: { color: '#AAAAAA', fontSize: 16, fontWeight: 'bold' },
  textSelected: { color: '#0055FF' },

  // Opciones verticales (Pasos 2 y 3)
  listOptions: { gap: 15 },
  listCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1A1C23', padding: 20, borderRadius: 20, borderWidth: 2, borderColor: '#2A2C35' },
  listCardSelected: { borderColor: '#0055FF', backgroundColor: 'rgba(0, 85, 255, 0.1)' },
  iconCircle: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#2A2C35', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  listTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: 'bold', marginBottom: 4 },
  listDesc: { color: '#AAAAAA', fontSize: 13, lineHeight: 18 },

  footer: { padding: 24, paddingBottom: 30 },
  nextButton: { backgroundColor: '#0055FF', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, padding: 20, borderRadius: 20, shadowColor: '#0055FF', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 10, elevation: 8 },
  buttonDisabled: { backgroundColor: '#2A2C35', shadowOpacity: 0, elevation: 0 },
  nextButtonText: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold', letterSpacing: 1 },
});