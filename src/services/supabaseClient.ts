import { createClient, SupabaseClient } from '@supabase/supabase-js';

/**
 * Initialise a Supabase client using environment variables provided via Vite.
 * If the variables are missing, `client` will be undefined and callers
 * should fall back to local data for development.
 */
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export let client: SupabaseClient | undefined;

if (supabaseUrl && supabaseAnonKey) {
  client = createClient(supabaseUrl, supabaseAnonKey);
}