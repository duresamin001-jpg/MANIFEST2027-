// Shared server-side store logic used by both Vite dev middleware and Netlify Functions.
// Keeps all limits, privacy filtering (hidden items), @ tagging, and one-time AI summary on the server.

export const LIMITS = {
  MAX_BOARDS: 30,
  MAX_ITEMS_PER_BOARD: 20,
  MAX_PHOTO_CHARS: 380000,
  MAX_VOICE_NOTES: 3,
  MAX_VOICE_SECONDS: 60,
  MAX_VOICE_CHARS: 900000,
  MAX_NOTE_LENGTH: 140,
  MAX_NOTES_PER_ITEM: 12,
  DEADLINE_DATE: process.env.MANIFEST_DEADLINE || '2026-12-28',
  FUTURE_UNLOCK_DATE: '2027-12-31',
};

export function createInitialDb() {
  return {
    settings: {
      deadlineDate: LIMITS.DEADLINE_DATE,
    },
    boards: [],
    deadlineSummary: null,
  };
}

function makeId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function sanitizePlainText(val, maxLen = 420) {
  return String(val || '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function isValidPhotoDataUrl(url) {
  return /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/i.test(url);
}

function isValidAudioDataUrl(url) {
  return /^data:(audio\/(webm|mp4|mpeg|mp3|ogg|wav|x-wav|aac)|video\/mp4)(;codecs=[^;,]+)?;base64,[A-Za-z0-9+/=]+$/i.test(url);
}

function normalizeName(name) {
  return sanitizePlainText(name, 32).replace(/\s+/g, ' ');
}

function formatDateStamp(date = new Date()) {
  const day = String(date.getDate()).padStart(2, '0');
  const mon = date.toLocaleString('en-US', { month: 'short' }).toUpperCase();
  const yr = String(date.getFullYear()).slice(-2);
  return `${day} ${mon} ${yr}`;
}

export function isFutureUnlocked(now = new Date()) {
  const [y, m, d] = LIMITS.FUTURE_UNLOCK_DATE.split('-').map(Number);
  return now >= new Date(y, m - 1, d);
}

export function isDeadlineReached(db, now = new Date()) {
  const dateStr = db?.settings?.deadlineDate || LIMITS.DEADLINE_DATE;
  const [y, m, d] = dateStr.split('-').map(Number);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return today >= new Date(y, m - 1, d);
}

function sanitizeItemForPublic(item, ownerBoard, viewerBoardId) {
  const isOwner = viewerBoardId && viewerBoardId === ownerBoard.id;
  if (item.hidden && !isOwner) {
    return null;
  }

  const futureLocked =
    item.specialType === 'future' && !isOwner && !isFutureUnlocked();

  const placement =
    viewerBoardId && item.sharedPlacements && item.sharedPlacements[viewerBoardId]
      ? item.sharedPlacements[viewerBoardId]
      : {
          x: item.x,
          y: item.y,
          rotation: item.rotation,
          scale: item.scale,
          zIndex: item.zIndex,
        };

  return {
    ...item,
    x: placement.x,
    y: placement.y,
    rotation: placement.rotation,
    scale: placement.scale,
    zIndex: placement.zIndex,
    ownerId: ownerBoard.id,
    ownerName: ownerBoard.name,
    isSharedCopy: ownerBoard.id !== viewerBoardId && Boolean(viewerBoardId),
    text: futureLocked
      ? 'Sealed message to future self — opens on Dec 31, 2027.'
      : item.text,
    futureLocked,
  };
}

export function buildBoardView(db, targetBoardId, viewerBoardId = null) {
  const board = db.boards.find((b) => b.id === targetBoardId);
  if (!board) return null;

  const isOwner = viewerBoardId === board.id;
  const ownItems = board.items
    .map((item) => sanitizeItemForPublic(item, board, board.id))
    .filter(Boolean);

  // Include items from other boards that tagged this board
  const sharedFromOthers = [];
  for (const other of db.boards) {
    if (other.id === board.id) continue;
    for (const item of other.items) {
      if (item.hidden) continue;
      const taggedThisBoard = (item.taggedFriends || []).some(
        (t) => t.boardId === board.id
      );
      if (taggedThisBoard) {
        const sanitized = sanitizeItemForPublic(item, other, board.id);
        if (sanitized) {
          // If viewer is not owner of `other`, still respect public privacy for `board`
          if (!isOwner && item.hidden) continue;
          sharedFromOthers.push(sanitized);
        }
      }
    }
  }

  // Filter out hidden items if viewer is NOT the owner of `board`
  const visibleOwn = isOwner ? ownItems : ownItems.filter((i) => !i.hidden);

  return {
    id: board.id,
    name: board.name,
    createdAt: board.createdAt,
    items: [...visibleOwn, ...sharedFromOthers].sort(
      (a, b) => (a.zIndex || 1) - (b.zIndex || 1)
    ),
  };
}

export function listBoardsSummary(db) {
  const boards = db.boards.map((board) => {
    const publicItems = board.items.filter((i) => !i.hidden);
    const sharedTagged = [];
    for (const other of db.boards) {
      if (other.id === board.id) continue;
      for (const item of other.items) {
        if (!item.hidden && (item.taggedFriends || []).some((t) => t.boardId === board.id)) {
          sharedTagged.push({ ...item, ownerName: other.name });
        }
      }
    }
    const previewItems = [...publicItems, ...sharedTagged].slice(0, 4).map((i) => ({
      id: i.id,
      kind: i.kind,
      specialType: i.specialType || null,
      noteShape: i.noteShape || 'classic',
      text:
        i.kind === 'voice'
          ? `Voice note${i.title ? `: ${i.title}` : ''}`
          : i.specialType === 'future' && !isFutureUnlocked()
            ? 'Sealed until Dec 31, 2027'
            : i.text,
      imageUrl: i.imageUrl || null,
      caption: i.caption || null,
      taggedFriends: i.taggedFriends || [],
    }));
    const cheersTotal = publicItems.reduce((sum, i) => sum + (i.cheers || 0), 0);
    const sharedCount =
      publicItems.filter((i) => (i.taggedFriends || []).length > 0).length +
      sharedTagged.length;

    return {
      id: board.id,
      name: board.name,
      createdAt: board.createdAt,
      itemCount: publicItems.length + sharedTagged.length,
      sharedCount,
      cheersTotal,
      previewItems,
    };
  });

  return {
    maxBoards: LIMITS.MAX_BOARDS,
    boardCount: db.boards.length,
    isFull: db.boards.length >= LIMITS.MAX_BOARDS,
    deadlineDate: db.settings?.deadlineDate || LIMITS.DEADLINE_DATE,
    boards,
  };
}

export function enterBoardByName(db, rawName) {
  const name = normalizeName(rawName);
  if (name.length < 1) {
    return { status: 400, body: { error: 'Please type your name first.' } };
  }
  const key = name.toLowerCase();
  const existing = db.boards.find((b) => b.name.toLowerCase() === key);
  if (existing) {
    return {
      status: 200,
      changed: false,
      body: {
        board: buildBoardView(db, existing.id, existing.id),
        boardCount: db.boards.length,
        maxBoards: LIMITS.MAX_BOARDS,
      },
    };
  }

  if (db.boards.length >= LIMITS.MAX_BOARDS) {
    return {
      status: 403,
      changed: false,
      body: {
        error: 'The wall is full',
        isFull: true,
        boardCount: db.boards.length,
        maxBoards: LIMITS.MAX_BOARDS,
      },
    };
  }

  const board = {
    id: makeId('brd'),
    name,
    createdAt: new Date().toISOString(),
    items: [],
  };
  db.boards.push(board);

  return {
    status: 201,
    changed: true,
    body: {
      board: buildBoardView(db, board.id, board.id),
      boardCount: db.boards.length,
      maxBoards: LIMITS.MAX_BOARDS,
    },
  };
}

export function renameBoardById(db, boardId, rawName, actorBoardId) {
  const board = db.boards.find((b) => b.id === boardId);
  if (!board) {
    return { status: 404, body: { error: 'Board not found.' } };
  }
  if (!actorBoardId || actorBoardId !== boardId) {
    return { status: 403, body: { error: 'Only the owner can edit this board name.' } };
  }

  const cleaned = sanitizePlainText(rawName, 64).replace(/\s+/g, ' ');
  const nextName = Array.from(cleaned).slice(0, 20).join('').trim();
  if (!nextName) {
    return { status: 400, body: { error: 'Please type a name first.' } };
  }

  const duplicate = db.boards.some(
    (b) => b.id !== boardId && b.name.toLowerCase() === nextName.toLowerCase()
  );
  if (duplicate) {
    return {
      status: 409,
      body: { error: 'That name is already taken on the wall. Please try a slightly different name.' },
    };
  }

  board.name = nextName;

  // Keep shared-dream friend tags updated everywhere across boards
  for (const other of db.boards) {
    for (const item of other.items) {
      if (Array.isArray(item.taggedFriends)) {
        for (const tag of item.taggedFriends) {
          if (tag && tag.boardId === boardId) {
            tag.name = nextName;
          }
        }
      }
    }
  }

  return {
    status: 200,
    changed: true,
    body: {
      board: buildBoardView(db, board.id, actorBoardId),
      ...listBoardsSummary(db),
    },
  };
}

function resolveTaggedFriends(db, ownerBoard, explicitTags, text) {
  const byId = new Map();
  if (Array.isArray(explicitTags)) {
    for (const t of explicitTags) {
      if (!t) continue;
      const found = db.boards.find(
        (b) => b.id === t.boardId || b.name.toLowerCase() === String(t.name || '').toLowerCase()
      );
      if (found && found.id !== ownerBoard.id) {
        byId.set(found.id, { boardId: found.id, name: found.name });
      }
    }
  }
  if (text) {
    for (const b of db.boards) {
      if (b.id === ownerBoard.id) continue;
      const escaped = b.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`@${escaped}(?![\\w])`, 'i');
      if (re.test(text)) {
        byId.set(b.id, { boardId: b.id, name: b.name });
      }
    }
  }
  return Array.from(byId.values()).slice(0, 5);
}

