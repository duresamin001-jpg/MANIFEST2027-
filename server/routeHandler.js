import {
  addItemToBoard,
  buildBoardView,
  cheerOrNoteItem,
  deleteBoardById,
  deleteItemFromBoard,
  enterBoardByName,
  getDeadlinePageData,
  listBoardsSummary,
  renameBoardById,
  updateItemOnBoard,
} from './boardStore.js';

export async function handleApiRequest({
  method,
  pathname,
  query = {},
  body = {},
  headers = {},
  loadDb,
  saveDb,
}) {
  const path = pathname.replace(/^\/\.netlify\/functions\/api/, '').replace(/^\/api/, '') || '/';
  const actorBoardId = headers['x-board-id'] || headers['X-Board-Id'] || query.viewerId || null;

  const db = await loadDb();

  // GET /api/boards
  if (method === 'GET' && path === '/boards') {
    return { status: 200, body: listBoardsSummary(db) };
  }

  // POST /api/boards/enter
  if (method === 'POST' && path === '/boards/enter') {
    const res = enterBoardByName(db, body.name);
    if (res.changed) await saveDb(db);
    return { status: res.status, body: res.body };
  }

  // GET, PATCH, or DELETE /api/boards/:id
  const boardMatch = path.match(/^\/boards\/([^/]+)$/);
  if (boardMatch) {
    const boardId = decodeURIComponent(boardMatch[1]);
    if (method === 'GET') {
      const view = buildBoardView(db, boardId, actorBoardId);
      if (!view) return { status: 404, body: { error: 'Board not found.' } };
      return { status: 200, body: { board: view } };
    }
    if (method === 'PATCH') {
      const res = renameBoardById(db, boardId, body.name, actorBoardId);
      if (res.changed) await saveDb(db);
      return { status: res.status, body: res.body };
    }
    if (method === 'DELETE') {
      const res = deleteBoardById(db, boardId, actorBoardId);
      if (res.changed) await saveDb(db);
      return { status: res.status, body: res.body };
    }
  }

  const compact = query.compact === '1' || headers['x-compact'] === '1';

  // POST /api/boards/:id/items
  const itemsMatch = path.match(/^\/boards\/([^/]+)\/items$/);
  if (method === 'POST' && itemsMatch) {
    const boardId = decodeURIComponent(itemsMatch[1]);
    const res = addItemToBoard(db, boardId, body, { compact });
    if (res.changed) await saveDb(db);
    return { status: res.status, body: res.body };
  }

  // PATCH or DELETE /api/boards/:id/items/:itemId
  const itemMatch = path.match(/^\/boards\/([^/]+)\/items\/([^/]+)$/);
  if (itemMatch) {
    const boardId = decodeURIComponent(itemMatch[1]);
    const itemId = decodeURIComponent(itemMatch[2]);
    if (method === 'PATCH') {
      const res = updateItemOnBoard(db, boardId, itemId, body, actorBoardId || boardId, { compact });
      if (res.changed) await saveDb(db);
      return { status: res.status, body: res.body };
    }
    if (method === 'DELETE') {
      const res = deleteItemFromBoard(db, boardId, itemId, actorBoardId, { compact });
      if (res.changed) await saveDb(db);
      return { status: res.status, body: res.body };
    }
  }

  // POST /api/items/:itemId/react (cheer or note)
  const reactMatch = path.match(/^\/items\/([^/]+)\/react$/);
  if (method === 'POST' && reactMatch) {
    const itemId = decodeURIComponent(reactMatch[1]);
    const res = cheerOrNoteItem(db, itemId, body);
    if (res.changed) await saveDb(db);
    return { status: res.status, body: res.body };
  }

  // GET /api/deadline
  if (method === 'GET' && path === '/deadline') {
    const preview = query.preview === '1' || query.preview === 'true';
    const res = await getDeadlinePageData(db, { preview });
    if (res.changed) await saveDb(db);
    return { status: res.status, body: res.body };
  }

  return { status: 404, body: { error: 'Not found' } };
}
