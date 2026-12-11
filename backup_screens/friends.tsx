import { View, Text, StyleSheet, Pressable, SafeAreaView, TextInput, ScrollView, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { searchUsers, sendFriendRequest, getPendingRequests, acceptRequest, FriendProfile } from '../src/features/social/friendService';

export default function FriendsScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<FriendProfile[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    const data = await getPendingRequests();
    setRequests(data);
  };

  const handleSearch = async (text: string) => {
    setQuery(text);
    if (text.length < 2) { setResults([]); return; }
    setLoading(true);
    const users = await searchUsers(text);
    setResults(users);
    setLoading(false);
  };

  const handleAdd = async (id: string) => {
    await sendFriendRequest(id);
    setResults(prev => prev.filter(u => u.id !== id));
  };

  const handleAccept = async (id: string) => {
    await acceptRequest(id);
    loadRequests();
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </Pressable>
        <Text style={styles.headerTitle}>Amigos</Text>
        <Pressable onPress={() => router.push('/friends-map')} style={styles.backButton}>
          <Ionicons name="map" size={24} color="#0055FF" />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Buscador */}
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#AAAAAA" style={styles.searchIcon} />
          <TextInput
            style={styles.input}
            placeholder="Buscar por @usuario..."
            placeholderTextColor="#666"
            value={query}
            onChangeText={handleSearch}
            autoCapitalize="none"
          />
        </View>

        {/* Resultados de búsqueda */}
        {loading && <ActivityIndicator color="#0055FF" style={{ marginTop: 20 }} />}
        {!loading && results.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Resultados</Text>
            {results.map(user => (
              <View key={user.id} style={styles.userRow}>
                <Text style={styles.emoji}>{user.avatar_emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{user.display_name}</Text>
                  <Text style={styles.username}>@{user.username}</Text>
                </View>
                <Pressable style={styles.addButton} onPress={() => handleAdd(user.id)}>
                  <Text style={styles.addButtonText}>Agregar</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}

        {/* Solicitudes Pendientes */}
        {requests.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Solicitudes Pendientes</Text>
            {requests.map(req => (
              <View key={req.id} style={styles.userRow}>
                <Text style={styles.emoji}>{req.profiles?.avatar_emoji || '🏃'}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{req.profiles?.display_name}</Text>
                  <Text style={styles.username}>@{req.profiles?.username}</Text>
                </View>
                <Pressable style={styles.acceptButton} onPress={() => handleAccept(req.id)}>
                  <Text style={styles.acceptButtonText}>Aceptar</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}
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
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1A1C23', borderRadius: 12, paddingHorizontal: 15, marginBottom: 20, borderWidth: 1, borderColor: '#2A2C35' },
  searchIcon: { marginRight: 10 },
  input: { flex: 1, color: '#FFFFFF', paddingVertical: 15, fontSize: 16 },
  section: { marginTop: 10, marginBottom: 20 },
  sectionTitle: { color: '#AAAAAA', fontSize: 14, fontWeight: 'bold', textTransform: 'uppercase', marginBottom: 15 },
  userRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1A1C23', padding: 15, borderRadius: 16, marginBottom: 10, borderWidth: 1, borderColor: '#2A2C35' },
  emoji: { fontSize: 30, marginRight: 15 },
  name: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  username: { color: '#AAAAAA', fontSize: 14 },
  addButton: { backgroundColor: 'rgba(0, 85, 255, 0.2)', paddingVertical: 8, paddingHorizontal: 15, borderRadius: 20 },
  addButtonText: { color: '#0055FF', fontWeight: 'bold' },
  acceptButton: { backgroundColor: 'rgba(52, 199, 89, 0.2)', paddingVertical: 8, paddingHorizontal: 15, borderRadius: 20 },
  acceptButtonText: { color: '#34C759', fontWeight: 'bold' },
});