const ALLOWED_NOTE_SHAPES = new Set([
  'classic',
  'heart',
  'circle',
  'star',
  'cloud',
  'tag',
  'ribbon',
  'badge',
  'arch',
  'sun',
  'lantern',
  'rising-star',
  'crescent',
  'arch-window',
  'lotus',
  'envelope',
  'scroll',
  'postcard',
  'bottle',
]);

function resolveDefaultShape(kind, specialType) {
  if (specialType === 'word') return 'ribbon';
  if (specialType === 'revival') return 'cloud';
  if (specialType === 'dua') return 'crescent';
  if (specialType === 'future') return 'envelope';
  if (kind === 'message') return 'classic';
  return 'classic';
}

export function addItemToBoard(db, boardId, payload, { compact = false } = {}) {
  const board = db.boards.find((b) => b.id === boardId);
  if (!board) {
    return { status: 404, body: { error: 'Board not found.' } };
  }
  if (board.items.length >= LIMITS.MAX_ITEMS_PER_BOARD) {
    return {
      status: 400,
      body: {
        error: `This board already has ${LIMITS.MAX_ITEMS_PER_BOARD} items so the shared wall stays fast.`,
      },
    };
  }

  const kind = ['photo', 'message', 'quote', 'voice'].includes(payload.kind)
    ? payload.kind
    : 'message';
  const specialType = ['revival', 'future', 'word', 'dua'].includes(payload.specialType)
    ? payload.specialType
    : null;
  const noteShape = ALLOWED_NOTE_SHAPES.has(payload.noteShape)
    ? payload.noteShape
    : resolveDefaultShape(kind, specialType);

  let imageUrl = null;
  if (kind === 'photo') {
    imageUrl = String(payload.imageUrl || '').trim();
    if (!imageUrl) {
      return { status: 400, body: { error: 'Please choose or take a photo first.' } };
    }
    if (!isValidPhotoDataUrl(imageUrl)) {
      return { status: 400, body: { error: 'Please choose a real JPG, PNG, or WebP photo file.' } };
    }
    if (imageUrl.length > LIMITS.MAX_PHOTO_CHARS) {
      return {
        status: 400,
        body: { error: 'Photo is too large. Please pick a smaller image.' },
      };
    }
  }

  let audioData = null;
  let durationSec = 0;
  let title = null;
  if (kind === 'voice') {
    const existingVoiceCount = board.items.filter((i) => i.kind === 'voice').length;
    if (existingVoiceCount >= LIMITS.MAX_VOICE_NOTES) {
      return {
        status: 400,
        body: {
          error: `You can add up to ${LIMITS.MAX_VOICE_NOTES} voice notes on your board so everything stays fast.`,
        },
      };
    }
    audioData = String(payload.audioData || '').trim();
    if (!audioData || !isValidAudioDataUrl(audioData)) {
      return {
        status: 400,
        body: { error: 'Please record or upload a real audio file (mp3, m4a, wav, ogg, or webm).' },
      };
    }
    if (audioData.length > LIMITS.MAX_VOICE_CHARS) {
      return {
        status: 400,
        body: { error: 'That audio file is too large. Please keep voice notes under 60 seconds.' },
      };
    }
    durationSec = Math.max(1, Math.min(LIMITS.MAX_VOICE_SECONDS, Math.round(Number(payload.durationSec) || 1)));
    title = sanitizePlainText(payload.title, 60) || null;
  }

  const text = sanitizePlainText(payload.text, 420);
  const caption = sanitizePlainText(payload.caption, 140);
  const duaFor =
    specialType === 'dua'
      ? sanitizePlainText(payload.duaFor, 60) || null
      : null;

  if (kind !== 'photo' && kind !== 'voice' && !text && !payload.revival) {
    return { status: 400, body: { error: 'Please write a short dream or message first.' } };
  }

  const revival =
    specialType === 'revival' && payload.revival
      ? {
          lovedDream: String(payload.revival.lovedDream || payload.revival.delayed || '')
            .trim()
            .slice(0, 160),
          newMindset: String(payload.revival.newMindset || payload.revival.newApproach || '')
            .trim()
            .slice(0, 180),
          firstStep: String(payload.revival.firstStep || '').trim().slice(0, 180),
        }
      : null;

  const combinedTextForTag = [
    text,
    caption,
    duaFor,
    revival?.lovedDream,
    revival?.newMindset,
    revival?.firstStep,
  ]
    .filter(Boolean)
    .join(' ');
  const taggedFriends = resolveTaggedFriends(
    db,
    board,
    payload.taggedFriends,
    combinedTextForTag
  );

  // Place neatly in an open spot so items don't all stack on top of each other
  const idx = board.items.length;
  const col = idx % 3;
  const row = Math.floor(idx / 3) % 3;
  const defaultX = Math.min(72, Math.max(8, 12 + col * 27 + ((idx * 7) % 8)));
  const defaultY = Math.min(72, Math.max(8, 10 + row * 26 + ((idx * 5) % 8)));

  const sharedPlacements = {};
  for (const tf of taggedFriends) {
    sharedPlacements[tf.boardId] = {
      x: Math.min(70, Math.max(10, 14 + ((idx * 17) % 52))),
      y: Math.min(70, Math.max(10, 14 + ((idx * 13) % 52))),
      rotation: ((idx % 5) - 2) * 3,
      scale: 0.96,
      zIndex: 20 + idx,
    };
  }

  const maxZ = board.items.reduce((m, i) => Math.max(m, i.zIndex || 1), 1);
  const pinStyles = ['clip', 'pin', 'tape'];
  const defaultPin =
    kind === 'photo'
      ? pinStyles[idx % 2] // clip or pin for polaroids
      : 'tape';

  const item = {
    id: makeId('itm'),
    kind,
    specialType,
    noteShape,
    duaFor,
    text: kind === 'voice' ? (title || 'Voice Note') : text,
    title,
    caption,
    imageUrl,
    audioData,
    durationSec,
    credit: String(payload.credit || '').trim().slice(0, 80) || null,
    revival,
    taggedFriends,
    sharedPlacements,
    hidden: Boolean(payload.hidden),
    x: typeof payload.x === 'number' ? payload.x : defaultX,
    y: typeof payload.y === 'number' ? payload.y : defaultY,
    rotation:
      typeof payload.rotation === 'number'
        ? payload.rotation
        : ((idx % 7) - 3) * 2.2,
    scale: typeof payload.scale === 'number' ? payload.scale : 1,
    pinStyle: payload.pinStyle || defaultPin,
    zIndex: maxZ + 1,
    dateStamp: formatDateStamp(),
    createdAt: new Date().toISOString(),
    cheers: 0,
    notes: [],
  };

  board.items.push(item);
  const sanitized = sanitizeItemForPublic(item, board, board.id);
  return {
    status: 201,
    changed: true,
    body: compact
      ? { item: sanitized }
      : { item: sanitized, board: buildBoardView(db, board.id, board.id) },
  };
}

