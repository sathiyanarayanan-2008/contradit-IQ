import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { ForensicCase, PersistenceInfo } from '@/types/forensic';
import { buildDemoCases } from './demo-cases';

export function getPersistenceInfo(): PersistenceInfo {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const cloudConfigured = Boolean(url && key);
  const aiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());

  return {
    mode: cloudConfigured ? 'supabase' : 'local-demo',
    label: cloudConfigured
      ? 'Cloud Persistence (Supabase PostgreSQL)'
      : 'Local Demo Mode (Browser IndexedDB / LocalStorage — not cloud-persisted)',
    cloudConfigured,
    aiConfigured,
  };
}

export function getSupabaseServerClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// Ephemeral server-side memory store for API route coherence during local demo sessions
let memoryCases: ForensicCase[] | null = null;

export async function getMemoryCases(): Promise<ForensicCase[]> {
  if (!memoryCases) {
    memoryCases = await buildDemoCases();
  }
  return memoryCases;
}

export async function upsertMemoryCase(updated: ForensicCase): Promise<void> {
  const list = await getMemoryCases();
  const idx = list.findIndex((c) => c.id === updated.id);
  if (idx >= 0) {
    list[idx] = updated;
  } else {
    list.unshift(updated);
  }
}

export async function deleteMemoryCase(caseId: string): Promise<boolean> {
  const list = await getMemoryCases();
  const before = list.length;
  memoryCases = list.filter((c) => c.id !== caseId);
  return memoryCases.length < before;
}
