import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://emoxxkqhhzlqerzzspfk.supabase.co';
const supabaseAnonKey = 'sb_publishable_O6EMbwegRmzqyhfSjWD6ew_HR0U1-5X';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});