export function updateItemOnBoard(db, boardId, itemId, patch, actorBoardId, { compact = false } = {}) {
  // Find item either on `boardId` or as a tagged item from another board
  const ownBoard = db.boards.find((b) => b.id === boardId);
  if (!ownBoard) return { status: 404, body: { error: 'Board not found.' } };

  let ownerBoard = ownBoard;
  let item = ownBoard.items.find((i) => i.id === itemId);

  if (!item) {
    for (const other of db.boards) {
      const candidate = other.items.find(
        (i) => i.id === itemId && (i.taggedFriends || []).some((t) => t.boardId === boardId)
      );
      if (candidate) {
        ownerBoard = other;
        item = candidate;
        break;
      }
    }
  }

  if (!item) return { status: 404, body: { error: 'Item not found.' } };

  // Positioning on the viewer's own board (works for own items and tagged shared items)
  const isOwnerOfItem = actorBoardId === ownerBoard.id;
  const isTaggedRecipient =
    actorBoardId && (item.taggedFriends || []).some((t) => t.boardId === actorBoardId);

  if (!isOwnerOfItem && !isTaggedRecipient) {
    return { status: 403, body: { error: 'Only the owner can edit this board.' } };
  }

  if (isOwnerOfItem && ownerBoard.id === boardId) {
    let contentEdited = false;
    if (typeof patch.x === 'number') item.x = Math.max(-4, Math.min(86, patch.x));
    if (typeof patch.y === 'number') item.y = Math.max(-4, Math.min(86, patch.y));
    if (typeof patch.rotation === 'number')
      item.rotation = Math.max(-25, Math.min(25, patch.rotation));
    if (typeof patch.scale === 'number')
      item.scale = Math.max(0.7, Math.min(1.5, patch.scale));
    if (typeof patch.zIndex === 'number') item.zIndex = patch.zIndex;
    if (typeof patch.hidden === 'boolean') item.hidden = patch.hidden;
    if (typeof patch.text === 'string') {
      const nextText = sanitizePlainText(patch.text, 420);
      if (nextText !== item.text) contentEdited = true;
      item.text = nextText;
    }
    if (typeof patch.caption === 'string') {
      const nextCap = sanitizePlainText(patch.caption, 140);
      if (nextCap !== item.caption) contentEdited = true;
      item.caption = nextCap;
    }
    if (typeof patch.noteShape === 'string' && ALLOWED_NOTE_SHAPES.has(patch.noteShape)) {
      if (patch.noteShape !== item.noteShape) contentEdited = true;
      item.noteShape = patch.noteShape;
    }
    if (patch.duaFor !== undefined && item.specialType === 'dua') {
      const nextDuaFor = sanitizePlainText(patch.duaFor, 60) || null;
      if (nextDuaFor !== item.duaFor) contentEdited = true;
      item.duaFor = nextDuaFor;
    }
    if (patch.revival && item.specialType === 'revival') {
      item.revival = {
        lovedDream: sanitizePlainText(patch.revival.lovedDream, 160),
        newMindset: sanitizePlainText(patch.revival.newMindset, 180),
        firstStep: sanitizePlainText(patch.revival.firstStep, 180),
      };
      contentEdited = true;
    }
    if (typeof patch.imageUrl === 'string' && item.kind === 'photo') {
      const nextImg = patch.imageUrl.trim();
      if (
        nextImg &&
        isValidPhotoDataUrl(nextImg) &&
        nextImg.length <= LIMITS.MAX_PHOTO_CHARS &&
        nextImg !== item.imageUrl
      ) {
        item.imageUrl = nextImg;
        contentEdited = true;
      }
    }
    if (item.kind === 'voice') {
      if (patch.title !== undefined) {
        const nextTitle = sanitizePlainText(patch.title, 60) || null;
        if (nextTitle !== item.title) contentEdited = true;
        item.title = nextTitle;
        item.text = nextTitle || 'Voice Note';
      }
      if (typeof patch.audioData === 'string' && isValidAudioDataUrl(patch.audioData.trim())) {
        const nextAudio = patch.audioData.trim();
        if (nextAudio.length <= LIMITS.MAX_VOICE_CHARS && nextAudio !== item.audioData) {
          item.audioData = nextAudio;
          item.durationSec = Math.max(
            1,
            Math.min(LIMITS.MAX_VOICE_SECONDS, Math.round(Number(patch.durationSec) || item.durationSec || 1))
          );
          contentEdited = true;
        }
      }
    }
    if (Array.isArray(patch.taggedFriends)) {
      const combined = [
        item.text,
        item.caption,
        item.duaFor,
        item.revival?.lovedDream,
        item.revival?.newMindset,
        item.revival?.firstStep,
      ]
        .filter(Boolean)
        .join(' ');
      item.taggedFriends = resolveTaggedFriends(db, ownerBoard, patch.taggedFriends, combined);
    }
    if (contentEdited || patch.markEdited) {
      item.edited = true;
      item.editedAt = new Date().toISOString();
    }
  } else {
    // Save independent placement on the tagged friend's board
    item.sharedPlacements = item.sharedPlacements || {};
    const cur = item.sharedPlacements[boardId] || {
      x: item.x,
      y: item.y,
      rotation: item.rotation,
      scale: item.scale,
      zIndex: item.zIndex,
    };
    if (typeof patch.x === 'number') cur.x = Math.max(-4, Math.min(86, patch.x));
    if (typeof patch.y === 'number') cur.y = Math.max(-4, Math.min(86, patch.y));
    if (typeof patch.rotation === 'number')
      cur.rotation = Math.max(-25, Math.min(25, patch.rotation));
    if (typeof patch.scale === 'number')
      cur.scale = Math.max(0.7, Math.min(1.5, patch.scale));
    if (typeof patch.zIndex === 'number') cur.zIndex = patch.zIndex;
    item.sharedPlacements[boardId] = cur;
  }

  const sanitized = sanitizeItemForPublic(item, ownerBoard, boardId);
  return {
    status: 200,
    changed: true,
    body: compact
      ? { item: sanitized }
      : { item: sanitized, board: buildBoardView(db, boardId, actorBoardId) },
  };
}

