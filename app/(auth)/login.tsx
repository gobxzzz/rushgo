import { Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ImageBackground, Pressable, StyleSheet, TextInput, View, ScrollView } from 'react-native';
import { Button, Input, Text } from '../../src/components/ui';
import { normalizeEmail, validateEmail } from '../../src/features/auth/validation';
import { useSessionStore } from '../../src/lib/providers/store/sessionStore';

export default function LoginScreen() {
  const router = useRouter();
  const signIn = useSessionStore((s) => s.signIn);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string | null; password?: string | null; form?: string | null }>({});

  const clear = (key: 'email' | 'password' | 'form') => setErrors((e) => (e[key] ? { ...e, [key]: null } : e));

  async function onSubmit() {
    if (loading) return;

    const emailError = validateEmail(email);
    const passwordError = password.length < 8 ? 'Mínimo 8 caracteres.' : null;

    setErrors({ email: emailError, password: passwordError, form: null });
    if (emailError || passwordError) return;

    setLoading(true);
    try {
      await signIn(normalizeEmail(email), password);
      router.replace('/home');
    } catch (error) {
      setErrors({ form: error instanceof Error ? error.message : 'No se pudo iniciar sesión.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <ImageBackground 
      source={require('../../assets/login-bg.png')} 
      style={styles.backgroundImage}
      resizeMode="cover"
    >
      {/* Capa oscura semi-transparente para que los textos se lean bien */}
      <View style={styles.overlay}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          
          <View style={styles.header}>
            <Text variant="label" color="primary" uppercase>
              RushGo
            </Text>
            <Text variant="display" uppercase style={styles.title}>
              Entra a tu{'\n'}nuevo estilo{'\n'}de vida
            </Text>
            <Text color="muted">Inicia sesión para continuar tu racha.</Text>
          </View>

          <View style={styles.form}>
            <Input
              label="Correo electrónico"
              value={email}
              onChangeText={(v) => { setEmail(v); clear('email'); }}
              error={errors.email}
              placeholder="tucorreo@ejemplo.com"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              returnKeyType="next"
            />

            <Input
              label="Contraseña"
              value={password}
              onChangeText={(v) => { setPassword(v); clear('password'); }}
              error={errors.password}
              placeholder="Tu contraseña"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={onSubmit}
            />

            {errors.form ? (
              <Text color="danger" accessibilityRole="alert">{errors.form}</Text>
            ) : null}

            <Button 
              label="Entrar a mi nuevo estilo de vida" 
              onPress={onSubmit} 
              loading={loading} 
            />
          </View>

          <View style={styles.footer}>
            <Text color="muted">¿Aún no tienes cuenta?</Text>
            <Pressable onPress={() => router.replace('/register')} accessibilityRole="link">
              <Text variant="bodyStrong" color="primary"> Crear una cuenta nueva</Text>
            </Pressable>
          </View>

        </ScrollView>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(10, 11, 16, 0.75)', // Humo oscuro
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    paddingTop: 60,
    paddingBottom: 40,
  },
  header: { marginBottom: 30 },
  title: { marginTop: 10, marginBottom: 15 },
  form: { gap: 20 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 30 },
});