import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, EyeOff, Share2, X } from 'lucide-react';
import { EXPORT_SIZES, exportBoardAsPng } from '../lib/exportImage';

const SIZE_ORDER = ['post', 'story', 'wide', 'square'];

export function ShareBar({ board, onClose }) {
  const [sizeKey, setSizeKey] = useState('post');
  const [hideName, setHideName] = useState(false);
  const [copied, setCopied] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [preview, setPreview] = useState(null); // { url, blob, sizeKey, width, height, totalItems }
  const previewUrlRef = useRef('');

  const shareUrl = window.location.origin;

  const revokePreview = (url) => {
    if (url && url.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // ignore
      }
    }
  };

  useEffect(() => {
    return () => revokePreview(previewUrlRef.current);
  }, []);

  // Generate a small preview automatically when board, sizeKey, or hideName changes
  useEffect(() => {
    if (!board) {
      revokePreview(previewUrlRef.current);
      previewUrlRef.current = '';
      setPreview(null);
      return undefined;
    }

    let cancelled = false;
    setRendering(true);
    setError('');

    exportBoardAsPng({
      boardName: board.name,
      items: board.items || [],
      sizeKey,
      hideName,
      siteUrl: shareUrl,
    })
      .then((res) => {
        if (cancelled) return;
        const blob = res instanceof Blob ? res : res?.blob;
        if (!blob) throw new Error('Could not create image preview.');
        const nextUrl = URL.createObjectURL(blob);
        revokePreview(previewUrlRef.current);
        previewUrlRef.current = nextUrl;

        const failedCount = res?.failedPhotoCount || 0;
        setWarning(
          failedCount > 0
            ? `${failedCount} photo${failedCount === 1 ? ' could' : 's could'} not be loaded directly, so a soft placeholder was shown.`
            : ''
        );
        setPreview({
          url: nextUrl,
          blob,
          sizeKey,
          width: res?.width || EXPORT_SIZES[sizeKey]?.width || 1080,
          height: res?.height || EXPORT_SIZES[sizeKey]?.height || 1350,
          totalItems: res?.totalItems ?? (board.items || []).filter((i) => !i.hidden).length,
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err?.message || 'Could not create board preview. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setRendering(false);
      });

    return () => {
      cancelled = true;
    };
  }, [board, board?.name, board?.items, sizeKey, hideName, shareUrl]);

  const handleNativeShareLink = async () => {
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

  const renderFreshIfNeeded = async () => {
    if (preview?.blob && preview.sizeKey === sizeKey && !rendering) {
      return preview.blob;
    }
    const res = await exportBoardAsPng({
      boardName: board.name,
      items: board.items || [],
      sizeKey,
      hideName,
      siteUrl: shareUrl,
    });
    const blob = res instanceof Blob ? res : res?.blob;
    if (!blob) throw new Error('Could not create PNG image. Please try again.');
    return blob;
  };

  const handleDownload = async () => {
    if (!board) return;
    setError('');
    setExporting(true);
    try {
      const blob = await renderFreshIfNeeded();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `manifest-2027-${sizeKey}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2500);
    } catch (err) {
      setError(err?.message || 'Could not save PNG image. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const handleShareImageFile = async () => {
    if (!board) return;
    setError('');
    setExporting(true);
    try {
      const blob = await renderFreshIfNeeded();
      const file = new File([blob], `manifest-2027-${sizeKey}.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: hideName ? 'Manifest 2027' : `${board.name}'s Manifest 2027`,
          text: 'My 2027 vision board',
          files: [file],
        });
        return;
      }
      // Fallback: download if OS does not support file sharing
      await handleDownload();
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setError(err?.message || 'Could not open share menu. Try Save PNG instead.');
      }
    } finally {
      setExporting(false);
    }
  };

  const supportsFileShare =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    (() => {
      try {
        return navigator.canShare({ files: [new File(['x'], 't.png', { type: 'image/png' })] });
      } catch {
        return false;
      }
    })();

  const activeDim = EXPORT_SIZES[sizeKey] || EXPORT_SIZES.post;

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
      {warning && <div className="status-banner">{warning}</div>}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', alignItems: 'center', marginBottom: '0.9rem' }}>
        <button
          type="button"
          className="btn-gold"
          style={{ padding: '0.5rem 1.05rem', fontSize: '0.88rem' }}
          onClick={handleNativeShareLink}
        >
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
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.5rem',
              marginBottom: '0.6rem',
            }}
          >
            <span style={{ fontSize: '0.84rem', color: 'var(--silver)' }}>
              Choose a size to preview & save your whole board (hidden items are never included):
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

          <div className="composer-tabs" role="tablist" aria-label="Image size presets" style={{ marginBottom: '0.8rem' }}>
            {SIZE_ORDER.map((key) => {
              const info = EXPORT_SIZES[key];
              const active = sizeKey === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`tab-pill ${active ? 'active' : ''}`}
                  onClick={() => setSizeKey(key)}
                >
                  {info.label}
                </button>
              );
            })}
          </div>

          {/* Live small preview so the user can check the full board before saving */}
          <div
            style={{
              borderRadius: '14px',
              padding: '0.75rem',
              background: 'rgba(10, 5, 22, 0.72)',
              border: '1px solid rgba(228, 195, 120, 0.25)',
              display: 'grid',
              gap: '0.65rem',
              justifyItems: 'center',
            }}
          >
            {preview?.url ? (
              <img
                src={preview.url}
                alt="Preview of your full Manifest 2027 board"
                style={{
                  maxWidth: '100%',
                  maxHeight: '280px',
                  width: 'auto',
                  height: 'auto',
                  borderRadius: '10px',
                  border: '1px solid rgba(228, 195, 120, 0.35)',
                  opacity: rendering ? 0.65 : 1,
                  transition: 'opacity 0.2s ease',
                }}
              />
            ) : (
              <div
                style={{
                  minHeight: '140px',
                  display: 'grid',
                  placeItems: 'center',
                  color: 'var(--text-muted)',
                  fontSize: '0.85rem',
                }}
              >
                {rendering ? 'Preparing full-board preview...' : 'Preview ready shortly'}
              </div>
            )}

            <div
              style={{
                width: '100%',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.55rem',
              }}
            >
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {rendering
                  ? 'Updating preview...'
                  : `${activeDim.width} × ${activeDim.height} PNG · ${preview?.totalItems ?? 0} item${
                      (preview?.totalItems ?? 0) === 1 ? '' : 's'
                    }`}
              </span>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn-gold"
                  style={{ padding: '0.48rem 1rem', fontSize: '0.85rem' }}
                  disabled={exporting || rendering}
                  onClick={handleDownload}
                >
                  <Download size={14} />
                  <span>{exporting ? 'Saving...' : `Save PNG (${activeDim.shortLabel})`}</span>
                </button>

                {supportsFileShare && (
                  <button
                    type="button"
                    className="btn-silver"
                    style={{ padding: '0.45rem 0.95rem', fontSize: '0.84rem' }}
                    disabled={exporting || rendering}
                    onClick={handleShareImageFile}
                  >
                    <Share2 size={14} /> Share image
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
          Open or start your own board to download it in Portrait, Story, LinkedIn, or Square sizes.
        </p>
      )}
    </div>
  );
}
