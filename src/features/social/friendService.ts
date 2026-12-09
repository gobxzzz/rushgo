import { supabase } from '../../lib/supabase';

export interface FriendProfile {
  id: string;
  display_name: string;
  username: string;
  avatar_emoji: string;
  last_lat?: number;
  last_lng?: number;
  last_seen?: string;
}

// Buscar usuarios por @username
export async function searchUsers(query: string): Promise<FriendProfile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name, username, avatar_emoji')
    .ilike('username', `%${query}%`)
    .limit(10);

  if (error || !data) return [];
  return data;
}

// Enviar solicitud
export async function sendFriendRequest(friendId: string) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from('friendships').insert({
    user_id: user.id,
    friend_id: friendId,
    status: 'pending',
  });
}

// Ver solicitudes pendientes
export async function getPendingRequests() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from('friendships')
    .select(`
      id,
      user_id,
      profiles:user_id (display_name, username, avatar_emoji)
    `)
    .eq('friend_id', user.id)
    .eq('status', 'pending');

  return data || [];
}

// Aceptar solicitud
export async function acceptRequest(requestId: string) {
  await supabase.from('friendships').update({ status: 'accepted' }).eq('id', requestId);
}

// Obtener mis amigos reales (con ubicación si la tienen)
export async function getMyFriends(): Promise<FriendProfile[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from('friendships')
    .select(`
      friend_id,
      profiles:friend_id (id, display_name, username, avatar_emoji, last_lat, last_lng, last_seen)
    `)
    .eq('user_id', user.id)
    .eq('status', 'accepted');

  if (!data) return [];

  // Mapeamos la respuesta para que sea más fácil de usar
  return data.map((d: any) => d.profiles).filter((p: any) => p !== null);
}

// Actualizar mi ubicación en el mapa
export async function updateMyLocation(lat: number, lng: number) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from('profiles').update({
    last_lat: lat,
    last_lng: lng,
    last_seen: new Date().toISOString(),
  }).eq('id', user.id);
}