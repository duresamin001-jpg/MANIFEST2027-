import { getStore } from '@netlify/blobs';
import { createInitialDb } from '../../server/boardStore.js';
import { checkRateLimit, getClientIp } from '../../server/rateLimit.js';
import { handleApiRequest } from '../../server/routeHandler.js';

const BLOB_KEY = 'manifest-2027-db-v1';
const MAX_REQUEST_BYTES = 1_500_000;

const API_SECURITY_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
};

async function loadFromSupabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;

  const res = await fetch(
    `${url}/rest/v1/manifest_state?id=eq.main&select=data`,
    {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
    }
  );
  if (!res.ok) return createInitialDb();
  const rows = await res.json();
  return rows?.[0]?.data || createInitialDb();
}

async function saveToSupabase(db) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  await fetch(`${url}/rest/v1/manifest_state`, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify({ id: 'main', data: db, updated_at: new Date().toISOString() }),
  });
}

async function loadDb() {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return loadFromSupabase();
  }
  const store = getStore({ name: 'manifest-2027', consistency: 'strong' });
  const existing = await store.get(BLOB_KEY, { type: 'json' });
  return existing || createInitialDb();
}

async function saveDb(db) {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return saveToSupabase(db);
  }
  const store = getStore({ name: 'manifest-2027', consistency: 'strong' });
  await store.setJSON(BLOB_KEY, db);
}

export default async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: API_SECURITY_HEADERS });
  }

  try {
    const url = new URL(req.url);
    const query = Object.fromEntries(url.searchParams.entries());
    const headers = Object.fromEntries(req.headers.entries());

    const rl = checkRateLimit(getClientIp(headers), req.method);
    if (!rl.allowed) {
      return new Response(
        JSON.stringify({ error: 'Please wait a moment before sending more updates.' }),
        {
          status: 429,
          headers: { ...API_SECURITY_HEADERS, 'Retry-After': String(rl.retryAfterSec) },
        }
      );
    }

    let body = {};
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      const text = await req.text();
      if (text.length > MAX_REQUEST_BYTES) {
        return new Response(
          JSON.stringify({ error: 'That upload is too large. Please keep photos and voice notes compact.' }),
          { status: 413, headers: API_SECURITY_HEADERS }
        );
      }
      if (text) body = JSON.parse(text);
    }

    const result = await handleApiRequest({
      method: req.method,
      pathname: url.pathname,
      query,
      body,
      headers,
      loadDb,
      saveDb,
    });

    return new Response(JSON.stringify(result.body), {
      status: result.status,
      headers: API_SECURITY_HEADERS,
    });
  } catch {
    return new Response(
      JSON.stringify({ error: 'Something went wrong. Please try again.' }),
      { status: 500, headers: API_SECURITY_HEADERS }
    );
  }
};