export function deleteItemFromBoard(db, boardId, itemId, actorBoardId, { compact = false } = {}) {
  const board = db.boards.find((b) => b.id === boardId);
  if (!board) return { status: 404, body: { error: 'Board not found.' } };
  if (!actorBoardId || actorBoardId !== boardId) {
    return { status: 403, body: { error: 'Only the owner can delete items on this board.' } };
  }
  const idx = board.items.findIndex((i) => i.id === itemId);
  if (idx === -1) return { status: 404, body: { error: 'Item not found.' } };
  board.items.splice(idx, 1);
  return {
    status: 200,
    changed: true,
    body: compact
      ? { deletedId: itemId }
      : { deletedId: itemId, board: buildBoardView(db, board.id, board.id) },
  };
}

export function deleteBoardById(db, boardId, actorBoardId) {
  const idx = db.boards.findIndex((b) => b.id === boardId);
  if (idx === -1) {
    return { status: 404, body: { error: 'Board not found.' } };
  }
  if (!actorBoardId || actorBoardId !== boardId) {
    return { status: 403, body: { error: 'Only the owner can delete this board.' } };
  }

  db.boards.splice(idx, 1);

  // Clean up any friend tags referencing the deleted board
  for (const other of db.boards) {
    for (const item of other.items) {
      if (Array.isArray(item.taggedFriends)) {
        item.taggedFriends = item.taggedFriends.filter((t) => t.boardId !== boardId);
      }
      if (item.sharedPlacements && item.sharedPlacements[boardId]) {
        delete item.sharedPlacements[boardId];
      }
    }
  }

  return {
    status: 200,
    changed: true,
    body: {
      deletedId: boardId,
      ...listBoardsSummary(db),
    },
  };
}

