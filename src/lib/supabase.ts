import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** Null when the app runs without a cloud backend; everything still works on-device. */
export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey) : null

export const cloudEnabled = supabase !== null
