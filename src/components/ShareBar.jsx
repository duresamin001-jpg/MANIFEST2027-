import React, { useState } from 'react';
import { Check, Copy, Download, EyeOff, Share2, X } from 'lucide-react';
import { exportBoardAsPng } from '../lib/exportImage';

export function ShareBar({ board, onClose }) {
  const [hideName, setHideName] = useState(false);
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState('');
  const [error, setError] = useState('');

  const shareUrl = window.location.origin;

  const handleNativeShare = async () => {
    setError('');
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Manifest 2027',
          text: 'Create your 2027 vision board and see our dreams together.',
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setError(`Copy this link to share: ${shareUrl}`);
    }
  };

  const handleDownload = async (sizeKey) => {
    if (!board) return;
    setError('');
    setExporting(sizeKey);
    try {
      const blob = await exportBoardAsPng({
        boardName: board.name,
        items: board.items || [],
        sizeKey,
        hideName,
        siteUrl: shareUrl,
      });
      if (!blob) throw new Error('Could not create image.');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `manifest-2027-${sizeKey}.png`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (err) {
      setError(err.message || 'Could not save image.');
    } finally {
      setExporting('');
    }
  };

  return (
    <div className="composer-panel" role="region" aria-label="Share Manifest 2027">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          marginBottom: '0.8rem',
        }}
      >
        <h3
          style={{
            margin: 0,
            fontFamily: 'var(--font-title)',
            fontSize: '1.45rem',
            color: 'var(--gold-bright)',
          }}
        >
          Share & Save as Image
        </h3>
        <button type="button" className="mini-btn" onClick={onClose} aria-label="Close share bar">
          <X size={14} /> Close
        </button>
      </div>

      {error && <div className="status-banner error">{error}</div>}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', alignItems: 'center', marginBottom: '0.85rem' }}>
        <button type="button" className="btn-gold" style={{ padding: '0.5rem 1.05rem', fontSize: '0.88rem' }} onClick={handleNativeShare}>
          {copied ? <Check size={15} /> : <Share2 size={15} />}
          <span>{copied ? 'Link copied' : 'Share invite link'}</span>
        </button>

        <button
          type="button"
          className="btn-silver"
          style={{ padding: '0.45rem 0.9rem', fontSize: '0.84rem' }}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(shareUrl);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 2000);
            } catch {
              setError(`Copy link: ${shareUrl}`);
            }
          }}
        >
          <Copy size={14} /> Copy link
        </button>
      </div>

      {board ? (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.55rem' }}>
            <span style={{ fontSize: '0.84rem', color: 'var(--silver)' }}>
              Save your board as an image (hidden items are never included):
            </span>
            <button
              type="button"
              className="mini-btn"
              style={{
                borderColor: hideName ? 'var(--gold)' : undefined,
                color: hideName ? 'var(--gold-bright)' : undefined,
              }}
              onClick={() => setHideName((h) => !h)}
            >
              <EyeOff size={13} /> {hideName ? 'Name hidden' : 'Hide my name'}
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button
              type="button"
              className="btn-silver"
              disabled={Boolean(exporting)}
              onClick={() => handleDownload('post')}
            >
              <Download size={14} /> {exporting === 'post' ? 'Saving...' : 'Portrait Post (4:5)'}
            </button>
            <button
              type="button"
              className="btn-silver"
              disabled={Boolean(exporting)}
              onClick={() => handleDownload('story')}
            >
              <Download size={14} /> {exporting === 'story' ? 'Saving...' : 'Story / WhatsApp (9:16)'}
            </button>
            <button
              type="button"
              className="btn-silver"
              disabled={Boolean(exporting)}
              onClick={() => handleDownload('wide')}
            >
              <Download size={14} /> {exporting === 'wide' ? 'Saving...' : 'Wide LinkedIn (16:9)'}
            </button>
          </div>
        </div>
      ) : (
        <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
          Open or start your own board to download it in Portrait, Story, or LinkedIn sizes.
        </p>
      )}
    </div>
  );
}