export function cheerOrNoteItem(db, itemId, action) {
  let targetItem = null;
  for (const board of db.boards) {
    const found = board.items.find((i) => i.id === itemId);
    if (found) {
      targetItem = found;
      break;
    }
  }
  if (!targetItem || targetItem.hidden) {
    return { status: 404, body: { error: 'Item not found.' } };
  }

  if (action.type === 'cheer') {
    targetItem.cheers = (targetItem.cheers || 0) + 1;
    return {
      status: 200,
      changed: true,
      body: { id: targetItem.id, cheers: targetItem.cheers, notes: targetItem.notes || [] },
    };
  }

  if (action.type === 'note') {
    const text = sanitizePlainText(action.text, LIMITS.MAX_NOTE_LENGTH);
    const authorName = normalizeName(action.authorName || 'A friend') || 'A friend';
    if (!text) {
      return { status: 400, body: { error: 'Please write a short note.' } };
    }
    targetItem.notes = targetItem.notes || [];
    if (targetItem.notes.length >= LIMITS.MAX_NOTES_PER_ITEM) {
      targetItem.notes.shift();
    }
    targetItem.notes.push({
      id: makeId('nte'),
      authorName,
      text,
      createdAt: new Date().toISOString(),
    });
    return {
      status: 200,
      changed: true,
      body: { id: targetItem.id, cheers: targetItem.cheers || 0, notes: targetItem.notes },
    };
  }

  return { status: 400, body: { error: 'Unknown action.' } };
}

