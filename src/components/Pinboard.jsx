import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  Heart,
  Lock,
  MessageCircle,
  Minimize2,
  Maximize2,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  RotateCw,
  Trash2,
  Users,
} from 'lucide-react';
import { DREAMS_INSPIRATIONS } from '../data/ideaPrompts';
import { getAdaptiveTextMetrics } from '../data/noteShapes';
import {
  formatDuration,
  stopVoiceNote,
  subscribeVoicePlayback,
  toggleVoiceNote,
} from '../lib/voice';
import { NoteShapeSvg } from './NoteShapeSvg';

function hasNonLatin(str) {
  return /[^\u0000-\u024F\s\p{P}\p{S}]/u.test(str || '');
}

function GoldClipSvg() {
  return (
    <svg className="fastener-clip" viewBox="0 0 28 24" aria-hidden="true">
      <defs>
        <linearGradient id="clipGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff2c9" />
          <stop offset="55%" stopColor="#d8b05d" />
          <stop offset="100%" stopColor="#946e28" />
        </linearGradient>
      </defs>
      <circle cx="14" cy="5" r="4" fill="none" stroke="url(#clipGold)" strokeWidth="2.2" />
      <path d="M5 10 L23 10 L21 22 L7 22 Z" fill="url(#clipGold)" />
      <rect x="8" y="13" width="12" height="2" rx="1" fill="#4f3711" opacity="0.45" />
    </svg>
  );
}

function DuaCrescentArchSvg() {
  return (
    <svg
      viewBox="0 0 80 28"
      width="64"
      height="22"
      aria-hidden="true"
      style={{ display: 'block', margin: '0 auto 4px' }}
    >
      <path
        d="M12 24 C22 7, 58 7, 68 24"
        fill="none"
        stroke="#c59a45"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d="M41 5 A8.5 8.5 0 1 0 47.5 19.5 A6.8 6.8 0 1 1 41 5 Z"
        fill="#c59a45"
      />
      <circle cx="48.5" cy="10" r="1.3" fill="#c59a45" />
    </svg>
  );
}

function Fastener({ style }) {
  if (style === 'clip') return <GoldClipSvg />;
  if (style === 'pin') return <span className="fastener-pin" aria-hidden="true" />;
  return <span className="fastener-tape" aria-hidden="true" />;
}

