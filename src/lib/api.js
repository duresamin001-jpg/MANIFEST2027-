const STORAGE_KEY = 'manifest_2027_session_v1';

export function getSavedSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveSession(board) {
  if (!board) return;
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ boardId: board.id, name: board.name })
    );
  } catch {
    // ignore storage errors
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

async function apiRequest(path, { method = 'GET', body, viewerId } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (viewerId) headers['X-Board-Id'] = viewerId;

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    cache: 'no-store',
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Something went wrong. Please try again.');
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  listBoards: () => apiRequest('/boards'),
  enterBoard: (name) => apiRequest('/boards/enter', { method: 'POST', body: { name } }),
  getBoard: (boardId, viewerId) => apiRequest(`/boards/${encodeURIComponent(boardId)}`, { viewerId }),
  renameBoard: (boardId, name, viewerId) =>
    apiRequest(`/boards/${encodeURIComponent(boardId)}`, {
      method: 'PATCH',
      body: { name },
      viewerId,
    }),
  deleteBoard: (boardId, viewerId) =>
    apiRequest(`/boards/${encodeURIComponent(boardId)}`, { method: 'DELETE', viewerId }),
  addItem: (boardId, payload, viewerId) =>
    apiRequest(`/boards/${encodeURIComponent(boardId)}/items?compact=1`, {
      method: 'POST',
      body: payload,
      viewerId,
    }),
  updateItem: (boardId, itemId, patch, viewerId) =>
    apiRequest(
      `/boards/${encodeURIComponent(boardId)}/items/${encodeURIComponent(itemId)}?compact=1`,
      { method: 'PATCH', body: patch, viewerId }
    ),
  deleteItem: (boardId, itemId, viewerId) =>
    apiRequest(
      `/boards/${encodeURIComponent(boardId)}/items/${encodeURIComponent(itemId)}?compact=1`,
      { method: 'DELETE', viewerId }
    ),
  reactToItem: (itemId, action) =>
    apiRequest(`/items/${encodeURIComponent(itemId)}/react`, {
      method: 'POST',
      body: action,
    }),
  getDeadline: (preview = false) =>
    apiRequest(`/deadline${preview ? '?preview=1' : ''}`),
};

async function hasImageMagicSignature(file) {
  if (!file || typeof file.slice !== 'function') return false;
  const buf = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (buf.length < 4) return false;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return true;
  }
  // WebP: RIFF....WEBP
  if (
    buf.length >= 12 &&
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return true;
  }
  return false;
}

// Resize and compress uploaded images client-side (~max 1400px wide, ~290KB max) using fast object URL decoding
export async function compressImageFile(file, maxDimension = 1400, quality = 0.78) {
  const validSig = await hasImageMagicSignature(file);
  if (!validSig) {
    throw new Error('Please choose a real JPG, PNG, or WebP photo file.');
  }

  const blobUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Please choose a valid photo file.'));
      el.src = blobUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);

    let dataUrl = canvas.toDataURL('image/webp', quality);
    if (!dataUrl.startsWith('data:image/webp') || dataUrl.length > 310000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.72);
    }
    if (dataUrl.length > 320000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.56);
    }
    if (dataUrl.length > 360000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.42);
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}