function deterministicGroupDreams(dreams) {
  const buckets = [
    {
      theme: 'Quiet Joy & Inner Peace',
      keywords: ['calm', 'peace', 'rest', 'slow', 'quiet', 'serenity', 'mind', 'sleep', 'morning', 'journal', 'grateful', 'breathe'],
      summary: 'Choosing gentler rhythms, quiet mornings, and space to breathe in 2027.',
    },
    {
      theme: 'Travel & New Horizons',
      keywords: ['travel', 'trip', 'kyoto', 'japan', 'paris', 'sea', 'ocean', 'mountain', 'flight', 'city', 'explore', 'visit', 'summer'],
      summary: 'Stepping into unfamiliar places and collecting sunlight far from routine.',
    },
    {
      theme: 'Craft, Learning & Creation',
      keywords: ['write', 'book', 'paint', 'draw', 'art', 'music', 'guitar', 'piano', 'learn', 'study', 'degree', 'code', 'build', 'create', 'notebook'],
      summary: 'Finishing creative projects, learning deeply, and honoring personal craft.',
    },
    {
      theme: 'Health, Strength & Movement',
      keywords: ['run', 'marathon', 'health', 'gym', 'swim', 'yoga', 'walk', 'strong', 'body', 'cook', 'meal', 'energy'],
      summary: 'Caring for body and energy with steady, joyful habits.',
    },
    {
      theme: 'Love, Friendship & Community',
      keywords: ['friend', 'family', 'love', 'together', 'dinner', 'laugh', 'home', 'community', 'teach', 'help', 'kind'],
      summary: 'Showing up for the people who matter and sharing milestones side by side.',
    },
  ];

  const groupsMap = new Map();
  const ungrouped = [];

  for (const d of dreams) {
    const hay = `${d.text} ${d.caption || ''} ${d.revivalText || ''}`.toLowerCase();
    let matched = null;
    for (const b of buckets) {
      if (b.keywords.some((kw) => hay.includes(kw))) {
        matched = b;
        break;
      }
    }
    if (!matched) {
      ungrouped.push(d);
    } else {
      if (!groupsMap.has(matched.theme)) {
        groupsMap.set(matched.theme, {
          theme: matched.theme,
          summary: matched.summary,
          items: [],
        });
      }
      groupsMap.get(matched.theme).items.push(d);
    }
  }

  if (ungrouped.length > 0) {
    groupsMap.set('Fresh Beginnings & Bold Steps', {
      theme: 'Fresh Beginnings & Bold Steps',
      summary: 'Personal intentions and quiet promises waiting to unfold across 2027.',
      items: ungrouped,
    });
  }

  return Array.from(groupsMap.values());
}

