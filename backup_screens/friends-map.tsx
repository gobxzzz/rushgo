import { View, Text, StyleSheet, SafeAreaView, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { getMyFriends, updateMyLocation, FriendProfile } from '../src/features/social/friendService';
import { AnimatedButton } from '../src/components/ui/AnimatedButton';

export default function FriendsMapScreen() {
  const router = useRouter();
  const [friends, setFriends] = useState<FriendProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [region, setRegion] = useState<any>(null);

  useEffect(() => {
    (async () => {
      // 1. Pedir ubicación actual
      let { status } = await Location.requestForegroundPermissionsAsync();
      let currentLat = 10.4806; // Lechería por defecto
      let currentLng = -66.9036;

      if (status === 'granted') {
        let loc = await Location.getCurrentPositionAsync({});
        currentLat = loc.coords.latitude;
        currentLng = loc.coords.longitude;
        
        // Actualizar mi ubicación en el servidor
        await updateMyLocation(currentLat, currentLng);
      }

      setRegion({
        latitude: currentLat,
        longitude: currentLng,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      });

      // 2. Cargar amigos
      const friendsData = await getMyFriends();
      setFriends(friendsData.filter((f: FriendProfile) => f.last_lat && f.last_lng));
      setLoading(false);
    })();
  }, []);

  if (loading || !region) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#0055FF" />
        <Text style={{ color: '#AAAAAA', marginTop: 15 }}>Buscando señal...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <AnimatedButton onPress={() => router.back()} style={styles.iconButton}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </AnimatedButton>
        <Text style={styles.headerTitle}>Mapa de Amigos</Text>
        <View style={{ width: 44 }} />
      </View>

      <View style={styles.mapContainer}>
        <MapView
          style={styles.map}
          initialRegion={region}
          customMapStyle={darkMapStyle}
          showsUserLocation={true}
        >
          {friends.map((friend) => (
            <Marker
              key={friend.id}
              coordinate={{ latitude: friend.last_lat!, longitude: friend.last_lng! }}
            >
              <View style={styles.markerContainer}>
                <View style={styles.markerAvatar}>
                  <Text style={{ fontSize: 20 }}>{friend.avatar_emoji}</Text>
                </View>
                <View style={styles.markerTriangle} />
              </View>
            </Marker>
          ))}
        </MapView>
      </View>

      <View style={styles.bottomSheet}>
        <Text style={styles.sheetTitle}>Amigos en el mapa</Text>
        {friends.length === 0 ? (
          /* 🍽️ EMPTY STATE: Si no hay amigos */
          <View style={styles.emptyFriendsState}>
            <Text style={{ color: '#AAAAAA', fontSize: 15, textAlign: 'center', marginBottom: 15 }}>
              Aún no tienes amigos en tu mapa. ¡Invítalos a RushGo para ver sus rutas!
            </Text>
            <AnimatedButton 
              style={styles.searchFriendsButton} 
              onPress={() => router.push('/friends')}
            >
              <Ionicons name="search" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
              <Text style={{ color: '#FFF', fontWeight: 'bold', fontSize: 16 }}>Buscar Amigos</Text>
            </AnimatedButton>
          </View>
        ) : (
          /* 👥 LISTA DE AMIGOS */
          <View style={{ flexDirection: 'row', gap: 15, marginTop: 10 }}>
            {friends.map(f => (
              <View key={f.id} style={styles.friendPill}>
                <Text style={{ fontSize: 20, marginRight: 5 }}>{f.avatar_emoji}</Text>
                <Text style={{ color: '#FFF', fontWeight: 'bold' }}>{f.display_name.split(' ')[0]}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const darkMapStyle = [
  { "elementType": "geometry", "stylers": [{ "color": "#1A1C23" }] },
  { "elementType": "labels.text.fill", "stylers": [{ "color": "#AAAAAA" }] },
  { "elementType": "labels.text.stroke", "stylers": [{ "color": "#1A1C23" }] },
  { "featureType": "administrative", "elementType": "geometry", "stylers": [{ "color": "#2A2C35" }] },
  { "featureType": "poi", "elementType": "geometry", "stylers": [{ "color": "#12141A" }] },
  { "featureType": "road", "elementType": "geometry", "stylers": [{ "color": "#2A2C35" }] },
  { "featureType": "water", "elementType": "geometry", "stylers": [{ "color": "#0A0B10" }] }
];

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0B10' },
  header: { position: 'absolute', top: 50, left: 20, right: 20, zIndex: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  iconButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(26, 28, 35, 0.9)', justifyContent: 'center', alignItems: 'center' },
  headerTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' },
  mapContainer: { flex: 1 },
  map: { ...StyleSheet.absoluteFill },
  markerContainer: { alignItems: 'center' },
  markerAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#1A1C23', borderWidth: 3, borderColor: '#0055FF', justifyContent: 'center', alignItems: 'center' },
  markerTriangle: { width: 0, height: 0, backgroundColor: 'transparent', borderStyle: 'solid', borderLeftWidth: 6, borderRightWidth: 6, borderTopWidth: 8, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: '#0055FF', marginTop: -2 },
  bottomSheet: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#1A1C23', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 20, paddingBottom: 40, shadowColor: '#000', shadowOffset: { width: 0, height: -5 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 20 },
  sheetTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
  friendPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#12141A', paddingHorizontal: 15, paddingVertical: 10, borderRadius: 20, borderWidth: 1, borderColor: '#2A2C35' },
  
  // ESTILOS DEL EMPTY STATE
  emptyFriendsState: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  searchFriendsButton: {
    backgroundColor: '#0055FF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 20,
    shadowColor: '#0055FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
});