export function Pinboard({
  items = [],
  editable = false,
  compact = false,
  badgeText = '',
  justAddedId = null,
  onUpdateItem,
  onEditItem,
  onDeleteItem,
  onCheerItem,
  onAddNote,
  selectedId: controlledSelectedId,
  onSelectId,
}) {
  const boardRef = useRef(null);
  const [internalSelectedId, setInternalSelectedId] = useState(null);
  const selectedId =
    controlledSelectedId !== undefined ? controlledSelectedId : internalSelectedId;
  const setSelectedId = onSelectId || setInternalSelectedId;

  const [touchedId, setTouchedId] = useState(null);
  const [draggingState, setDraggingState] = useState(null);
  const [noteInput, setNoteInput] = useState('');
  const [noteAuthor, setNoteAuthor] = useState('');
  const [noteBusy, setNoteBusy] = useState(false);
  const [playingVoiceId, setPlayingVoiceId] = useState(null);

  useEffect(() => {
    const unsub = subscribeVoicePlayback(setPlayingVoiceId);
    return () => {
      unsub();
      stopVoiceNote();
    };
  }, []);

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedId) || null,
    [items, selectedId]
  );

  // Build thin gold/silver strings linking tagged "together" items
  const strings = useMemo(() => {
    const tagged = items.filter((i) => (i.taggedFriends || []).length > 0);
    const lines = [];
    for (let i = 0; i < tagged.length; i++) {
      const a = tagged[i];
      const b = tagged[i + 1];
      const ax = (a.x ?? 20) + 10;
      const ay = (a.y ?? 20) + 2;
      if (b) {
        const bx = (b.x ?? 50) + 10;
        const by = (b.y ?? 50) + 2;
        lines.push({ id: `${a.id}-${b.id}`, x1: ax, y1: ay, x2: bx, y2: by });
      } else {
        lines.push({ id: `${a.id}-anchor`, x1: ax, y1: ay, x2: 92, y2: 6 });
      }
    }
    return lines;
  }, [items]);

  const handlePointerDown = (e, item) => {
    setSelectedId(item.id);
    setTouchedId(item.id);
    window.setTimeout(() => {
      setTouchedId((cur) => (cur === item.id ? null : cur));
    }, 900);

    if (!editable || !boardRef.current) return;
    e.stopPropagation();

    const rect = boardRef.current.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = item.x ?? 15;
    const origY = item.y ?? 15;

    setDraggingState({ id: item.id, x: origX, y: origY });
    e.currentTarget.setPointerCapture?.(e.pointerId);

    const onMove = (ev) => {
      const dxPct = ((ev.clientX - startX) / rect.width) * 100;
      const dyPct = ((ev.clientY - startY) / rect.height) * 100;
      const nextX = Math.max(0, Math.min(78, origX + dxPct));
      const nextY = Math.max(0, Math.min(78, origY + dyPct));
      setDraggingState({ id: item.id, x: nextX, y: nextY });
    };

    const onUp = (ev) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      const dxPct = ((ev.clientX - startX) / rect.width) * 100;
      const dyPct = ((ev.clientY - startY) / rect.height) * 100;
      const finalX = Math.round(Math.max(0, Math.min(78, origX + dxPct)) * 10) / 10;
      const finalY = Math.round(Math.max(0, Math.min(78, origY + dyPct)) * 10) / 10;
      setDraggingState(null);
      if (Math.abs(dxPct) > 0.4 || Math.abs(dyPct) > 0.4) {
        onUpdateItem?.(item.id, { x: finalX, y: finalY });
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleSubmitNote = async (e) => {
    e.preventDefault();
    if (!selectedItem || !noteInput.trim() || !onAddNote) return;
    setNoteBusy(true);
    try {
      await onAddNote(selectedItem.id, noteInput.trim(), noteAuthor.trim());
      setNoteInput('');
    } finally {
      setNoteBusy(false);
    }
  };

  return (
    <div>
      <div className="board-wrapper">
        <div
          ref={boardRef}
          className={`velvet-board ${compact ? 'velvet-board--compact' : ''}`}
          onClick={() => setSelectedId(null)}
        >
          {badgeText && <div className="board-badge">{badgeText}</div>}

          {strings.length > 0 && (
            <svg className="board-strings-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
              {strings.map((line) => {
                const mx = (line.x1 + line.x2) / 2;
                const my = Math.max(line.y1, line.y2) + 8;
                return (
                  <g key={line.id}>
                    <path
                      d={`M ${line.x1} ${line.y1} Q ${mx} ${my} ${line.x2} ${line.y2}`}
                      fill="none"
                      stroke="rgba(228, 195, 120, 0.55)"
                      strokeWidth="0.35"
                      strokeDasharray="1.1 0.8"
                    />
                    <circle cx={line.x2} cy={line.y2} r="0.85" fill="#e4c378" />
                  </g>
                );
              })}
            </svg>
          )}

          {items.length === 0 && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'grid',
                placeItems: 'center',
                textAlign: 'center',
                padding: '2rem',
                color: 'var(--text-muted)',
              }}
            >
              <div>
                <p
                  style={{
                    fontFamily: 'var(--font-title)',
                    fontSize: '1.65rem',
                    color: 'var(--gold-bright)',
                    margin: '0 0 0.4rem',
                  }}
                >
                  Your velvet board awaits
                </p>
                <p style={{ margin: 0, fontSize: '0.94rem' }}>
                  Pin a photo, write a typed message, or add a quote above.
                </p>
              </div>
            </div>
          )}

          {items.map((item, idx) => {
            const isDragging = draggingState?.id === item.id;
            const posX = isDragging ? draggingState.x : item.x ?? 12;
            const posY = isDragging ? draggingState.y : item.y ?? 12;
            const rot = item.rotation ?? 0;
            const scl = item.scale ?? 1;
            const isSelected = selectedId === item.id;
            const isNonLatin = hasNonLatin(item.text);
            const shape =
              item.kind === 'message' ? item.noteShape || 'classic' : 'classic';
            const isShapedNote = shape !== 'classic';
            const inspirationLine =
              DREAMS_INSPIRATIONS[idx % DREAMS_INSPIRATIONS.length];

            const combinedBodyLen = item.revival
              ? `${item.revival.lovedDream || ''} ${item.revival.newMindset || ''} ${item.revival.firstStep || ''}`
              : item.text || '';
            const adaptiveTextStyle = getAdaptiveTextMetrics(combinedBodyLen, shape);

            return (
              <div
                key={item.id}
                className={[
                  'pin-item',
                  editable ? 'is-interactive' : '',
                  isDragging ? 'is-dragging' : '',
                  touchedId === item.id ? 'is-touched' : '',
                  justAddedId === item.id ? 'just-dropped' : '',
                  isSelected ? 'item-selected-ring' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={{
                  left: `clamp(2%, ${posX}%, calc(100% - 186px))`,
                  top: `${posY}%`,
                  zIndex: item.zIndex || 3,
                  transform: `rotate(${rot}deg) scale(${scl})`,
                  opacity: item.hidden ? 0.65 : 1,
                }}
                onPointerDown={(e) => handlePointerDown(e, item)}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedId(item.id);
                }}
              >
                <div className="pin-swing-shell">
                  <Fastener style={item.pinStyle || 'tape'} />

                  {item.hidden && (
                    <span className="hidden-pill" title="Hidden from Friends Wall and exports">
                      <EyeOff size={11} /> Only me
                    </span>
                  )}

                  {item.kind === 'photo' ? (
                    <div className="polaroid-card">
                      <div className="polaroid-img-wrap">
                        <img src={item.imageUrl} alt={item.caption || 'Vision photo'} loading="lazy" />
                      </div>
                      {item.caption && <div className="polaroid-caption">{item.caption}</div>}
                      <div className="slip-footer" style={{ borderTopColor: 'rgba(0,0,0,0.08)' }}>
                        <span className="date-stamp">
                          {item.dateStamp || '2027'}
                          {item.edited ? ' · edited' : ''}
                        </span>
                        {(item.taggedFriends || []).length > 0 && (
                          <span className="together-badge">
                            <Users size={10} /> together ·{' '}
                            {item.isSharedCopy
                              ? item.ownerName
                              : item.taggedFriends.map((t) => t.name).join(', ')}
                          </span>
                        )}
                      </div>
                    </div>
                  ) : item.kind === 'voice' ? (
                    (() => {
                      const isPlaying = playingVoiceId === item.id;
                      const barHeights = [7, 13, 10, 16, 9, 14, 18, 11, 15, 8, 12];
                      return (
                        <div className={`cassette-card ${isPlaying ? 'is-playing' : ''}`}>
                          <div className="cassette-label-strip">
                            <div className="cassette-title" dir="auto">
                              {item.title || item.text || 'Voice Note'}
                            </div>
                            <div className="cassette-meta-row">
                              <span>
                                {item.dateStamp || '2027'}
                                {item.edited ? ' · edited' : ''}
                              </span>
                              <span>{formatDuration(item.durationSec || 0)}</span>
                            </div>
                          </div>

                          <div className="cassette-window">
                            <button
                              type="button"
                              className="cassette-play-btn"
                              aria-label={isPlaying ? 'Pause voice note' : 'Play voice note'}
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleVoiceNote(item.id, item.audioData);
                              }}
                            >
                              {isPlaying ? <Pause size={13} /> : <Play size={13} style={{ marginLeft: 1 }} />}
                            </button>

                            <div className="cassette-wave" aria-hidden="true">
                              {barHeights.map((h, i) => (
                                <span
                                  key={i}
                                  className="cassette-wave-bar"
                                  style={{
                                    '--bar-h': `${h}px`,
                                    '--bar-delay': `${(i * 0.09).toFixed(2)}s`,
                                  }}
                                />
                              ))}
                            </div>

                            <span className="cassette-reel-dot" aria-hidden="true" />
                          </div>

                          <div className="cassette-foot">
                            <span className="cassette-badge">VOICE NOTE</span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                              {(item.cheers || 0) > 0 && <span>♥ {item.cheers}</span>}
                              {(item.taggedFriends || []).length > 0 && (
                                <span className="together-badge">
                                  <Users size={10} /> together
                                </span>
                              )}
                            </span>
                          </div>
                        </div>
                      );
                    })()
                  ) : (
                    <div
                      className={[
                        'paper-slip',
                        item.kind === 'quote' ? 'quote-slip' : '',
                        item.specialType === 'word' ? 'special-word' : '',
                        item.specialType === 'dua' ? 'dua-slip' : '',
                        isShapedNote ? `shaped-note shaped-note--${shape}` : '',
                        (item.text || '').length > 140 ? 'note-long' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      {isShapedNote && <NoteShapeSvg shape={shape} />}

                      <div className={isShapedNote ? 'shaped-note-inner' : 'classic-note-inner'}>
                        {item.specialType === 'revival' && (
                          <div className="special-label">Dreams I Never Gave Up On</div>
                        )}
                        {item.specialType === 'future' && (
                          <div
                            className="special-label"
                            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}
                          >
                            <Lock size={11} /> Message to future me
                          </div>
                        )}
                        {item.specialType === 'word' && (
                          <div className="special-label">Word of 2027</div>
                        )}
                        {item.specialType === 'dua' && (
                          <div style={{ textAlign: 'center', marginBottom: 4 }}>
                            <DuaCrescentArchSvg />
                            <div className="special-label" style={{ marginBottom: 2 }}>
                              Dua / Prayer {item.duaFor ? `· For ${item.duaFor}` : ''}
                            </div>
                          </div>
                        )}

                        {item.specialType === 'revival' && item.revival ? (
                          <div style={adaptiveTextStyle}>
                            <div className="revival-row">
                              <strong>Dream I love:</strong>{' '}
                              {item.revival.lovedDream || item.revival.delayed}
                            </div>
                            {(item.revival.newMindset || item.revival.newApproach) && (
                              <div className="revival-row">
                                <strong>2027 mindset:</strong>{' '}
                                {item.revival.newMindset || item.revival.newApproach}
                              </div>
                            )}
                            {item.revival.firstStep && (
                              <div className="revival-row">
                                <strong>First step:</strong> {item.revival.firstStep}
                              </div>
                            )}
                            <div className="purani-card-line">
                              “{inspirationLine.text}”
                            </div>
                          </div>
                        ) : item.specialType === 'word' ? (
                          <div>
                            <div className="word-headline">
                              {(item.text || '').split(/[\s—-]+/)[0]?.toUpperCase() || '2027'}
                            </div>
                            <div
                              className={`slip-text-typed ${isNonLatin ? 'non-latin' : ''}`}
                              style={adaptiveTextStyle}
                              dir="auto"
                            >
                              {item.text}
                            </div>
                          </div>
                        ) : item.specialType === 'dua' ? (
                          <div className="slip-text-dua" style={adaptiveTextStyle} dir="auto">
                            {item.text}
                          </div>
                        ) : item.kind === 'quote' ? (
                          <div className="slip-text-quote" style={adaptiveTextStyle} dir="auto">
                            “{item.text}”
                          </div>
                        ) : (
                          <div
                            className={`slip-text-typed ${isNonLatin ? 'non-latin' : ''}`}
                            style={adaptiveTextStyle}
                            dir="auto"
                          >
                            {item.text}
                          </div>
                        )}

                        {item.specialType === 'future' && (
                          <div
                            style={{
                              marginTop: 5,
                              fontSize: '0.66rem',
                              color: '#7e5a2b',
                              fontStyle: 'italic',
                            }}
                          >
                            Opens Dec 31, 2027
                          </div>
                        )}

                        <div className="slip-footer">
                          <span className="date-stamp">
                            {item.dateStamp || '2027'}
                            {item.edited ? ' · edited' : ''}
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            {(item.cheers || 0) > 0 && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                                ♥ {item.cheers}
                              </span>
                            )}
                            {(item.taggedFriends || []).length > 0 && (
                              <span className="together-badge">
                                <Users size={10} /> together ·{' '}
                                {item.isSharedCopy
                                  ? item.ownerName
                                  : item.taggedFriends.map((t) => t.name).join(', ')}
                              </span>
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Inline controls for selected item (no modal popups) */}
      {editable && selectedItem && (
        <div className="item-controls-bar" role="region" aria-label="Selected item controls">
          <span style={{ fontSize: '0.82rem', color: 'var(--gold-bright)', marginRight: '0.3rem' }}>
            {selectedItem.isSharedCopy
              ? `Shared with you by ${selectedItem.ownerName}`
              : 'Selected item:'}
          </span>

          <button
            type="button"
            className="mini-btn"
            onClick={() =>
              onUpdateItem?.(
                selectedItem.id,
                { rotation: Math.max(-22, (selectedItem.rotation || 0) - 4) },
                { debounceMs: 900 }
              )
            }
          >
            <RotateCcw size={13} /> Tilt left
          </button>
          <button
            type="button"
            className="mini-btn"
            onClick={() =>
              onUpdateItem?.(
                selectedItem.id,
                { rotation: Math.min(22, (selectedItem.rotation || 0) + 4) },
                { debounceMs: 900 }
              )
            }
          >
            <RotateCw size={13} /> Tilt right
          </button>
          <button
            type="button"
            className="mini-btn"
            onClick={() =>
              onUpdateItem?.(
                selectedItem.id,
                { scale: Math.max(0.75, Math.round(((selectedItem.scale || 1) - 0.1) * 10) / 10) },
                { debounceMs: 900 }
              )
            }
          >
            <Minimize2 size={13} /> Smaller
          </button>
          <button
            type="button"
            className="mini-btn"
            onClick={() =>
              onUpdateItem?.(
                selectedItem.id,
                { scale: Math.min(1.4, Math.round(((selectedItem.scale || 1) + 0.1) * 10) / 10) },
                { debounceMs: 900 }
              )
            }
          >
            <Maximize2 size={13} /> Larger
          </button>

          {!selectedItem.isSharedCopy && (
            <>
              <button
                type="button"
                className="mini-btn"
                onClick={() => onEditItem?.(selectedItem)}
              >
                <Pencil size={13} /> Edit
              </button>
              <button
                type="button"
                className="mini-btn"
                onClick={() =>
                  onUpdateItem?.(selectedItem.id, { hidden: !selectedItem.hidden })
                }
              >
                {selectedItem.hidden ? <Eye size={13} /> : <EyeOff size={13} />}
                {selectedItem.hidden ? 'Show to friends' : 'Hide (only me)'}
              </button>
              <button
                type="button"
                className="mini-btn danger"
                onClick={() => {
                  onDeleteItem?.(selectedItem.id);
                  setSelectedId(null);
                }}
              >
                <Trash2 size={13} /> Delete item
              </button>
            </>
          )}
        </div>
      )}

      {/* Read-only Friends Wall interaction bar for selected item */}
      {!editable && selectedItem && (onCheerItem || onAddNote) && (
        <div className="item-controls-bar" role="region" aria-label="Cheer or leave a note">
          <div style={{ width: '100%' }}>
            <div className="cheer-row" style={{ marginTop: 0 }}>
              <button
                type="button"
                className="btn-silver"
                style={{ padding: '0.4rem 0.9rem', fontSize: '0.84rem' }}
                onClick={() => onCheerItem?.(selectedItem.id)}
              >
                <Heart size={14} fill="currentColor" style={{ color: '#f094ae' }} />
                Cheer ({selectedItem.cheers || 0})
              </button>

              {selectedItem.credit && (
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Photo: {selectedItem.credit}
                </span>
              )}
            </div>

            {Array.isArray(selectedItem.notes) && selectedItem.notes.length > 0 && (
              <div style={{ marginTop: '0.65rem', display: 'grid', gap: '0.35rem' }}>
                {selectedItem.notes.map((n) => (
                  <div
                    key={n.id}
                    style={{
                      fontSize: '0.82rem',
                      color: 'var(--silver)',
                      background: 'rgba(255,255,255,0.04)',
                      padding: '0.35rem 0.65rem',
                      borderRadius: '10px',
                    }}
                  >
                    <strong style={{ color: 'var(--gold-bright)' }}>{n.authorName}:</strong>{' '}
                    {n.text}
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={handleSubmitNote}
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.45rem',
                marginTop: '0.65rem',
              }}
            >
              <input
                type="text"
                className="luxe-input"
                style={{ flex: '0 1 140px', padding: '0.45rem 0.7rem', fontSize: '0.84rem' }}
                placeholder="Your name"
                maxLength={28}
                value={noteAuthor}
                onChange={(e) => setNoteAuthor(e.target.value)}
              />
              <input
                type="text"
                className="luxe-input"
                style={{ flex: '1 1 200px', padding: '0.45rem 0.7rem', fontSize: '0.84rem' }}
                placeholder="Leave one short encouraging note..."
                maxLength={140}
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
              />
              <button
                type="submit"
                className="btn-gold"
                style={{ padding: '0.42rem 0.95rem', fontSize: '0.84rem' }}
                disabled={noteBusy || !noteInput.trim()}
              >
                <MessageCircle size={14} /> Send note
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
