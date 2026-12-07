import React, { useCallback, useEffect, useState } from 'react';
import { APP_CONFIG } from './config';
import { api, clearSession, getSavedSession, saveSession } from './lib/api';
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
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [bannerError, setBannerError] = useState('');
  const [postedCelebration, setPostedCelebration] = useState(null);
  const [tiltAsked, setTiltAsked] = useState(false);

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

  const handleStickItem = async (payload) => {
    if (!myBoard) return;
    const res = await api.addItem(myBoard.id, payload, myBoard.id);
    setMyBoard(res.board);
    if (res.item?.id) {
      setJustAddedId(res.item.id);
      window.setTimeout(() => setJustAddedId(null), 1100);
    }
    loadSummary();
  };

  const handleUpdateItem = async (itemId, patch) => {
    if (!myBoard) return;
    // Optimistic update for responsive dragging
    setMyBoard((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
          }
        : prev
    );
    try {
      const res = await api.updateItem(myBoard.id, itemId, patch, myBoard.id);
      setMyBoard(res.board);
      loadSummary();
    } catch (err) {
      setBannerError(err.message || 'Could not save position.');
      refreshMyBoard(myBoard.id);
    }
  };

  const handleSaveEdit = async (itemId, payload) => {
    if (!myBoard) return;
    const res = await api.updateItem(myBoard.id, itemId, payload, myBoard.id);
    setMyBoard(res.board);
    setJustAddedId(itemId);
    window.setTimeout(() => setJustAddedId(null), 1100);
    loadSummary();
  };

  const handleDeleteItem = async (itemId) => {
    if (!myBoard) return;
    try {
      const res = await api.deleteItem(myBoard.id, itemId, myBoard.id);
      setMyBoard(res.board);
      loadSummary();
    } catch (err) {
      setBannerError(err.message || 'Could not remove item.');
    }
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
        onNavigate={(next) => {
          setBannerError('');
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
