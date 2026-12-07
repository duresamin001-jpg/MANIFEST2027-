import React, { useEffect, useState } from 'react';
import { ArrowLeft, Heart, Pencil, Users } from 'lucide-react';
import { api } from '../lib/api';
import { BoardNameEditor } from '../components/BoardNameEditor';
import { Pinboard } from '../components/Pinboard';

export function FriendsWallScreen({ boardsSummary, currentBoardId, onRenameBoard, onEditMyBoard }) {
  const [selectedBoard, setSelectedBoard] = useState(null);
  const [loadingBoard, setLoadingBoard] = useState(false);
  const [error, setError] = useState('');

  const openFriendBoard = async (boardId) => {
    setError('');
    setLoadingBoard(true);
    try {
      const res = await api.getBoard(boardId, currentBoardId);
      setSelectedBoard(res.board);
    } catch (err) {
      setError(err.message || 'Could not open that board.');
    } finally {
      setLoadingBoard(false);
    }
  };

  useEffect(() => {
    setSelectedBoard(null);
  }, [boardsSummary.boardCount]);

  const handleCheer = async (itemId) => {
    try {
      const updated = await api.reactToItem(itemId, { type: 'cheer' });
      setSelectedBoard((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((it) =>
                it.id === itemId ? { ...it, cheers: updated.cheers } : it
              ),
            }
          : prev
      );
    } catch {
      // ignore transient error
    }
  };

  const handleNote = async (itemId, text, authorName) => {
    const updated = await api.reactToItem(itemId, {
      type: 'note',
      text,
      authorName: authorName || 'A friend',
    });
    setSelectedBoard((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((it) =>
              it.id === itemId ? { ...it, notes: updated.notes } : it
            ),
          }
        : prev
    );
  };

  if (selectedBoard) {
    return (
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            marginBottom: '1rem',
          }}
        >
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setSelectedBoard(null)}
              >
                <ArrowLeft size={15} /> Back to Friends Wall
              </button>
              {selectedBoard.id === currentBoardId && onEditMyBoard && (
                <button
                  type="button"
                  className="btn-gold"
                  style={{ padding: '0.42rem 0.95rem', fontSize: '0.84rem' }}
                  onClick={onEditMyBoard}
                >
                  <Pencil size={14} /> Edit my board
                </button>
              )}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.55rem' }}>
              <h1
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-title)',
                  fontSize: 'clamp(1.85rem, 4vw, 2.5rem)',
                  color: 'var(--gold-bright)',
                }}
              >
                {selectedBoard.name}’s Manifest 2027
              </h1>
              {selectedBoard.id === currentBoardId && onRenameBoard && (
                <BoardNameEditor
                  currentName={selectedBoard.name}
                  onSaveName={async (nextName) => {
                    const updated = await onRenameBoard(nextName);
                    if (updated) setSelectedBoard(updated);
                  }}
                />
              )}
            </div>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
              Tap any card to cheer or leave one short encouraging note
            </p>
          </div>
        </div>

        {error && <div className="status-banner error">{error}</div>}

        <Pinboard
          items={selectedBoard.items || []}
          editable={false}
          onCheerItem={handleCheer}
          onAddNote={handleNote}
        />
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: '1.2rem' }}>
        <h1
          style={{
            margin: 0,
            fontFamily: 'var(--font-title)',
            fontSize: 'clamp(2rem, 5vw, 2.8rem)',
            color: 'var(--gold-bright)',
          }}
        >
          Friends Wall
        </h1>
        <p style={{ margin: '0.3rem 0 0', color: 'var(--text-muted)', fontSize: '0.93rem' }}>
          {boardsSummary.boardCount} of {boardsSummary.maxBoards} boards on the wall · Tap any tile to read and cheer
        </p>
      </div>

      {error && <div className="status-banner error">{error}</div>}
      {loadingBoard && <div className="status-banner">Opening board...</div>}

      {boardsSummary.boards.length === 0 ? (
        <div className="step-card" style={{ textAlign: 'center', padding: '2rem' }}>
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>
            No boards yet. Be the first to start one.
          </p>
        </div>
      ) : (
        <div className="wall-grid">
          {boardsSummary.boards.map((b) => {
            const isMine = Boolean(currentBoardId && b.id === currentBoardId);
            return (
              <div
                key={b.id}
                role="button"
                tabIndex={0}
                className={`wall-tile ${isMine ? 'wall-tile--mine' : ''}`}
                onClick={() => openFriendBoard(b.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openFriendBoard(b.id);
                  }
                }}
              >
                <div className="wall-tile-header">
                  <h2 className="wall-tile-title">{b.name}</h2>
                  {isMine && <span className="my-board-badge">My board</span>}
                </div>

                <div className="wall-tile-meta">
                  <span>{b.itemCount} pinned</span>
                  {b.sharedCount > 0 && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: 'var(--gold-bright)' }}>
                      <Users size={13} /> {b.sharedCount} shared
                    </span>
                  )}
                  {b.cheersTotal > 0 && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      <Heart size={13} /> {b.cheersTotal}
                    </span>
                  )}
                </div>

                <div className="wall-tile-preview">
                  {b.previewItems.length === 0 ? (
                    <span className="preview-chip">Fresh velvet board</span>
                  ) : (
                    b.previewItems.map((p) =>
                      p.kind === 'photo' && p.imageUrl ? (
                        <img
                          key={p.id}
                          src={p.imageUrl}
                          alt={p.caption || 'Vision photo'}
                          className="preview-thumb"
                        />
                      ) : (
                        <span key={p.id} className="preview-chip">
                          {p.text || 'Dream slip'}
                        </span>
                      )
                    )
                  )}
                </div>

                {isMine && onEditMyBoard && (
                  <div className="wall-tile-actions">
                    <button
                      type="button"
                      className="btn-gold edit-my-board-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditMyBoard();
                      }}
                    >
                      <Pencil size={13} /> Edit my board
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
