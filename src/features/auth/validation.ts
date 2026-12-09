export const USERNAME_REGEX = /^[a-z][a-z0-9_]{2,23}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const RESERVED_USERNAMES = new Set([
  'admin', 'administrador', 'moderador', 'soporte', 'ayuda', 'rutaquest', 'sistema',
]);

export const normalizeEmail = (value: string) => value.trim().toLowerCase();

export const sanitizeUsernameInput = (raw: string) =>
  raw.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24);

export function validateEmail(value: string): string | null {
  const v = value.trim();
  if (!v) return 'Escribe tu correo electrónico';
  if (!EMAIL_REGEX.test(v)) return 'Ese correo no parece válido';
  return null;
}

export function validatePassword(value: string): string | null {
  if (!value) return 'Escribe una contraseña';
  if (value.length < 8) return 'Usa al menos 8 caracteres';
  if (value.length > 72) return 'La contraseña es demasiado larga (máximo 72 caracteres)';
  return null;
}

export function validateDisplayName(value: string): string | null {
  const v = value.trim();
  if (!v) return 'Escribe el nombre que quieres mostrar';
  if (v.length < 2) return 'Usa al menos 2 caracteres';
  if (v.length > 40) return 'Máximo 40 caracteres';
  return null;
}

export function validateUsername(value: string): string | null {
  if (!value) return 'Elige un nombre de usuario';
  if (!/^[a-z]/.test(value)) return 'Debe empezar por una letra';
  if (value.length < 3) return 'Usa al menos 3 caracteres';
  if (value.length > 24) return 'Máximo 24 caracteres';
  if (!/^[a-z0-9_]+$/.test(value)) return 'Solo minúsculas, números y guion bajo (_), sin espacios';
  if (RESERVED_USERNAMES.has(value)) return 'Ese nombre de usuario no está disponible';
  return null;
}