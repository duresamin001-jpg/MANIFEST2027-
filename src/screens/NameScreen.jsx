import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';

export function NameScreen({ isFull, boardCount, maxBoards, onEnter }) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please type your name.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      await onEnter(name.trim());
    } catch (err) {
      setError(err.message || 'Could not open your board.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="name-card">
      <h1
        style={{
          margin: '0 0 0.45rem',
          fontFamily: 'var(--font-title)',
          fontSize: '2.3rem',
          color: 'var(--gold-bright)',
        }}
      >
        {isFull ? 'The wall is full' : 'What is your name?'}
      </h1>
      <p style={{ margin: '0 0 1.35rem', color: 'var(--text-muted)', fontSize: '0.94rem', lineHeight: 1.5 }}>
        {isFull
          ? `All ${maxBoards} spots on this 2027 wall have been claimed. If you already created a board, type your exact name below to reopen it.`
          : `No sign-up or password. Just your name to open your board (${boardCount} of ${maxBoards} spots used).`}
      </p>

      {error && <div className="status-banner error">{error}</div>}

      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.85rem' }}>
        <input
          type="text"
          className="luxe-input"
          placeholder="Your first name or nickname"
          maxLength={32}
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{ textAlign: 'center', fontSize: '1.05rem' }}
        />

        <button type="submit" className="btn-gold" disabled={busy}>
          <span>{busy ? 'Opening...' : isFull ? 'Reopen my board' : 'Open my 2027 board'}</span>
          <ArrowRight size={17} />
        </button>
      </form>
    </div>
  );
}
