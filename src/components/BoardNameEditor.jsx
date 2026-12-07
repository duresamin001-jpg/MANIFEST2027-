import React, { useEffect, useRef, useState } from 'react';
import { Check, Pencil, X } from 'lucide-react';

/**
 * Shared inline board-name editor for the board title row on My Board and Friends Wall.
 */
export function BoardNameEditor({ currentName = '', onSaveName }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(currentName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const noticeTimerRef = useRef(null);

  useEffect(() => {
    setDraft(currentName);
    setOpen(false);
    setError('');
  }, [currentName]);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleaned = draft.trim().replace(/\s+/g, ' ');
    if (!cleaned) {
      setError('Please type a name first.');
      return;
    }
    if (Array.from(cleaned).length > 20) {
      setError('Please keep the name within 20 characters.');
      return;
    }
    if (cleaned === currentName) {
      setOpen(false);
      setError('');
      return;
    }

    setBusy(true);
    setError('');
    try {
      await onSaveName(cleaned);
      setOpen(false);
      setSavedNotice(true);
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = window.setTimeout(() => setSavedNotice(false), 3800);
    } catch (err) {
      setError(err.message || 'Could not update your board name.');
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="mini-btn"
          style={{ verticalAlign: 'middle' }}
          onClick={() => {
            setDraft(currentName);
            setError('');
            setSavedNotice(false);
            setOpen(true);
          }}
        >
          <Pencil size={12} /> Edit name
        </button>
        {savedNotice && (
          <span
            role="status"
            style={{
              fontSize: '0.78rem',
              color: 'var(--gold-bright)',
              padding: '0.18rem 0.55rem',
              borderRadius: 999,
              background: 'rgba(228, 195, 120, 0.14)',
              border: '1px solid rgba(228, 195, 120, 0.35)',
            }}
          >
            Name updated
          </span>
        )}
      </span>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-label="Edit board name"
      style={{
        display: 'grid',
        gap: '0.4rem',
        marginTop: '0.45rem',
        padding: '0.55rem 0.7rem',
        borderRadius: 12,
        background: 'rgba(20, 10, 36, 0.72)',
        border: '1px solid rgba(228, 195, 120, 0.36)',
        maxWidth: 360,
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
        <input
          type="text"
          dir="auto"
          className="luxe-input"
          aria-label="Board name"
          maxLength={20}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          style={{ flex: '1 1 150px', padding: '0.38rem 0.65rem', fontSize: '0.88rem' }}
          autoFocus
        />
        <button
          type="submit"
          className="btn-gold"
          disabled={busy}
          style={{ padding: '0.38rem 0.78rem', fontSize: '0.82rem' }}
        >
          <Check size={13} /> {busy ? 'Saving...' : 'Save'}
        </button>
        <button
          type="button"
          className="mini-btn"
          disabled={busy}
          onClick={() => {
            setOpen(false);
            setError('');
            setDraft(currentName);
          }}
        >
          <X size={12} /> Cancel
        </button>
      </div>
      {error && (
        <span style={{ fontSize: '0.78rem', color: '#ffd5de' }} role="alert">
          {error}
        </span>
      )}
    </form>
  );
}
