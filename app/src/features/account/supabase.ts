// Mode démo : mock Supabase qui ne fait rien.
// Pour réactiver Supabase, restaurer le code original et configurer les variables d'environnement.

import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { AppState } from 'react-native';

interface DemoAuthError {
  code: string;
  message: string;
  status?: number;
}

// Mock minimal typé pour éviter les erreurs "supabaseUrl is required" en mode démo.
export const supabase = {
  auth: {
    signInWithOtp: async (_params?: unknown): Promise<{ error: DemoAuthError | null }> => ({
      error: { code: 'demo_mode', message: 'Mode démo — Supabase désactivé' },
    }),
    verifyOtp: async (
      _params?: unknown,
    ): Promise<{ data: { session: Session | null }; error: DemoAuthError | null }> => ({
      data: { session: null },
      error: { code: 'demo_mode', message: 'Mode démo — Supabase désactivé' },
    }),
    signOut: async (_params?: unknown): Promise<{ error: DemoAuthError | null }> => ({
      error: null,
    }),
    getSession: async (): Promise<{
      data: { session: Session | null };
      error: DemoAuthError | null;
    }> => ({ data: { session: null }, error: null }),
    onAuthStateChange: (_callback?: (event: AuthChangeEvent, session: Session | null) => void) => ({
      data: { subscription: { unsubscribe: () => {} } },
    }),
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
