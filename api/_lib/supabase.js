import { createClient } from '@supabase/supabase-js';

export const PORTRAITS_BUCKET = 'portraits';
export const PORTRAIT_SIGNED_URL_TTL_SECONDS = 300; // 5 minutes

let cachedClient = null;
let cachedKeyFingerprint = '';

export function isSupabaseConfigured() {
  const url = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  return Boolean(url && serviceKey);
}

export function getSupabaseAdmin() {
  const url = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!url || !serviceKey) {
    return null;
  }

  const fingerprint = `${url}:${serviceKey.length}`;
  if (!cachedClient || cachedKeyFingerprint !== fingerprint) {
    cachedClient = createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
    cachedKeyFingerprint = fingerprint;
  }

  return cachedClient;
}
