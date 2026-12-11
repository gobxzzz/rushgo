import { View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';

export default function Index() {
  const router = useRouter();
  return (
    <View style={{ flex: 1, backgroundColor: '#0A0B10', justifyContent: 'center', alignItems: 'center' }}>
      <Text style={{ color: '#FFF', fontSize: 24, marginBottom: 20 }}>RushGo (Prueba)</Text>
      <Pressable 
        onPress={() => router.push('/(auth)/login')} 
        style={{ backgroundColor: '#0055FF', padding: 15, borderRadius: 10 }}
      >
        <Text style={{ color: '#FFF', fontWeight: 'bold' }}>Ir al Login</Text>
      </Pressable>
    </View>
  );
}