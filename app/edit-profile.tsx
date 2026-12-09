import { View, Text, StyleSheet, Pressable, TextInput, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context'; // <-- NUEVO IMPORT
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../src/lib/supabase';

export default function EditProfileScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from('profiles')
        .select('display_name, username')
        .eq('id', user.id)
        .maybeSingle();

      if (data) {
        setDisplayName(data.display_name || '');
        setUsername(data.username || '');
      }
      setLoading(false);
    })();
  }, []);

  const handleSave = async () => {
    if (!displayName.trim() || !username.trim()) {
      Alert.alert('Error', 'El nombre y el usuario no pueden estar vacíos.');
      return;
    }

    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase
      .from('profiles')
      .upsert({
        id: user.id,
        display_name: displayName.trim(),
        username: username.trim().toLowerCase(),
      });

    setSaving(false);

    if (error) {
      if (error.code === '23505') {
        Alert.alert('Usuario ocupado', 'Ese nombre de usuario ya está en uso. Prueba con otro.');
      } else {
        Alert.alert('Error', 'No pudimos guardar los cambios: ' + error.message);
      }
    } else {
      Alert.alert('¡Guardado!', 'Tu perfil se ha actualizado correctamente.');
      router.back();
    }
  };

  if (loading) return null;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton} hitSlop={10}>
          <Ionicons name="close" size={24} color="#FFFFFF" />
        </Pressable>
        <Text style={styles.headerTitle}>Editar Perfil</Text>
        <Pressable onPress={handleSave} disabled={saving}>
          <Text style={[styles.saveText, saving && { opacity: 0.5 }]}>Guardar</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.sectionTitle}>Información personal</Text>
        
        <Text style={styles.label}>Nombre a mostrar</Text>
        <TextInput
          style={styles.input}
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="Ej. Usuario RushGo"
          placeholderTextColor="#666"
        />

        <Text style={styles.label}>Nombre de usuario (@)</Text>
        <TextInput
          style={styles.input}
          value={username}
          onChangeText={setUsername}
          placeholder="Ej. rushgo_runner"
          placeholderTextColor="#666"
          autoCapitalize="none"
          autoCorrect={false}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0B10' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20 },
  backButton: { padding: 5 },
  headerTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' },
  saveText: { color: '#0055FF', fontSize: 16, fontWeight: 'bold' },
  content: { padding: 20 },
  sectionTitle: { color: '#AAAAAA', fontSize: 14, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 15, marginTop: 10 },
  label: { color: '#FFFFFF', fontSize: 14, fontWeight: '600', marginBottom: 8, marginTop: 15 },
  input: { backgroundColor: '#1A1C23', color: '#FFFFFF', fontSize: 16, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#2A2C35' },
});