import React, { useState } from 'react';
import { Lightbulb, Plus, RefreshCw, Send, Trash2, Users } from 'lucide-react';
import { BoardNameEditor } from '../components/BoardNameEditor';
import { ItemComposer } from '../components/ItemComposer';
import { Pinboard } from '../components/Pinboard';
import { GenerateIdeasContent } from '../components/GenerateIdeas';

export function MyBoardScreen({
  board,
  friendsList,
  justAddedId,
  selectedId,
  onSelectId,
  saveState,
  onStickItem,
  onUpdateItem,
  onSaveEdit,
  onDeleteItem,
  onDeleteBoard,
  onRenameBoard,
  onPostToWall,
  onRefresh,
  onSwitchName,
}) {
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [confirmDeleteBoard, setConfirmDeleteBoard] = useState(false);
  const [deletingBoard, setDeletingBoard] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [mobileIdeasOpen, setMobileIdeasOpen] = useState(false);

  if (!board) return null;

  const handleConfirmDelete = async () => {
    setDeleteError('');
    setDeletingBoard(true);
    try {
      await onDeleteBoard();
    } catch (err) {
      setDeleteError(err.message || 'Could not delete this board.');
      setDeletingBoard(false);
    }
  };

  return (
    <div>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          marginBottom: '1rem',
        }}
      >
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.55rem' }}>
            <h1
              style={{
                margin: 0,
                fontFamily: 'var(--font-title)',
                fontSize: 'clamp(1.9rem, 4.5vw, 2.7rem)',
                color: 'var(--gold-bright)',
              }}
            >
              {board.name}’s Manifest 2027
            </h1>
            {onRenameBoard && (
              <BoardNameEditor currentName={board.name} onSaveName={onRenameBoard} />
            )}
            {saveState && saveState.status !== 'idle' && (
              <span
                role="status"
                className={`save-pill is-${saveState.status}`}
              >
                {saveState.status === 'saving' && 'Saving...'}
                {saveState.status === 'saved' && '✓ Saved'}
                {saveState.status === 'retrying' &&
                  (saveState.errorMessage || 'Offline · retrying...')}
                {saveState.status === 'error' &&
                  (saveState.errorMessage || 'Could not save')}
              </span>
            )}
          </div>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
            Drag items to move · Tap any item to edit, tilt, resize, hide, or delete · Tag @friend to share
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
          <button
            type="button"
            className="btn-gold"
            style={{ padding: '0.55rem 1.15rem', fontSize: '0.9rem' }}
            onClick={() => {
              setEditingItem(null);
              setComposerOpen((o) => !o);
            }}
          >
            <Plus size={16} />
            <span>{composerOpen && !editingItem ? 'Close box' : 'Add to my board'}</span>
          </button>

          <button
            type="button"
            className="btn-silver"
            style={{ padding: '0.5rem 0.95rem', fontSize: '0.86rem' }}
            onClick={onPostToWall}
          >
            <Send size={14} /> Post to Friends Wall
          </button>

          <button
            type="button"
            className="btn-ghost mobile-ideas-trigger"
            onClick={() => setMobileIdeasOpen((o) => !o)}
          >
            <Lightbulb size={14} /> Generate Ideas
          </button>

          <button type="button" className="btn-ghost" onClick={onRefresh} title="Refresh board">
            <RefreshCw size={14} />
          </button>

          <button type="button" className="btn-ghost" onClick={onSwitchName}>
            <Users size={14} /> Switch name
          </button>

          <button
            type="button"
            className="btn-ghost danger-ghost"
            onClick={() => setConfirmDeleteBoard((c) => !c)}
          >
            <Trash2 size={14} /> Delete my board
          </button>
        </div>
      </div>

      {confirmDeleteBoard && (
        <div
          className="status-banner"
          role="region"
          aria-label="Confirm board deletion"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.7rem',
          }}
        >
          <span>Delete this board? This cannot be undone.</span>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              className="mini-btn"
              disabled={deletingBoard}
              onClick={() => setConfirmDeleteBoard(false)}
            >
              Keep my board
            </button>
            <button
              type="button"
              className="mini-btn danger"
              disabled={deletingBoard}
              onClick={handleConfirmDelete}
              style={{ borderColor: '#ef8a9b', color: '#ffd5de' }}
            >
              {deletingBoard ? 'Deleting...' : 'Yes, delete board'}
            </button>
          </div>
        </div>
      )}

      {deleteError && <div className="status-banner error">{deleteError}</div>}

      <div className="board-with-ideas">
        <div className="board-main-col">
          {(composerOpen || editingItem) && (
            <ItemComposer
              friendsList={friendsList}
              currentBoardId={board.id}
              editingItem={editingItem}
              onStickItem={async (payload) => {
                await onStickItem(payload);
                setComposerOpen(false);
              }}
              onSaveEdit={async (itemId, payload) => {
                await onSaveEdit(itemId, payload);
                setEditingItem(null);
                setComposerOpen(false);
              }}
              onCancel={() => {
                setEditingItem(null);
                setComposerOpen(false);
              }}
            />
          )}

          <Pinboard
            items={board.items || []}
            editable
            justAddedId={justAddedId}
            selectedId={selectedId}
            onSelectId={onSelectId}
            onUpdateItem={onUpdateItem}
            onEditItem={(item) => {
              setEditingItem(item);
              setComposerOpen(true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onDeleteItem={onDeleteItem}
          />
        </div>

        {/* Desktop / laptop side Generate Ideas section */}
        <aside className="ideas-desktop-aside" aria-label="Generate Ideas">
          <GenerateIdeasContent />
        </aside>
      </div>

      {/* Mobile slide-up Generate Ideas panel */}
      {mobileIdeasOpen && (
        <div
          className="ideas-mobile-sheet"
          role="region"
          aria-label="Generate Ideas mobile panel"
        >
          <GenerateIdeasContent onClose={() => setMobileIdeasOpen(false)} />
        </div>
      )}
    </div>
  );
}