async function generateOneTimeAISummary(dreams) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || dreams.length === 0) {
    return {
      source: 'local-grouping',
      groups: deterministicGroupDreams(dreams),
    };
  }

  try {
    const condensed = dreams.slice(0, 120).map((d, idx) => ({
      i: idx,
      author: d.ownerName,
      kind: d.kind,
      text: (d.text || d.caption || d.revivalText || 'Visual photo dream').slice(0, 160),
    }));

    const prompt = [
      'You are curating a warm, poetic year-end keepsake called "Our 2027 Dreams".',
      'Group these dreams into 3 to 6 uplifting themes. Return STRICT JSON only with no markdown:',
      '{"groups":[{"theme":"Short Title","summary":"One or two warm, calm sentences describing this group.","indices":[0,1]}]}',
      `Dreams: ${JSON.stringify(condensed)}`,
    ].join('\n');

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.5, responseMimeType: 'application/json' },
        }),
      }
    );

    if (!res.ok) throw new Error(`Gemini status ${res.status}`);
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(rawText);
    if (!Array.isArray(parsed?.groups) || parsed.groups.length === 0) {
      throw new Error('Empty groups');
    }

    const used = new Set();
    const groups = parsed.groups
      .map((g) => {
        const items = (g.indices || [])
          .filter((idx) => Number.isInteger(idx) && dreams[idx] && !used.has(idx))
          .map((idx) => {
            used.add(idx);
            return dreams[idx];
          });
        return {
          theme: String(g.theme || 'Shared Dreams').slice(0, 60),
          summary: String(g.summary || '').slice(0, 240),
          items,
        };
      })
      .filter((g) => g.items.length > 0);

    const leftover = dreams.filter((_, idx) => !used.has(idx));
    if (leftover.length > 0) {
      groups.push({
        theme: 'More 2027 Intentions',
        summary: 'Additional hopes and visual wishes pinned for the year ahead.',
        items: leftover,
      });
    }

    return { source: 'gemini-ai', groups };
  } catch {
    return {
      source: 'local-grouping',
      groups: deterministicGroupDreams(dreams),
    };
  }
}

