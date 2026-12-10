import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function BottomTabBar() {
  const router = useRouter();
  const pathname = usePathname();

  const tabs = [
    { name: 'Inicio', icon: 'home', path: '/home' },
    { name: 'Comunidad', icon: 'people', path: '/feed' },
    { name: 'Progreso', icon: 'stats-chart', path: '/progress' },
    { name: 'Perfil', icon: 'person', path: '/profile' },
  ];

  return (
    <View style={styles.container}>
      {tabs.map((tab) => {
        // Revisa si estamos en la pestaña actual
        const isActive = pathname === tab.path;

        return (
          <Pressable
            key={tab.name}
            style={styles.tab}
            onPress={() => router.replace(tab.path as any)}
          >
            <Ionicons 
              name={tab.icon as any} 
              size={24} 
              color={isActive ? '#0055FF' : '#AAAAAA'} 
            />
            <Text style={[styles.label, isActive && styles.labelActive]}>
              {tab.name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#1A1C23',
    borderTopWidth: 1,
    borderTopColor: '#2A2C35',
    paddingTop: 12,
    paddingBottom: 30, // Espacio para la barra de gestos de iOS/Android
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    color: '#AAAAAA',
    fontSize: 11,
    marginTop: 4,
    fontWeight: '600',
  },
  labelActive: {
    color: '#0055FF',
  }
});