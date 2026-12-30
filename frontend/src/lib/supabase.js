// Local-only mode: Supabase and external auth are disabled.
// All mission data, settings, and drill results are stored locally via the FastAPI backend
// (reports.json) and browser localStorage.

export const LOCAL_MODE = true

export const supabase = {
  auth: {
    getSession: async () => ({ data: { session: null }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
    signInWithOAuth: async () => ({ data: null, error: { message: 'Auth is disabled in local mode' } }),
    signOut: async () => ({ error: null }),
  },
}
