// Mode démo : mock Supabase qui ne fait rien.
// Pour réactiver Supabase, restaurer le code original et configurer les variables d'environnement.

import { AppState } from 'react-native';

// Mock minimal pour éviter les erreurs "supabaseUrl is required".
export const supabase = {
  auth: {
    signInWithOtp: async () => ({ error: { code: 'demo_mode', message: 'Mode démo — Supabase désactivé' } }),
    signOut: async () => ({ error: null }),
    getSession: async () => ({ data: { session: null }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
    startAutoRefresh: () => {},
    stopAutoRefresh: () => {},
  },
  from: () => ({
    select: () => ({ data: [], error: null }),
    insert: () => ({ data: null, error: null }),
    update: () => ({ data: null, error: null }),
    delete: () => ({ data: null, error: null }),
  }),
};

AppState.addEventListener('change', () => {});
