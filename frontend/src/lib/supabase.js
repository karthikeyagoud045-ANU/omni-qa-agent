import { createClient } from '@supabase/supabase-js'

// VITE_ prefix for Vite; these MUST be set in .env or build will fail
// Do NOT hardcode production keys - they will be exposed to all frontend users
const url = import.meta.env.VITE_SUPABASE_URL
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY

// Validation: warn if not configured (but don't crash during build)
if (!url || url.includes('your-project') || url === 'https://example.supabase.co') {
  console.warn('[Supabase] URL not configured. Set VITE_SUPABASE_URL in your .env file')
}
if (!anon || anon.length < 50) {
  console.warn('[Supabase] Anon key not configured. Set VITE_SUPABASE_ANON_KEY in your .env file')
}

export const supabase = createClient(url || '', anon || '')