export async function getDeadlinePageData(db, { preview = false } = {}) {
  const deadlineDate = db.settings?.deadlineDate || LIMITS.DEADLINE_DATE;
  const reached = isDeadlineReached(db);

  // Collect all non-hidden items across all boards
  const publicDreams = [];
  const sharedDreams = [];

  for (const board of db.boards) {
    for (const item of board.items) {
      if (item.hidden) continue;
      // Sealed future messages stay sealed until Dec 31, 2027
      const sealed = item.specialType === 'future' && !isFutureUnlocked();
      const revivalLoved = item.revival?.lovedDream || item.revival?.delayed || '';
      const revivalStep = item.revival?.firstStep || item.revival?.newApproach || '';
      const revivalText = item.revival
        ? `Dream I never gave up on: "${revivalLoved}" — ${revivalStep}`
        : '';
      const entry = {
        id: item.id,
        ownerId: board.id,
        ownerName: board.name,
        kind: item.kind,
        specialType: item.specialType || null,
        noteShape: item.noteShape || 'classic',
        text: sealed
          ? 'Sealed message to future self (opens Dec 31, 2027)'
          : item.kind === 'voice'
            ? item.title
              ? `Voice note: ${item.title}`
              : 'Voice note'
            : item.text || revivalText || item.caption || '',
        caption: item.caption || '',
        revivalText,
        imageUrl: item.imageUrl || null,
        cheers: item.cheers || 0,
        taggedFriends: item.taggedFriends || [],
        participants: [
          board.name,
          ...(item.taggedFriends || []).map((t) => t.name),
        ],
      };
      publicDreams.push(entry);
      if (entry.taggedFriends.length > 0) {
        sharedDreams.push(entry);
      }
    }
  }

  const stats = {
    friendsCount: db.boards.length,
    dreamsCount: publicDreams.length,
    sharedDreamsCount: sharedDreams.length,
    deadlineDate,
    isDeadlineReached: reached,
    isPreview: !reached && preview,
  };

  if (!reached && !preview) {
    return {
      status: 200,
      changed: false,
      body: {
        locked: true,
        stats,
        sharedDreams: [],
        groups: [],
      },
    };
  }

  // Run AI grouping ONCE when deadline is reached and cache in db.deadlineSummary
  let changed = false;
  let summaryData = db.deadlineSummary;
  if (reached && !summaryData) {
    const generated = await generateOneTimeAISummary(publicDreams);
    summaryData = {
      generatedAt: new Date().toISOString(),
      source: generated.source,
      groups: generated.groups.map((g) => ({
        theme: g.theme,
        summary: g.summary,
        itemIds: g.items.map((i) => i.id),
      })),
    };
    db.deadlineSummary = summaryData;
    changed = true;
  }

  let groups;
  if (summaryData) {
    const byId = new Map(publicDreams.map((d) => [d.id, d]));
    const mappedIds = new Set();
    groups = summaryData.groups
      .map((g) => {
        const items = (g.itemIds || [])
          .map((id) => byId.get(id))
          .filter(Boolean);
        items.forEach((i) => mappedIds.add(i.id));
        return { theme: g.theme, summary: g.summary, items };
      })
      .filter((g) => g.items.length > 0);
    const unmapped = publicDreams.filter((d) => !mappedIds.has(d.id));
    if (unmapped.length > 0) {
      groups.push({
        theme: 'Newer Dreams',
        summary: 'Pinned reflections added to the wall.',
        items: unmapped,
      });
    }
  } else {
    // Preview before deadline does not lock/burn the one-time AI summary
    groups = deterministicGroupDreams(publicDreams);
  }

  return {
    status: 200,
    changed,
    body: {
      locked: false,
      stats,
      sharedDreams,
      groups,
      generatedAt: summaryData?.generatedAt || null,
    },
  };
}
