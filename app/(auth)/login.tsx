import { View, Text, TextInput, Pressable } from 'react-native';
import { useRouter } from 'expo-router';

export default function LoginScreen() {
  const router = useRouter();
  return (
    <View style={{ flex: 1, backgroundColor: '#0A0B10', justifyContent: 'center', padding: 20 }}>
      <Text style={{ color: '#FFF', fontSize: 32, fontWeight: 'bold', marginBottom: 20 }}>RushGo Login</Text>
      <TextInput 
        placeholder="Correo" 
        placeholderTextColor="#666"
        style={{ backgroundColor: '#1A1C23', color: '#FFF', padding: 15, borderRadius: 10, marginBottom: 10 }} 
      />
      <Pressable style={{ backgroundColor: '#0055FF', padding: 15, borderRadius: 10, alignItems: 'center' }}>
        <Text style={{ color: '#FFF', fontWeight: 'bold' }}>Entrar</Text>
      </Pressable>
    </View>
  );
}