import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ImageBackground, Pressable, StyleSheet, TextInput, View, ScrollView } from 'react-native';
import { Button, Input, Text } from '../../src/components/ui';
import { isUsernameAvailable } from '../../src/features/auth/authService';
import {
  normalizeEmail, sanitizeUsernameInput, validateDisplayName, validateEmail,
  validatePassword, validateUsername,
} from '../../src/features/auth/validation';
import { useSessionStore } from '../../src/lib/providers/store/sessionStore';
import { colors, spacing } from '../../src/theme/theme';

interface Errors {
  displayName?: string | null; username?: string | null; email?: string | null;
  password?: string | null; consent?: string | null; form?: string | null;
}

export default function RegisterScreen() {
  const router = useRouter();
  const signUp = useSessionStore((s) => s.signUp);

  const usernameRef = useRef<any>(null);
  const emailRef = useRef<any>(null);
  const passwordRef = useRef<any>(null);

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);

  const clear = (key: keyof Errors) => setErrors((e) => (e[key] ? { ...e, [key]: null } : e));

  async function checkUsername() {
    const formatError = validateUsername(username);
    if (formatError) { setErrors((e) => ({ ...e, username: formatError })); return; }
    const available = await isUsernameAvailable(username);
    if (available === false) setErrors((e) => ({ ...e, username: 'Ese nombre de usuario ya está en uso' }));
  }

  async function onSubmit() {
    if (loading) return;
    const next: Errors = {
      displayName: validateDisplayName(displayName), username: validateUsername(username),
      email: validateEmail(email), password: validatePassword(password),
      consent: accepted ? null : 'Debes aceptar para crear tu cuenta', form: null,
    };
    setErrors(next);
    if (next.displayName || next.username || next.email || next.password || next.consent) return;

    setLoading(true);
    try {
      await signUp({ displayName: displayName.trim(), username, email: normalizeEmail(email), password });
      router.replace('/preferences');
    } catch (error) {
      setErrors({ form: error instanceof Error ? error.message : 'No se pudo crear la cuenta.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <ImageBackground source={require('../../assets/login-bg.png')} style={styles.backgroundImage} resizeMode="cover">
      <View style={styles.overlay}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          
          <View style={styles.header}>
            <Text variant="label" color="primary" uppercase>RushGo</Text>
            <Text variant="display" uppercase style={styles.title}>Empieza tu racha hoy</Text>
            <Text color="muted">Crea tu cuenta en menos de un minuto.</Text>
          </View>

          <View style={styles.form}>
            <Input label="Nombre a mostrar" value={displayName} onChangeText={(v) => { setDisplayName(v); clear('displayName'); }} error={errors.displayName} placeholder="Cómo quieres que te vean" returnKeyType="next" onSubmitEditing={() => usernameRef.current?.focus()} />
            <Input ref={usernameRef} label="Nombre de usuario" value={username} onChangeText={(v) => { setUsername(sanitizeUsernameInput(v)); clear('username'); }} onBlur={checkUsername} error={errors.username} placeholder="tu_usuario" autoCapitalize="none" returnKeyType="next" onSubmitEditing={() => emailRef.current?.focus()} />
            <Input ref={emailRef} label="Correo electrónico" value={email} onChangeText={(v) => { setEmail(v); clear('email'); }} error={errors.email} placeholder="tucorreo@ejemplo.com" keyboardType="email-address" autoCapitalize="none" returnKeyType="next" onSubmitEditing={() => passwordRef.current?.focus()} />
            <Input ref={passwordRef} label="Contraseña" value={password} onChangeText={(v) => { setPassword(v); clear('password'); }} error={errors.password} placeholder="Crea una contraseña" secureTextEntry returnKeyType="done" />

            <View>
              <Pressable onPress={() => { setAccepted((a) => !a); clear('consent'); }} style={styles.consentRow}>
                <Ionicons name={accepted ? 'checkbox' : 'square-outline'} size={26} color={accepted ? colors.accent : colors.textMuted} />
                <Text style={styles.consentText}>Acepto el aviso de privacidad y los términos de uso.</Text>
              </Pressable>
              {errors.consent && <Text variant="caption" color="danger">{errors.consent}</Text>}
            </View>

            {errors.form && <Text color="danger" accessibilityRole="alert">{errors.form}</Text>}

            <Button label="Crear mi cuenta" onPress={onSubmit} loading={loading} />
          </View>

          <View style={styles.footer}>
            <Text color="muted">¿Ya tienes cuenta?</Text>
            <Pressable onPress={() => router.replace('/login')} accessibilityRole="link">
              <Text variant="bodyStrong" color="primary"> Entra aquí</Text>
            </Pressable>
          </View>

        </ScrollView>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  backgroundImage: { flex: 1, width: '100%', height: '100%' },
  overlay: { flex: 1, backgroundColor: 'rgba(10, 11, 16, 0.80)' }, // Humo un poco más oscuro
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: 24, paddingTop: 60, paddingBottom: 40 },
  header: { marginBottom: 30 },
  title: { marginTop: 10, marginBottom: 15 },
  form: { gap: spacing.lg },
  consentRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 44 },
  consentText: { flex: 1, color: '#FFFFFF' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 30 },
});