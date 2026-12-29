import bundled from '../data/templates.json'
import type { Template } from '../types'
import { supabase } from './supabase'

export const BUNDLED_TEMPLATES = bundled as Template[]

/** Templates come from the cloud when available, so new ones appear without an app update. */
export async function fetchTemplates(): Promise<Template[]> {
  if (!supabase) return BUNDLED_TEMPLATES
  const { data, error } = await supabase.from('templates').select('id, title, description, category, chart').order('sort')
  if (error || !data?.length) return BUNDLED_TEMPLATES
  const byId = new Map(BUNDLED_TEMPLATES.map((t) => [t.id, t]))
  for (const t of data as Template[]) byId.set(t.id, t)
  return [...byId.values()]
}
