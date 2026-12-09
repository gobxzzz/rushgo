import { supabase } from '../../lib/supabase';

export interface FeedActivity {
  id: string;
  sport: string;
  started_at: string;
  duration_s: number;
  distance_m: number;
  points: { lat: number; lng: number }[];
  likes_count: number;
  has_liked: boolean;
}

export async function getRecentActivities(): Promise<FeedActivity[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  // 1. Traer las actividades con sus puntos GPS y el conteo de likes
  const { data, error } = await supabase
    .from('activities')
    .select(`
      id,
      sport,
      started_at,
      duration_s,
      distance_m,
      activity_points (lat, lng),
      activity_likes (user_id)
    `)
    .eq('user_id', user.id)
    .eq('status', 'ok')
    .order('started_at', { ascending: false })
    .limit(10);

  if (error) {
    console.error('Error cargando el feed:', error);
    return [];
  }

  // 2. Mapear los datos y calcular los likes
  return (data || []).map((act: any) => {
    const likes = act.activity_likes || [];
    return {
      id: act.id,
      sport: act.sport,
      started_at: act.started_at,
      duration_s: act.duration_s,
      distance_m: act.distance_m,
      points: act.activity_points || [],
      likes_count: likes.length,
      has_liked: likes.some((like: any) => like.user_id === user.id),
    };
  });
}

// Función para dar o quitar Like
export async function toggleLike(activityId: string, hasLiked: boolean) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  if (hasLiked) {
    // Si ya le dio like, lo quitamos
    await supabase.from('activity_likes').delete().match({ activity_id: activityId, user_id: user.id });
  } else {
    // Si no, lo agregamos
    await supabase.from('activity_likes').insert({ activity_id: activityId, user_id: user.id });
  }
}