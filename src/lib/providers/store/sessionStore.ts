import { create } from 'zustand';
import { supabase } from '../../supabase'; // Asegúrate de que esta ruta sea la correcta a tu archivo supabase.ts

interface SessionState {
  user: any | null;
  token: string | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (data: { email: string; password: string; displayName: string; username: string }) => Promise<void>;
  setSession: (user: any, token: string) => void;
  clearSession: () => Promise<void>;
}

export const useSessionStore = create<SessionState>((set) => ({
  user: null,
  token: null,
  loading: false,

  signIn: async (email, password) => {
    set({ loading: true });
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw new Error(error.message);

      set({ user: data.user, token: data.session?.access_token, loading: false });
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  signUp: async ({ email, password, displayName, username }) => {
    set({ loading: true });
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            displayName,
            username,
          },
        },
      });

      if (error) throw new Error(error.message);

      set({ user: data.user, token: data.session?.access_token, loading: false });
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  setSession: (user, token) => set({ user, token }),

  clearSession: async () => {
    await supabase.auth.signOut();
    set({ user: null, token: null });
  },
}));