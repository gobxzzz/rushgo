import { View, Text, StyleSheet, Pressable, SafeAreaView, ScrollView, Dimensions, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../src/lib/supabase';

const screenWidth = Dimensions.get('window').width;

export default function ProgressScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [chartData, setChartData] = useState<any>({ labels: [], datasets: [{ data: [0] }] });
  const [totalThisMonth, setTotalThisMonth] = useState(0);
  const [totalLastMonth, setTotalLastMonth] = useState(0);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // 1. Buscar todas las actividades del usuario
      const { data, error } = await supabase
        .from('activities')
        .select('started_at, distance_m')
        .eq('user_id', user.id)
        .eq('status', 'ok')
        .order('started_at', { ascending: true });

      if (error || !data) {
        setLoading(false);
        return;
      }

      // 2. Agrupar por mes (últimos 6 meses)
      const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
      const now = new Date();
      const labels: string[] = [];
      const values: number[] = [];
      
      let thisMonthTotal = 0;
      let lastMonthTotal = 0;

      // Preparamos los últimos 6 meses en orden
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        labels.push(months[d.getMonth()]);
        values.push(0); // Inicializamos en 0
      }

      // Sumamos las distancias a cada mes
      data.forEach((act) => {
        const date = new Date(act.started_at);
        const distanceKm = (act.distance_m || 0) / 1000;
        
        const monthDiff = (now.getFullYear() - date.getFullYear()) * 12 + (now.getMonth() - date.getMonth());
        
        // Rellenar la gráfica (solo los últimos 6 meses)
        if (monthDiff >= 0 && monthDiff <= 5) {
          const index = 5 - monthDiff;
          values[index] += distanceKm;
        }

        // Totales para el resumen de arriba
        if (monthDiff === 0) thisMonthTotal += distanceKm;
        if (monthDiff === 1) lastMonthTotal += distanceKm;
      });

      setChartData({
        labels,
        datasets: [{ data: values.map(v => Number(v.toFixed(1))) }],
      });
      setTotalThisMonth(thisMonthTotal);
      setTotalLastMonth(lastMonthTotal);
      setLoading(false);
    })();
  }, []);

  // Calcular porcentaje de mejora
  const percentChange = totalLastMonth === 0 
    ? (totalThisMonth > 0 ? 100 : 0) 
    : Math.round(((totalThisMonth - totalLastMonth) / totalLastMonth) * 100);

  const chartValues: number[] = chartData.datasets[0].data;
  const maxChartValue = Math.max(...chartValues, 1);

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#0055FF" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </Pressable>
        <Text style={styles.headerTitle}>Tu Progreso</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        {/* Filtros (Píldoras visuales) */}
        <View style={styles.filtersRow}>
          <View style={[styles.filterPill, styles.filterPillActive]}>
            <Ionicons name="walk" size={16} color="#0055FF" />
            <Text style={styles.filterTextActive}>Distancia</Text>
          </View>
          <View style={styles.filterPill}>
            <Text style={styles.filterText}>Tiempo</Text>
          </View>
        </View>

        {/* Resumen de Distancia Real */}
        <View style={styles.summaryRow}>
          <View>
            <Text style={styles.summaryLabel}>Este mes</Text>
            <Text style={styles.summaryValue}>
              {totalThisMonth.toFixed(1)} km
              {percentChange !== 0 && (
                <Text style={[styles.summaryPercent, { color: percentChange > 0 ? '#34C759' : '#FF3B30' }]}>
                  {' '}{percentChange > 0 ? '▲' : '▼'} {Math.abs(percentChange)}%
                </Text>
              )}
            </Text>
            <View style={styles.legendRow}>
              <View style={styles.legendDot} />
              <Text style={styles.legendText}>Mes actual</Text>
            </View>
          </View>
          <View>
            <Text style={styles.summaryLabel}>Mes anterior</Text>
            <Text style={styles.summaryValue}>{totalLastMonth.toFixed(1)} km</Text>
            <View style={styles.legendRow}>
              <View style={[styles.legendDot, { backgroundColor: '#34C759' }]} />
              <Text style={styles.legendText}>Mes pasado</Text>
            </View>
          </View>
        </View>

        {/* La Gráfica */}
        <View style={styles.chartContainer}>
          <View style={styles.chart}>
            <View style={styles.chartPlot}>
              {chartValues.map((value, index) => (
                <View key={`${chartData.labels[index]}-${index}`} style={styles.chartColumn}>
                  <Text style={styles.chartValue}>{value.toFixed(1)}</Text>
                  <View
                    style={[
                      styles.chartBar,
                      { height: Math.max(4, (value / maxChartValue) * 130) },
                    ]}
                  />
                  <Text style={styles.chartLabel}>{chartData.labels[index]}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Mensaje de motivación */}
        <View style={styles.messageBox}>
          <Ionicons name="stats-chart" size={20} color="#AAAAAA" />
          <Text style={styles.messageText}>
            {totalThisMonth > 0 
              ? `¡Increíble! Llevas ${totalThisMonth.toFixed(1)} km este mes. Sigue así para superar tu meta.`
              : 'Aún no has registrado rutas este mes. ¡Sal a moverte!'}
          </Text>
        </View>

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
  
  filtersRow: { flexDirection: 'row', gap: 10, marginBottom: 30 },
  filterPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#1A1C23', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#2A2C35' },
  filterPillActive: { backgroundColor: 'rgba(0, 85, 255, 0.1)', borderColor: '#0055FF' },
  filterText: { color: '#AAAAAA', fontSize: 14, fontWeight: '600' },
  filterTextActive: { color: '#0055FF', fontSize: 14, fontWeight: 'bold' },

  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  summaryLabel: { color: '#AAAAAA', fontSize: 14, marginBottom: 5 },
  summaryValue: { color: '#FFFFFF', fontSize: 22, fontWeight: 'bold', marginBottom: 5 },
  summaryPercent: { fontSize: 14, fontWeight: 'bold' },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#0055FF' },
  legendText: { color: '#AAAAAA', fontSize: 12 },

  chartContainer: { alignItems: 'center', marginBottom: 20 },
  chart: { width: screenWidth - 40, height: 220, backgroundColor: '#1A1C23', borderRadius: 20, padding: 12 },
  chartPlot: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', borderBottomWidth: 1, borderBottomColor: '#2A2C35' },
  chartColumn: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end' },
  chartBar: { width: 18, maxHeight: 130, backgroundColor: '#0055FF', borderTopLeftRadius: 5, borderTopRightRadius: 5 },
  chartLabel: { color: '#AAAAAA', fontSize: 11, marginTop: 6, marginBottom: 2 },
  chartValue: { color: '#AAAAAA', fontSize: 10, marginBottom: 4 },

  messageBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#1A1C23', padding: 20, borderRadius: 20, borderWidth: 1, borderColor: '#2A2C35' },
  messageText: { color: '#AAAAAA', fontSize: 14, flex: 1, lineHeight: 20 },
});