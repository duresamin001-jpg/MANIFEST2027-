import React, { useCallback, useEffect, useRef, useState } from 'react';
import { APP_CONFIG } from './config';
import { api, clearSession, getSavedSession, saveSession } from './lib/api';
import { createSaveQueue } from './lib/saveQueue';
import { soundEngine } from './lib/sound';
import { CosmicBackdrop } from './components/CosmicBackdrop';
import { Header } from './components/Header';
import { ShareBar } from './components/ShareBar';
import { HomeScreen } from './screens/HomeScreen';
import { NameScreen } from './screens/NameScreen';
import { MyBoardScreen } from './screens/MyBoardScreen';
import { FriendsWallScreen } from './screens/FriendsWallScreen';
import { DeadlineScreen } from './screens/DeadlineScreen';

export function App() {
  const [screen, setScreen] = useState('home');
  const [boardsSummary, setBoardsSummary] = useState({
    maxBoards: APP_CONFIG.maxBoards,
    boardCount: 0,
    isFull: false,
    deadlineDate: APP_CONFIG.deadlineDate,
    boards: [],
  });
  const [myBoard, setMyBoard] = useState(null);
  const [justAddedId, setJustAddedId] = useState(null);
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [bannerError, setBannerError] = useState('');
  const [postedCelebration, setPostedCelebration] = useState(null);
  const [tiltAsked, setTiltAsked] = useState(false);
  const [saveState, setSaveState] = useState({ status: 'idle', errorMessage: '', pendingCount: 0 });
  const myBoardIdRef = useRef(null);
  myBoardIdRef.current = myBoard?.id || null;

  const saveQueueRef = useRef(null);
  if (!saveQueueRef.current) {
    saveQueueRef.current = createSaveQueue({
      onItemIdResolved: (tempId, serverItem) => {
        setMyBoard((prev) =>
          prev
            ? {
                ...prev,
                items: prev.items.map((it) =>
                  it.id === tempId
                    ? { ...it, id: serverItem.id, dateStamp: serverItem.dateStamp || it.dateStamp }
                    : it
                ),
              }
            : prev
        );
        setJustAddedId((cur) => (cur === tempId ? serverItem.id : cur));
        setSelectedItemId((cur) => (cur === tempId ? serverItem.id : cur));
      },
      onServerError: (msg, job) => {
        setBannerError(msg);
        if (job?.type === 'add' && myBoardIdRef.current) {
          setMyBoard((prev) =>
            prev
              ? { ...prev, items: prev.items.filter((it) => it.id !== job.tempId) }
              : prev
          );
        }
      },
      onSyncStateChange: (next) => setSaveState(next),
    });
  }

  useEffect(() => () => saveQueueRef.current?.destroy(), []);

  const loadSummary = useCallback(async () => {
    try {
      const summary = await api.listBoards();
      setBoardsSummary(summary);
      return summary;
    } catch {
      return null;
    }
  }, []);

  const refreshMyBoard = useCallback(async (boardId) => {
    if (!boardId) return;
    try {
      const res = await api.getBoard(boardId, boardId);
      setMyBoard(res.board);
    } catch {
      clearSession();
      setMyBoard(null);
    }
  }, []);

  useEffect(() => {
    loadSummary();
    const saved = getSavedSession();
    if (saved?.boardId) {
      refreshMyBoard(saved.boardId);
    }
  }, [loadSummary, refreshMyBoard]);

  const triggerPostCelebration = useCallback((board) => {
    if (!board?.id || !board?.name) return;
    const key = `manifest_2027_celebrated_${board.id}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, '1');
    } catch {
      // ignore storage issues
    }
    setPostedCelebration({ id: Date.now(), name: board.name });
  }, []);

  const handleEnterName = async (name) => {
    const res = await api.enterBoard(name);
    setMyBoard(res.board);
    saveSession(res.board);
    await loadSummary();
    setScreen('my-board');
  };

  const formatLocalStamp = () => {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, '0');
    const mon = d.toLocaleString('en-US', { month: 'short' }).toUpperCase();
    const yr = String(d.getFullYear()).slice(-2);
    return `${day} ${mon} ${yr}`;
  };

  const handleStickItem = async (payload) => {
    if (!myBoard) return;
    const ownItems = (myBoard.items || []).filter((i) => !i.isSharedCopy);
    if (ownItems.length >= APP_CONFIG.maxItemsPerBoard) {
      throw new Error(`This board already has ${APP_CONFIG.maxItemsPerBoard} items so the shared wall stays fast.`);
    }
    if (payload.kind === 'voice' && ownItems.filter((i) => i.kind === 'voice').length >= 3) {
      throw new Error('You can add up to 3 voice notes on your board so everything stays fast.');
    }

    setBannerError('');
    const boardId = myBoard.id;
    const idx = ownItems.length;
    const col = idx % 3;
    const row = Math.floor(idx / 3) % 3;
    const maxZ = (myBoard.items || []).reduce((m, i) => Math.max(m, i.zIndex || 1), 1);
    const tempId = `tmp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const x = 6 + col * 28 + (idx % 2) * 4;
    const y = 6 + row * 27 + (idx % 3) * 3;
    const rotation = ((idx % 7) - 3) * 2.2;
    const pinStyle = payload.kind === 'photo' ? (idx % 2 === 0 ? 'clip' : 'pin') : 'tape';

    const optimisticItem = {
      id: tempId,
      kind: payload.kind || 'message',
      specialType: payload.specialType || null,
      noteShape: payload.noteShape || 'classic',
      duaFor: payload.duaFor || null,
      text: payload.kind === 'voice' ? (payload.title || 'Voice Note') : payload.text || '',
      title: payload.title || null,
      caption: payload.caption || '',
      imageUrl: payload.imageUrl || null,
      audioData: payload.audioData || null,
      durationSec: payload.durationSec || 0,
      credit: payload.credit || null,
      revival: payload.revival || null,
      taggedFriends: payload.taggedFriends || [],
      hidden: Boolean(payload.hidden),
      x,
      y,
      rotation,
      scale: 1,
      pinStyle,
      zIndex: maxZ + 1,
      dateStamp: formatLocalStamp(),
      cheers: 0,
      notes: [],
      ownerId: boardId,
      ownerName: myBoard.name,
      isSharedCopy: false,
    };

    // Show immediately on the board (<50ms) and save in the background
    setMyBoard((prev) =>
      prev ? { ...prev, items: [...(prev.items || []), optimisticItem] } : prev
    );
    setJustAddedId(tempId);
    window.setTimeout(() => setJustAddedId((cur) => (cur === tempId ? null : cur)), 1100);

    const serverPayload = { ...payload, x, y, rotation, scale: 1, pinStyle };
    saveQueueRef.current.enqueueAdd(tempId, serverPayload, () =>
      api.addItem(boardId, serverPayload, boardId)
    );
  };

  const handleUpdateItem = (itemId, patch, options = {}) => {
    if (!myBoard) return;
    const boardId = myBoard.id;
    setMyBoard((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
          }
        : prev
    );
    saveQueueRef.current.enqueuePatch(
      itemId,
      patch,
      (resolvedId, mergedPatch) => api.updateItem(boardId, resolvedId, mergedPatch, boardId),
      options
    );
  };

  const handleSaveEdit = async (itemId, payload) => {
    if (!myBoard) return;
    setBannerError('');
    const boardId = myBoard.id;
    const editedAt = new Date().toISOString();
    setMyBoard((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((it) =>
              it.id === itemId
                ? {
                    ...it,
                    ...payload,
                    text:
                      payload.kind === 'voice'
                        ? payload.title || 'Voice Note'
                        : payload.text !== undefined
                          ? payload.text
                          : it.text,
                    edited: true,
                    editedAt,
                  }
                : it
            ),
          }
        : prev
    );
    setJustAddedId(itemId);
    window.setTimeout(() => setJustAddedId((cur) => (cur === itemId ? null : cur)), 1100);

    saveQueueRef.current.enqueueEdit(itemId, payload, (resolvedId, p) =>
      api.updateItem(boardId, resolvedId, p, boardId)
    );
  };

  const handleDeleteItem = (itemId) => {
    if (!myBoard) return;
    const boardId = myBoard.id;
    setBannerError('');
    setMyBoard((prev) =>
      prev ? { ...prev, items: prev.items.filter((it) => it.id !== itemId) } : prev
    );
    saveQueueRef.current.enqueueDelete(itemId, (resolvedId) =>
      api.deleteItem(boardId, resolvedId, boardId)
    );
  };

  const handleDeleteBoard = async () => {
    if (!myBoard) return;
    const deletedId = myBoard.id;
    await api.deleteBoard(deletedId, deletedId);
    try {
      localStorage.removeItem(`manifest_2027_celebrated_${deletedId}`);
    } catch {
      // ignore storage issues
    }
    clearSession();
    setMyBoard(null);
    await loadSummary();
    setScreen('home');
  };

  const handleRenameBoard = async (nextName) => {
    if (!myBoard) return null;
    const res = await api.renameBoard(myBoard.id, nextName, myBoard.id);
    setMyBoard(res.board);
    saveSession(res.board);
    setPostedCelebration((prev) =>
      prev ? { ...prev, name: res.board.name } : prev
    );
    await loadSummary();
    return res.board;
  };

  const handleToggleMusic = () => {
    const next = soundEngine.toggleMusic();
    setMusicPlaying(next);
  };

  const handlePostToWall = async () => {
    if (!myBoard) return;
    await saveQueueRef.current.flushDebouncedAndWait(4500);
    await loadSummary();
    if ((myBoard.items || []).some((it) => !it.hidden)) {
      triggerPostCelebration(myBoard);
    }
    setScreen('friends');
  };

  const handleRequestTilt = async () => {
    setTiltAsked(true);
    if (
      typeof window !== 'undefined' &&
      window.DeviceOrientationEvent &&
      typeof window.DeviceOrientationEvent.requestPermission === 'function'
    ) {
      try {
        await window.DeviceOrientationEvent.requestPermission();
      } catch {
        // skip quietly if not allowed
      }
    }
  };

  const needsIosTiltBtn =
    !tiltAsked &&
    typeof window !== 'undefined' &&
    window.matchMedia?.('(max-width: 768px)').matches &&
    window.DeviceOrientationEvent &&
    typeof window.DeviceOrientationEvent.requestPermission === 'function';

  return (
    <>
      <CosmicBackdrop postedCelebration={postedCelebration} />
      <div className="app-shell">
        <Header
        currentScreen={screen}
        onNavigate={async (next) => {
          setBannerError('');
          if (next === 'friends' || next === 'deadline') {
            await saveQueueRef.current.flushDebouncedAndWait(3500);
          }
          setScreen(next);
          if (next === 'friends') loadSummary();
        }}
        hasBoard={Boolean(myBoard)}
        musicPlaying={musicPlaying}
        onToggleMusic={handleToggleMusic}
        onOpenShare={() => setShareOpen((s) => !s)}
      />

      <main className="page-container">
        {bannerError && (
          <div className="status-banner error" role="alert">
            {bannerError}
          </div>
        )}

        {shareOpen && <ShareBar board={myBoard} onClose={() => setShareOpen(false)} />}

        {screen === 'home' && (
          <HomeScreen
            hasBoard={Boolean(myBoard)}
            boardCount={boardsSummary.boardCount}
            maxBoards={boardsSummary.maxBoards}
            deadlineDate={boardsSummary.deadlineDate}
            onStartBoard={() => setScreen(myBoard ? 'my-board' : 'name')}
          />
        )}

        {screen === 'name' && (
          <NameScreen
            isFull={boardsSummary.isFull}
            boardCount={boardsSummary.boardCount}
            maxBoards={boardsSummary.maxBoards}
            onEnter={handleEnterName}
          />
        )}

        {screen === 'my-board' && (
          <MyBoardScreen
            board={myBoard}
            friendsList={boardsSummary.boards}
            justAddedId={justAddedId}
            selectedId={selectedItemId}
            onSelectId={setSelectedItemId}
            saveState={saveState}
            onStickItem={handleStickItem}
            onUpdateItem={handleUpdateItem}
            onSaveEdit={handleSaveEdit}
            onDeleteItem={handleDeleteItem}
            onDeleteBoard={handleDeleteBoard}
            onRenameBoard={handleRenameBoard}
            onPostToWall={handlePostToWall}
            onRefresh={() => myBoard && refreshMyBoard(myBoard.id)}
            onSwitchName={() => setScreen('name')}
          />
        )}

        {screen === 'friends' && (
          <FriendsWallScreen
            boardsSummary={boardsSummary}
            currentBoardId={myBoard?.id || null}
            onRenameBoard={handleRenameBoard}
            onEditMyBoard={() => setScreen('my-board')}
          />
        )}

        {screen === 'deadline' && <DeadlineScreen />}
      </main>

      <footer className="site-footer">
        {needsIosTiltBtn && (
          <p style={{ marginBottom: '0.55rem' }}>
            <button type="button" className="mini-btn" onClick={handleRequestTilt}>
              Enable gentle sky tilt (optional)
            </button>
          </p>
        )}
        <p>
          <strong>Manifest 2027</strong> · Deadline: {APP_CONFIG.deadlineLabel} · Max{' '}
          {APP_CONFIG.maxBoards} boards
        </p>
        <p>
          Artwork credits: Example scenes illustrated in-app; uploaded photos belong to their owners.
        </p>
        <p>
          Privacy note: Temporary 2027 wall with no accounts or tracking. Hidden items stay private to you and never appear on the Friends Wall, shared images, or the deadline page.
        </p>
      </footer>
      </div>
    </>
  );
}
export default App;
