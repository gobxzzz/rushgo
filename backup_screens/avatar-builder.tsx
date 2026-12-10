import { View, Text, StyleSheet, Pressable, SafeAreaView, ScrollView, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../src/lib/supabase';
import { SportsAvatar, AvatarConfig } from '../src/components/ui/SportsAvatar';
import { AnimatedButton } from '../src/components/ui/AnimatedButton';

// Paletas de colores
const SKIN_TONES = ['#FFE0BD', '#F5CBA7', '#E0AC69', '#C68642', '#8D5524', '#5C3A21'];
const HAIR_COLORS = ['#2C1B18', '#4B3621', '#A0522D', '#D2B48C', '#FFD700', '#FF4500'];
const OUTFIT_COLORS = ['#0055FF', '#FF3B30', '#34C759', '#FF9500', '#AF52DE', '#000000'];
const OUTFITS: ('running' | 'cycling' | 'hoodie')[] = ['running', 'cycling', 'hoodie'];
const ACCESSORIES: ('none' | 'helmet' | 'cap' | 'glasses')[] = ['none', 'helmet', 'cap', 'glasses'];
const HAIR_STYLES: ('short' | 'long' | 'bun' | 'afro' | 'bald')[] = ['short', 'long', 'bun', 'afro', 'bald'];

export default function AvatarBuilderScreen() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  
  const [config, setConfig] = useState<AvatarConfig>({
    skin: '#F5CBA7',
    hairColor: '#2C1B18',
    hairStyle: 'short',
    outfit: 'running',
    outfitColor: '#0055FF',
    accessory: 'none',
  });

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase.from('profiles').select('avatar_config').eq('id', user.id).maybeSingle();
        if (data?.avatar_config) setConfig(data.avatar_config as AvatarConfig);
      }
      setLoading(false);
    })();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase.from('profiles').update({ avatar_config: config }).eq('id', user.id);
    }
    setSaving(false);
    router.back();
  };

  if (loading) return <SafeAreaView style={[styles.container, {justifyContent:'center'}]}><ActivityIndicator color="#0055FF" size="large"/></SafeAreaView>;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconButton}>
          <Ionicons name="close" size={24} color="#FFF" />
        </Pressable>
        <Text style={styles.headerTitle}>Creador de Atleta</Text>
        <Pressable onPress={handleSave} disabled={saving}>
          <Text style={styles.saveText}>{saving ? '...' : 'Guardar'}</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Preview del Avatar */}
        <View style={styles.previewContainer}>
          <View style={[styles.previewCircle, { borderColor: config.outfitColor }]}>
            <SportsAvatar config={config} size={220} />
          </View>
        </View>

        {/* SECCIÓN: Ropa y Colores */}
        <Text style={styles.sectionTitle}>Ropa</Text>
        <View style={styles.row}>
          {OUTFITS.map(o => (
            <Pressable key={o} style={[styles.optionBtn, config.outfit === o && styles.optionActive]} onPress={() => setConfig({ ...config, outfit: o })}>
              <Text style={[styles.optionText, config.outfit === o && { color: '#FFF' }]}>
                {o === 'running' ? 'Running' : o === 'cycling' ? 'Ciclismo' : 'Sudadera'}
              </Text>
            </Pressable>
          ))}
        </View>
        
        <View style={styles.colorRow}>
          {OUTFIT_COLORS.map(c => (
            <Pressable key={c} style={[styles.colorCircle, { backgroundColor: c }, config.outfitColor === c && styles.colorActive]} onPress={() => setConfig({ ...config, outfitColor: c })} />
          ))}
        </View>

        {/* SECCIÓN: Piel */}
        <Text style={styles.sectionTitle}>Tono de piel</Text>
        <View style={styles.colorRow}>
          {SKIN_TONES.map(s => (
            <Pressable key={s} style={[styles.colorCircle, { backgroundColor: s }, config.skin === s && styles.colorActive]} onPress={() => setConfig({ ...config, skin: s })} />
          ))}
        </View>

        {/* SECCIÓN: Pelo */}
        <Text style={styles.sectionTitle}>Peinado</Text>
        <View style={styles.row}>
          {HAIR_STYLES.map(h => (
            <Pressable key={h} style={[styles.optionBtn, config.hairStyle === h && styles.optionActive]} onPress={() => setConfig({ ...config, hairStyle: h })}>
              <Text style={[styles.optionText, config.hairStyle === h && { color: '#FFF' }]}>
                {h === 'short' ? 'Corto' : h === 'long' ? 'Largo' : h === 'bun' ? 'Moño' : h === 'afro' ? 'Afro' : 'Calvo'}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Color de pelo</Text>
        <View style={styles.colorRow}>
          {HAIR_COLORS.map(c => (
            <Pressable key={c} style={[styles.colorCircle, { backgroundColor: c }, config.hairColor === c && styles.colorActive]} onPress={() => setConfig({ ...config, hairColor: c })} />
          ))}
        </View>

        {/* SECCIÓN: Accesorios */}
        <Text style={styles.sectionTitle}>Accesorios</Text>
        <View style={styles.row}>
          {ACCESSORIES.map(a => (
            <Pressable key={a} style={[styles.optionBtn, config.accessory === a && styles.optionActive]} onPress={() => setConfig({ ...config, accessory: a })}>
              <Text style={[styles.optionText, config.accessory === a && { color: '#FFF' }]}>
                {a === 'none' ? 'Ninguno' : a === 'helmet' ? 'Casco' : a === 'cap' ? 'Gorra' : 'Gafas'}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0B10' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20 },
  headerTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' },
  iconButton: { padding: 5 },
  saveText: { color: '#0055FF', fontSize: 16, fontWeight: 'bold' },
  content: { padding: 20 },
  
  previewContainer: { alignItems: 'center', marginVertical: 10 },
  previewCircle: { 
    width: 240, height: 240, borderRadius: 120, 
    backgroundColor: '#1A1C23', borderWidth: 4,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#0055FF', shadowOpacity: 0.3, shadowRadius: 20, elevation: 10
  },

  sectionTitle: { color: '#AAAAAA', fontSize: 14, fontWeight: 'bold', textTransform: 'uppercase', marginBottom: 10, marginTop: 25 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  colorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 10 },
  
  optionBtn: { 
    backgroundColor: '#1A1C23', paddingVertical: 10, paddingHorizontal: 16, 
    borderRadius: 20, borderWidth: 1, borderColor: '#2A2C35' 
  },
  optionActive: { backgroundColor: '#0055FF', borderColor: '#0055FF' },
  optionText: { color: '#AAAAAA', fontSize: 14, fontWeight: '600' },

  colorCircle: { width: 44, height: 44, borderRadius: 22, borderWidth: 3, borderColor: 'transparent' },
  colorActive: { borderColor: '#FFFFFF' },
});