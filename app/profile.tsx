import { View, Text, StyleSheet, Pressable, ScrollView, ImageBackground, ActivityIndicator, Image, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { decode } from 'base64-arraybuffer';
import { useSessionStore } from '../src/lib/providers/store/sessionStore';
import { supabase } from '../src/lib/supabase';
import { SportsAvatar, AvatarConfig } from '../src/components/ui/SportsAvatar';
import { AnimatedButton } from '../src/components/ui/AnimatedButton';

export default function ProfileScreen() {
  const router = useRouter();
  const clearSession = useSessionStore((s) => s.clearSession);

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [displayName, setDisplayName] = useState('Atleta');
  const [username, setUsername] = useState('@atleta');
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const fetchProfile = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabase
      .from('profiles')
      .select('display_name, username, avatar_config, avatar_url')
      .eq('id', user.id)
      .maybeSingle();

    if (data) {
      setDisplayName(data.display_name || 'Atleta RushGo');
      setUsername(data.username ? `@${data.username}` : '@atleta');
      if (data.avatar_config) setAvatarConfig(data.avatar_config as AvatarConfig);
      if (data.avatar_url) setAvatarUrl(data.avatar_url);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso denegado', 'Necesitamos permiso para acceder a tu galería.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!result.canceled) {
      uploadImage(result.assets[0].uri);
    }
  };

  const uploadImage = async (uri: string) => {
    setUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No hay usuario autenticado');

      // Forzamos el nombre a .jpeg para que el navegador y la app lo lean bien
      const fileName = `${user.id}-${Date.now()}.jpeg`;

      // 1. Leer la imagen como Base64
      const base64 = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // 2. Convertir Base64 a ArrayBuffer (El método infalible)
      const arrayBuffer = decode(base64);

      // 3. Subir a Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, arrayBuffer, { 
          contentType: 'image/jpeg',
          upsert: true 
        });

      if (uploadError) throw uploadError;

      // 4. Obtener la URL pública y guardarla en el perfil
      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(fileName);
      
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', user.id);
      
      if (profileError) throw profileError;

      setAvatarUrl(publicUrl);
      Alert.alert('¡Éxito!', 'Tu foto de perfil ha sido actualizada.');
      
    } catch (error: any) {
      console.error('Error detallado:', error);
      Alert.alert('Error al subir la foto', error.message || 'Revisa tu conexión a internet.');
    } finally {
      setUploading(false);
    }
  };

  const handleLogout = () => {
    clearSession();
    router.replace('/login');
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#0055FF" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <AnimatedButton onPress={() => router.back()} style={styles.iconButton}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </AnimatedButton>
        <AnimatedButton style={styles.iconButton} onPress={pickImage}>
          <Ionicons name="camera" size={24} color="#FFFFFF" />
        </AnimatedButton>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <ImageBackground source={require('../assets/login-bg.png')} style={styles.coverImage}>
          <View style={styles.coverOverlay} />
        </ImageBackground>

        <View style={styles.avatarWrapper}>
          <View style={styles.avatarBorder}>
            <Pressable style={styles.avatarInner} onPress={pickImage}>
              {uploading ? (
                <ActivityIndicator color="#0055FF" />
              ) : avatarUrl ? (
                // key={avatarUrl} fuerza a React a recargar la imagen si cambia la URL
                <Image 
                  key={avatarUrl}
                  source={{ uri: avatarUrl }} 
                  style={{ width: 120, height: 120 }} 
                />
              ) : avatarConfig ? (
                <SportsAvatar config={avatarConfig} size={110} />
              ) : (
                <Ionicons name="person" size={60} color="#0055FF" />
              )}
            </Pressable>
          </View>
        </View>

        <View style={styles.userInfo}>
          <Text style={styles.displayName}>{displayName}</Text>
          <Text style={styles.username}>{username}</Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>0.0</Text>
            <Text style={styles.statLabel}>Kilómetros</Text>
          </View>
          <View style={styles.verticalDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>0</Text>
            <Text style={styles.statLabel}>Rutas</Text>
          </View>
          <View style={styles.verticalDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>0</Text>
            <Text style={styles.statLabel}>Racha</Text>
          </View>
        </View>

        <View style={styles.actionButtonsRow}>
          <AnimatedButton style={styles.primaryPillButton} onPress={() => router.push('/avatar-builder')}>
            <Text style={styles.primaryPillText}>Editar Avatar</Text>
          </AnimatedButton>
          <AnimatedButton style={styles.secondaryPillButton} onPress={() => router.push('/edit-profile')}>
            <Ionicons name="pencil" size={20} color="#FFFFFF" />
          </AnimatedButton>
        </View>

        <View style={styles.menuContainer}>
          <AnimatedButton style={styles.logoutMenuItem} onPress={handleLogout}>
            <View style={[styles.menuIconBox, { backgroundColor: 'rgba(255, 59, 48, 0.1)' }]}>
              <Ionicons name="log-out" size={20} color="#FF3B30" />
            </View>
            <Text style={[styles.menuText, { color: '#FF3B30' }]}>Cerrar Sesión</Text>
          </AnimatedButton>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0B10' },
  header: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 10, position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10 },
  iconButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  coverImage: { width: '100%', height: 180 },
  coverOverlay: { flex: 1, backgroundColor: 'rgba(10, 11, 16, 0.4)' },
  avatarWrapper: { alignItems: 'center', marginTop: -60, marginBottom: 10 },
  avatarBorder: { padding: 5, borderRadius: 65, backgroundColor: '#0A0B10' },
  avatarInner: { width: 120, height: 120, borderRadius: 60, backgroundColor: '#1A1C23', borderWidth: 3, borderColor: '#0055FF', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  userInfo: { alignItems: 'center', marginBottom: 25 },
  displayName: { color: '#FFFFFF', fontSize: 24, fontWeight: 'bold' },
  username: { color: '#AAAAAA', fontSize: 15, marginTop: 2 },
  statsRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginBottom: 30 },
  statItem: { alignItems: 'center', paddingHorizontal: 25 },
  statNumber: { color: '#FFFFFF', fontSize: 22, fontWeight: 'bold', marginBottom: 4 },
  statLabel: { color: '#AAAAAA', fontSize: 13, fontWeight: '600' },
  verticalDivider: { width: 1, height: 30, backgroundColor: '#2A2C35' },
  actionButtonsRow: { flexDirection: 'row', justifyContent: 'center', gap: 10, paddingHorizontal: 20, marginBottom: 40 },
  primaryPillButton: { flex: 1, backgroundColor: '#FFFFFF', paddingVertical: 12, borderRadius: 25, alignItems: 'center' },
  primaryPillText: { color: '#000000', fontSize: 16, fontWeight: 'bold' },
  secondaryPillButton: { width: 50, backgroundColor: '#1A1C23', paddingVertical: 12, borderRadius: 25, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#2A2C35' },
  menuContainer: { paddingHorizontal: 20, paddingBottom: 40 },
  logoutMenuItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255, 59, 48, 0.05)', padding: 15, borderRadius: 16, marginTop: 10, borderWidth: 1, borderColor: 'rgba(255, 59, 48, 0.2)' },
  menuIconBox: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#1A1C23', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  menuText: { color: '#FFFFFF', fontSize: 16, flex: 1, fontWeight: '500' },
});