import type { AuthError, User } from '@supabase/supabase-js';
import type { Database } from '../../lib/database.types';
import { supabase } from '../../lib/supabase'; // 
import { USERNAME_REGEX } from './validation';

export type ProfileRow = Database['public']['Tables']['profiles']['Row'];

export type AuthResult = { ok: true } | { ok: false; message: string };

export type SignUpField = 'displayName' | 'username' | 'email' | 'password';
export type SignUpResult =
  | { ok: true; needsEmailConfirmation: boolean; usernameTaken?: boolean }
  | { ok: false; field?: SignUpField; message: string };

export interface SignUpInput {
  displayName: string;
  username: string;
  email: string;
  password: string;
}

// ---------------------------------------------------------------------
// Errores de Supabase Auth → mensajes en español
// ---------------------------------------------------------------------
export function mapAuthError(error: AuthError): string {
  if (error.name === 'AuthRetryableFetchError') {
    return 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';
  }
  switch (error.code) {
    case 'invalid_credentials':
      return 'Correo o contraseña incorrectos.';
    case 'email_not_confirmed':
      return 'Debes confirmar tu correo antes de entrar. Revisa tu bandeja de entrada.';
    case 'user_already_exists':
    case 'email_exists':
      return 'Ya existe una cuenta con este correo. Prueba a iniciar sesión.';
    case 'weak_password':
      return 'La contraseña es demasiado débil. Usa una más larga o más variada.';
    case 'email_address_invalid':
      return 'Ese correo no parece válido.';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'Demasiados intentos. Espera un momento e inténtalo de nuevo.';
    case 'signup_disabled':
      return 'El registro está desactivado temporalmente.';
    default:
      if (/invalid login credentials/i.test(error.message)) return 'Correo o contraseña incorrectos.';
      return 'No pudimos completar la acción. Inténtalo de nuevo.';
  }
}

// ---------------------------------------------------------------------
// Username
// ---------------------------------------------------------------------
/** true = libre · false = ocupado · null = no se pudo comprobar */
export async function isUsernameAvailable(username: string): Promise<any> {
  const { data, error } = await supabase.rpc('username_available', { p_username: username });
  if (error) {
    console.warn('No se pudo comprobar el nombre de usuario:', error.message);
    return null;
  }
  return data === true;
}

// ---------------------------------------------------------------------
// Inicio de sesión y registro
// ---------------------------------------------------------------------
export async function signInWithEmail(email: string, password: string): Promise<AuthResult> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { ok: false, message: mapAuthError(error) };
  return { ok: true };
}

export async function signUpWithEmail(input: SignUpInput): Promise<SignUpResult> {
  const { displayName, username, email, password } = input;

  // 1) Evitar crear la cuenta si el usuario ya está cogido
  const available = await isUsernameAvailable(username);
  if (available === false) {
    return { ok: false, field: 'username', message: 'Ese nombre de usuario ya está en uso' };
  }

  // 2) Registro: display_name en los metadatos
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName, username, accepted_privacy: true } },
  });
  if (error) {
    const field: SignUpField | undefined =
      error.code === 'weak_password' ? 'password'
      : error.code === 'user_already_exists' || error.code === 'email_exists' || error.code === 'email_address_invalid'
        ? 'email'
        : undefined;
    return { ok: false, field, message: mapAuthError(error) };
  }

  // Con la protección contra enumeración de correos, un email ya registrado devuelve éxito
  // pero sin identidades.
  if (data.user && data.user.identities && data.user.identities.length === 0) {
    return { ok: false, field: 'email', message: 'Ya existe una cuenta con este correo. Prueba a iniciar sesión.' };
  }

  // 3) Sin sesión = el proyecto exige confirmar el correo.
  if (!data.session) return { ok: true, needsEmailConfirmation: true };

  // 4) Con sesión: sobrescribimos el perfil
  const userId = data.session.user.id;
  const consentAt = new Date().toISOString();
  const { error: updateError } = await supabase
    .from('profiles')
    .update({ username, display_name: displayName, consent_privacy_at: consentAt })
    .eq('id', userId);

  if (updateError) {
    if (updateError.code === '23505') {
      await supabase
        .from('profiles')
        .update({ display_name: displayName, consent_privacy_at: consentAt })
        .eq('id', userId);
      return { ok: true, needsEmailConfirmation: false, usernameTaken: true };
    }
    console.error('No se pudo actualizar el perfil tras el registro:', updateError.message);
  }
  return { ok: true, needsEmailConfirmation: false };
}

// ---------------------------------------------------------------------
// Perfil
// ---------------------------------------------------------------------
export async function fetchProfile(userId: string): Promise<ProfileRow | null> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) {
    console.warn('No se pudo cargar el perfil:', error.message);
    return null;
  }
  return data;
}

const AUTO_USERNAME = /^user_[0-9a-f]{10}$/;

export async function applyPendingProfile(user: User, profile: ProfileRow): Promise<ProfileRow> {
  const meta = user.user_metadata ?? {};
  const wantedUsername = typeof meta.username === 'string' ? meta.username : null;
  if (!wantedUsername || !USERNAME_REGEX.test(wantedUsername) || !AUTO_USERNAME.test(profile.username)) {
    return profile;
  }
  const displayName = typeof meta.display_name === 'string' && meta.display_name.trim()
    ? meta.display_name.trim().slice(0, 40)
    : profile.display_name;
  const consentAt = profile.consent_privacy_at ?? (meta.accepted_privacy ? new Date().toISOString() : null);

  const first = await supabase
    .from('profiles')
    .update({ username: wantedUsername, display_name: displayName, consent_privacy_at: consentAt })
    .eq('id', user.id)
    .select('*')
    .maybeSingle();
  if (first.data) return first.data;

  if (first.error?.code === '23505') {
    const retry = await supabase
      .from('profiles')
      .update({ display_name: displayName, consent_privacy_at: consentAt })
      .eq('id', user.id)
      .select('*')
      .maybeSingle();
    if (retry.data) return retry.data;
  }
  return profile;
}