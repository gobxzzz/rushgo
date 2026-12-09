import { create } from 'zustand';
import { supabase } from '../../supabase'; // Asegúrate de que esta ruta sea la correcta a tu archivo supabase.ts

interface PlanState {
  activePlan: { id: string; name: string } | null;
  loading: boolean;
  fetchActivePlan: () => Promise<void>;
  setActivePlan: (id: string, name: string) => Promise<void>;
  clearActivePlan: () => Promise<void>;
}

export const usePlanStore = create<PlanState>((set) => ({
  activePlan: null,
  loading: false,

  fetchActivePlan: async () => {
    set({ loading: true });
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      set({ activePlan: null, loading: false });
      return;
    }

    const { data } = await supabase
      .from('user_active_plans')
      .select('plan_id, plan_name')
      .eq('user_id', user.id)
      .maybeSingle();

    set({
      activePlan: data ? { id: data.plan_id, name: data.plan_name } : null,
      loading: false,
    });
  },

  setActivePlan: async (id, name) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from('user_active_plans').upsert({
      user_id: user.id,
      plan_id: id,
      plan_name: name,
    });

    set({ activePlan: { id, name } });
  },

  clearActivePlan: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from('user_active_plans').delete().eq('user_id', user.id);
    set({ activePlan: null });
  },
}));