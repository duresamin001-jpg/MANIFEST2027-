import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  EyeOff,
  Feather,
  ImagePlus,
  Lock,
  Mic,
  Moon,
  Quote,
  RefreshCw,
  Sparkles,
  Square,
  Sun,
  Upload,
  Users,
} from 'lucide-react';
import { compressImageFile } from '../lib/api';
import { soundEngine } from '../lib/sound';
import {
  blobToDataUrl,
  fileToAudioPayload,
  formatDuration,
  pickSupportedAudioMimeType,
} from '../lib/voice';
import { DREAMS_INSPIRATIONS } from '../data/ideaPrompts';
import { getDefaultShapeForMode, MAX_NOTE_CHARS, SECTION_SHAPES } from '../data/noteShapes';
import { VintageTypewriter } from './VintageTypewriter';

function resolveModeFromItem(item) {
  if (!item) return 'message';
  if (item.kind === 'photo') return 'photo';
  if (item.kind === 'voice') return 'voice';
  if (item.kind === 'quote') return 'quote';
  if (item.specialType === 'word') return 'word';
  if (item.specialType === 'revival') return 'revival';
  if (item.specialType === 'dua') return 'dua';
  if (item.specialType === 'future') return 'future';
  return 'message';
}

export function ItemComposer({
  friendsList = [],
  currentBoardId,
  editingItem = null,
  onStickItem,
  onSaveEdit,
  onCancel,
}) {
  const isEditing = Boolean(editingItem);
  const [mode, setMode] = useState(() => resolveModeFromItem(editingItem));
  const [text, setText] = useState(() => editingItem?.text || '');
  const [noteShape, setNoteShape] = useState(
    () => editingItem?.noteShape || getDefaultShapeForMode(resolveModeFromItem(editingItem))
  );
  const [duaFor, setDuaFor] = useState(() => editingItem?.duaFor || '');
  const [caption, setCaption] = useState(() => editingItem?.caption || '');
  const [imageUrl, setImageUrl] = useState(() => editingItem?.imageUrl || '');
  const [voiceTitle, setVoiceTitle] = useState(() => editingItem?.title || '');
  const [audioData, setAudioData] = useState(() => editingItem?.audioData || '');
  const [durationSec, setDurationSec] = useState(() => editingItem?.durationSec || 0);
  const [recording, setRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const recordTimerRef = useRef(null);
  const recordChunksRef = useRef([]);
  const recordStartedAtRef = useRef(0);
  const [revival, setRevival] = useState(() => ({
    lovedDream: editingItem?.revival?.lovedDream || editingItem?.revival?.delayed || '',
    newMindset: editingItem?.revival?.newMindset || editingItem?.revival?.newApproach || '',
    firstStep: editingItem?.revival?.firstStep || '',
  }));
  const [inspirationIdx, setInspirationIdx] = useState(() =>
    Math.floor(Math.random() * DREAMS_INSPIRATIONS.length)
  );
  const [hidden, setHidden] = useState(() => Boolean(editingItem?.hidden));
  const [taggedFriends, setTaggedFriends] = useState(() => editingItem?.taggedFriends || []);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const stopMicResources = () => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setRecording(false);
  };

  useEffect(() => () => stopMicResources(), []);

  // Sync if user clicks Edit on a different item while composer is open
  useEffect(() => {
    if (!editingItem) return;
    const m = resolveModeFromItem(editingItem);
    setMode(m);
    setText(editingItem.text || '');
    setNoteShape(editingItem.noteShape || getDefaultShapeForMode(m));
    setDuaFor(editingItem.duaFor || '');
    setCaption(editingItem.caption || '');
    setImageUrl(editingItem.imageUrl || '');
    setVoiceTitle(editingItem.title || '');
    setAudioData(editingItem.audioData || '');
    setDurationSec(editingItem.durationSec || 0);
    setRevival({
      lovedDream: editingItem.revival?.lovedDream || editingItem.revival?.delayed || '',
      newMindset: editingItem.revival?.newMindset || editingItem.revival?.newApproach || '',
      firstStep: editingItem.revival?.firstStep || '',
    });
    setHidden(Boolean(editingItem.hidden));
    setTaggedFriends(editingItem.taggedFriends || []);
    setError('');
  }, [editingItem]);

  // Typewriter live state
  const [twVisible, setTwVisible] = useState(() => !isEditing);
  const [activeKey, setActiveKey] = useState(null);
  const [enterPulse, setEnterPulse] = useState(false);
  const [ejecting, setEjecting] = useState(false);
  const prevLenRef = useRef((editingItem?.text || '').length);
  const keyTimerRef = useRef(null);

  const otherFriends = useMemo(
    () => friendsList.filter((f) => f.id !== currentBoardId),
    [friendsList, currentBoardId]
  );

  // Detect @mention query at end of active text/caption/duaFor
  const mentionQuery = useMemo(() => {
    const src = mode === 'photo' ? caption : mode === 'dua' && duaFor.includes('@') ? duaFor : text;
    const match = src.match(/@([^\s@]*)$/);
    return match ? match[1].toLowerCase() : null;
  }, [mode, text, caption, duaFor]);

  const mentionMatches = useMemo(() => {
    if (mentionQuery === null) return [];
    return otherFriends
      .filter((f) => f.name.toLowerCase().includes(mentionQuery))
      .slice(0, 6);
  }, [mentionQuery, otherFriends]);

  const pulseKey = (keyName, soundKind = 'char') => {
    setActiveKey(keyName);
    soundEngine.playKeyClick(soundKind);
    if (keyTimerRef.current) clearTimeout(keyTimerRef.current);
    keyTimerRef.current = window.setTimeout(() => setActiveKey(null), 150);

    if (keyName === 'ENTER') {
      setEnterPulse(true);
      window.setTimeout(() => setEnterPulse(false), 320);
    }
  };

  const triggerCharVisual = (ch) => {
    if (!ch) return;
    if (ch === '\n') {
      pulseKey('ENTER', 'enter');
    } else if (ch === ' ') {
      pulseKey('SPACE', 'space');
    } else if (/^[a-zA-Z]$/.test(ch)) {
      pulseKey(ch.toUpperCase(), 'char');
    } else {
      pulseKey('GENERIC', 'char');
    }
  };

  const handleTextareaKeyDown = (e) => {
    if (mode !== 'message') return;
    if (e.key === 'Enter') {
      pulseKey('ENTER', 'enter');
    } else if (e.key === 'Backspace') {
      pulseKey('BACKSPACE', 'backspace');
    } else if (e.key === ' ') {
      pulseKey('SPACE', 'space');
    } else if (e.key.length === 1) {
      if (/^[a-zA-Z]$/.test(e.key)) {
        pulseKey(e.key.toUpperCase(), 'char');
      } else {
        pulseKey('GENERIC', 'char');
      }
    }
  };

  const handleTextareaChange = (e) => {
    const val = e.target.value;
    if (mode === 'message') {
      const prevLen = prevLenRef.current;
      if (val.length < prevLen) {
        pulseKey('BACKSPACE', 'backspace');
      } else if (val.length > prevLen && !activeKey) {
        const lastChar = val.slice(-1);
        triggerCharVisual(lastChar);
      }
      prevLenRef.current = val.length;
    }
    setText(val);
  };

  const handleSvgKeyTap = (key) => {
    if (key === 'BACKSPACE') {
      pulseKey('BACKSPACE', 'backspace');
      setText((prev) => {
        const next = prev.slice(0, -1);
        prevLenRef.current = next.length;
        return next;
      });
      return;
    }
    if (key === 'ENTER') {
      pulseKey('ENTER', 'enter');
      setText((prev) => {
        if (prev.length >= MAX_NOTE_CHARS) return prev;
        const next = prev + '\n';
        prevLenRef.current = next.length;
        return next;
      });
      return;
    }
    if (key === 'SPACE') {
      pulseKey('SPACE', 'space');
      setText((prev) => {
        if (prev.length >= MAX_NOTE_CHARS) return prev;
        const next = prev + ' ';
        prevLenRef.current = next.length;
        return next;
      });
      return;
    }
    pulseKey(key, 'char');
    setText((prev) => {
      if (prev.length >= MAX_NOTE_CHARS) return prev;
      const next = prev + key.toLowerCase();
      prevLenRef.current = next.length;
      return next;
    });
  };

  const pickFriend = (friend) => {
    if (!taggedFriends.some((t) => t.boardId === friend.id)) {
      setTaggedFriends((prev) => [...prev, { boardId: friend.id, name: friend.name }]);
    }
    if (mode === 'photo') {
      setCaption((prev) => prev.replace(/@([^\s@]*)$/, `@${friend.name} `));
    } else if (mode === 'dua' && duaFor.includes('@')) {
      setDuaFor((prev) => prev.replace(/@([^\s@]*)$/, `@${friend.name} `));
    } else {
      setText((prev) => prev.replace(/@([^\s@]*)$/, `@${friend.name} `));
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      const compressed = await compressImageFile(file);
      setImageUrl(compressed);
    } catch (err) {
      setError(err.message || 'Could not load that photo.');
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (nextMode) => {
    if (isEditing) return;
    stopMicResources();
    setMode(nextMode);
    setNoteShape(getDefaultShapeForMode(nextMode));
    setError('');
    if (nextMode === 'revival') {
      setInspirationIdx((i) => (i + 1) % DREAMS_INSPIRATIONS.length);
    }
  };

  const handleStartRecording = async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof window.MediaRecorder === 'undefined') {
      setError('Microphone recording is not available on this browser. You can upload an audio file instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const mimeType = pickSupportedAudioMimeType();
      const recorder = mimeType
        ? new window.MediaRecorder(stream, { mimeType, audioBitsPerSecond: 48000 })
        : new window.MediaRecorder(stream);

      recordChunksRef.current = [];
      mediaRecorderRef.current = recorder;
      recordStartedAtRef.current = Date.now();
      setRecordSec(0);
      setRecording(true);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const elapsed = Math.max(
          1,
          Math.min(60, Math.round((Date.now() - recordStartedAtRef.current) / 1000))
        );
        const type = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(recordChunksRef.current, { type });
        stopMicResources();
        try {
          const dataUrl = await blobToDataUrl(blob);
          setAudioData(dataUrl);
          setDurationSec(elapsed);
        } catch (err) {
          setError(err.message || 'Could not save the recording.');
        }
      };

      recorder.start();
      recordTimerRef.current = window.setInterval(() => {
        const sec = Math.floor((Date.now() - recordStartedAtRef.current) / 1000);
        setRecordSec(Math.min(60, sec));
        if (sec >= 60 && mediaRecorderRef.current?.state === 'recording') {
          mediaRecorderRef.current.stop();
        }
      }, 250);
    } catch (err) {
      stopMicResources();
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setError('Microphone permission was declined. You can allow mic access in your browser settings or upload an audio file below.');
      } else {
        setError('Could not access a microphone. You can still upload a saved voice note file below.');
      }
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    } else {
      stopMicResources();
    }
  };

  const handleAudioUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      const result = await fileToAudioPayload(file);
      setAudioData(result.audioData);
      setDurationSec(result.durationSec);
      if (!voiceTitle.trim() && file.name) {
        setVoiceTitle(file.name.replace(/\.[^.]+$/, '').slice(0, 48));
      }
    } catch (err) {
      setError(err.message || 'Could not load that audio file.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    let payload = {
      hidden,
      taggedFriends,
    };

    if (mode === 'photo') {
      if (!imageUrl.trim()) {
        setError('Please choose or take a photo first.');
        return;
      }
      payload = {
        ...payload,
        kind: 'photo',
        imageUrl: imageUrl.trim(),
        caption: caption.trim(),
      };
    } else if (mode === 'voice') {
      if (!audioData) {
        setError('Please record or upload a voice note first.');
        return;
      }
      payload = {
        ...payload,
        kind: 'voice',
        title: voiceTitle.trim() || 'Voice Note',
        audioData,
        durationSec: Math.max(1, Math.min(60, Math.round(durationSec || 1))),
        text: voiceTitle.trim() || 'Voice Note',
      };
    } else if (mode === 'quote') {
      if (!text.trim()) {
        setError('Write a quote to pin on your board.');
        return;
      }
      payload = { ...payload, kind: 'quote', text: text.trim() };
    } else if (mode === 'revival') {
      if (!revival.lovedDream.trim() || !revival.firstStep.trim()) {
        setError('Please fill in the dream you still love and your first small step.');
        return;
      }
      payload = {
        ...payload,
        kind: 'message',
        specialType: 'revival',
        noteShape,
        text: `${revival.lovedDream.trim()} — ${revival.firstStep.trim()}`,
        revival,
      };
    } else if (mode === 'dua') {
      if (!text.trim()) {
        setError('Please write your Dua / Prayer first.');
        return;
      }
      payload = {
        ...payload,
        kind: 'message',
        specialType: 'dua',
        noteShape,
        duaFor: duaFor.trim() || null,
        text: text.trim(),
      };
    } else if (mode === 'future') {
      if (!text.trim()) {
        setError('Write how your future self will feel.');
        return;
      }
      payload = {
        ...payload,
        kind: 'message',
        specialType: 'future',
        noteShape,
        text: text.trim(),
      };
    } else if (mode === 'word') {
      if (!text.trim()) {
        setError('Type your Word of 2027.');
        return;
      }
      payload = {
        ...payload,
        kind: 'message',
        specialType: 'word',
        noteShape,
        text: text.trim(),
      };
    } else {
      if (!text.trim()) {
        setError('Type a short message first.');
        return;
      }
      payload = { ...payload, kind: 'message', noteShape, text: text.trim() };
    }

    setBusy(true);
    try {
      if (isEditing && onSaveEdit) {
        await onSaveEdit(editingItem.id, { ...payload, markEdited: true });
      } else {
        if (mode === 'message' && twVisible) {
          setEjecting(true);
          await new Promise((r) => setTimeout(r, 480));
        }
        await onStickItem(payload);
      }
    } catch (err) {
      setEjecting(false);
      setError(err.message || 'Could not save that item.');
    } finally {
      setBusy(false);
    }
  };

  const inspiration = DREAMS_INSPIRATIONS[inspirationIdx];
  const currentLimit = mode === 'photo' ? 120 : MAX_NOTE_CHARS;
  const activeCount = mode === 'photo' ? caption.length : text.length;
  const atLimit = activeCount >= currentLimit;

  return (
    <div className="composer-panel">
      {isEditing ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '0.75rem',
          }}
        >
          <span
            style={{
              fontFamily: 'var(--font-title)',
              fontSize: '1.35rem',
              color: 'var(--gold-bright)',
            }}
          >
            Edit your item
          </span>
        </div>
      ) : (
        <div className="composer-tabs" role="tablist" aria-label="Choose what to pin">
          <button
            type="button"
            className={`tab-pill ${mode === 'message' ? 'active' : ''}`}
            onClick={() => switchMode('message')}
          >
            <Feather size={14} /> Message
          </button>
          <button
            type="button"
            className={`tab-pill ${mode === 'photo' ? 'active' : ''}`}
            onClick={() => switchMode('photo')}
          >
            <Camera size={14} /> Photo
          </button>
          <button
            type="button"
            className={`tab-pill ${mode === 'quote' ? 'active' : ''}`}
            onClick={() => switchMode('quote')}
          >
            <Quote size={14} /> Quote
          </button>
          <button
            type="button"
            className={`tab-pill ${mode === 'word' ? 'active' : ''}`}
            onClick={() => switchMode('word')}
          >
            <Sun size={14} /> Word of 2027
          </button>
          <button
            type="button"
            className={`tab-pill ${mode === 'revival' ? 'active' : ''}`}
            onClick={() => switchMode('revival')}
          >
            <Sparkles size={14} style={{ flexShrink: 0 }} />
            <span>Dreams I Never Gave Up On</span>
          </button>
          <button
            type="button"
            className={`tab-pill ${mode === 'dua' ? 'active' : ''}`}
            onClick={() => switchMode('dua')}
          >
            <Moon size={14} /> Dua / Prayer
          </button>
          <button
            type="button"
            className={`tab-pill ${mode === 'future' ? 'active' : ''}`}
            onClick={() => switchMode('future')}
          >
            <Lock size={14} /> Message to future me
          </button>
          <button
            type="button"
            className={`tab-pill ${mode === 'voice' ? 'active' : ''}`}
            onClick={() => switchMode('voice')}
          >
            <Mic size={14} /> Voice Note
          </button>
        </div>
      )}

      {error && <div className="status-banner error">{error}</div>}

      <form onSubmit={handleSubmit}>
        {mode === 'message' && (
          <VintageTypewriter
            text={text}
            activeKey={activeKey}
            enterPulse={enterPulse}
            ejecting={ejecting}
            visible={twVisible}
            onToggleVisible={() => setTwVisible((v) => !v)}
            onKeyTap={handleSvgKeyTap}
          />
        )}

        {SECTION_SHAPES[mode] && (
          <div style={{ marginTop: '0.55rem', marginBottom: '0.55rem' }}>
            <span className="field-label" style={{ marginBottom: '0.3rem' }}>
              Note shape
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {SECTION_SHAPES[mode].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`mini-btn ${noteShape === s.id ? 'active-shape' : ''}`}
                  style={
                    noteShape === s.id
                      ? {
                          borderColor: 'var(--gold)',
                          background: 'rgba(228,195,120,0.2)',
                          color: 'var(--gold-bright)',
                        }
                      : undefined
                  }
                  onClick={() => setNoteShape(s.id)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === 'photo' && (
          <div style={{ display: 'grid', gap: '0.75rem', marginBottom: '0.8rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
              <label className="btn-silver" style={{ cursor: 'pointer' }}>
                <ImagePlus size={15} />
                <span>{isEditing ? 'Change photo' : 'Choose a photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  style={{ display: 'none' }}
                />
              </label>

              <label className="btn-silver" style={{ cursor: 'pointer' }}>
                <Camera size={15} />
                <span>Take a photo</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileUpload}
                  style={{ display: 'none' }}
                />
              </label>

              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Auto-resized and compressed for you
              </span>
            </div>

            {imageUrl && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <img
                  src={imageUrl}
                  alt="Preview"
                  style={{
                    width: 72,
                    height: 72,
                    objectFit: 'cover',
                    borderRadius: 6,
                    border: '3px solid #faf6ef',
                  }}
                />
                <span style={{ fontSize: '0.82rem', color: 'var(--gold-bright)' }}>
                  Photo ready
                </span>
              </div>
            )}

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <label className="field-label" htmlFor="photo-caption">
                  Handwritten caption (type @ to tag a friend)
                </label>
                <span className="char-counter">
                  {activeCount} / {currentLimit}
                </span>
              </div>
              <input
                id="photo-caption"
                type="text"
                className="luxe-input"
                maxLength={120}
                placeholder="Summer mornings, @Maya..."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
              />
              {atLimit && (
                <p className="char-limit-note">
                  You reached the calm caption limit so your card stays easy to read.
                </p>
              )}
            </div>
          </div>
        )}

        {mode === 'voice' && (
          <div className="voice-composer-panel" style={{ marginBottom: '0.85rem' }}>
            <div>
              <label className="field-label" htmlFor="voice-title-input">
                Voice note title (optional, shown on the cassette)
              </label>
              <input
                id="voice-title-input"
                type="text"
                dir="auto"
                className="luxe-input"
                maxLength={48}
                placeholder="Note to myself, Morning wish..."
                value={voiceTitle}
                onChange={(e) => setVoiceTitle(e.target.value)}
              />
            </div>

            <div className="voice-actions-row">
              {!recording ? (
                <button
                  type="button"
                  className="mini-btn"
                  disabled={busy}
                  onClick={handleStartRecording}
                >
                  <Mic size={14} /> {audioData ? 'Re-record (up to 60s)' : 'Record (up to 60s)'}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-gold"
                  style={{ padding: '0.45rem 0.9rem', fontSize: '0.84rem' }}
                  onClick={handleStopRecording}
                >
                  <span className="voice-rec-dot" />
                  <Square size={12} /> Stop ({formatDuration(recordSec)} / 1:00)
                </button>
              )}

              <label className="mini-btn" style={{ cursor: 'pointer' }}>
                <Upload size={14} /> {audioData ? 'Replace audio file' : 'Upload audio (mp3, m4a, wav)'}
                <input
                  type="file"
                  accept="audio/*,.mp3,.m4a,.wav,.ogg,.webm"
                  style={{ display: 'none' }}
                  onChange={handleAudioUpload}
                />
              </label>
            </div>

            {audioData && !recording && (
              <div style={{ display: 'grid', gap: '0.35rem' }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--gold-bright)' }}>
                  Preview ({formatDuration(durationSec)} · up to 3 voice notes per board)
                </span>
                <audio controls src={audioData} style={{ width: '100%', height: 36 }} />
              </div>
            )}
          </div>
        )}

        {mode === 'revival' && (
          <div style={{ display: 'grid', gap: '0.7rem', marginBottom: '0.8rem' }}>
            <div>
              <label className="field-label">A dream I still love</label>
              <input
                type="text"
                className="luxe-input"
                maxLength={140}
                placeholder="Learning calligraphy, finishing my sketchbook..."
                value={revival.lovedDream}
                onChange={(e) => setRevival({ ...revival, lovedDream: e.target.value })}
              />
            </div>
            <div>
              <label className="field-label">How I will look at it with a new mindset in 2027</label>
              <input
                type="text"
                className="luxe-input"
                maxLength={160}
                placeholder="Progress feels better than waiting for perfection..."
                value={revival.newMindset}
                onChange={(e) => setRevival({ ...revival, newMindset: e.target.value })}
              />
            </div>
            <div>
              <label className="field-label">One small first step I will take</label>
              <input
                type="text"
                className="luxe-input"
                maxLength={160}
                placeholder="15 calm minutes every Tuesday evening..."
                value={revival.firstStep}
                onChange={(e) => setRevival({ ...revival, firstStep: e.target.value })}
              />
            </div>

            <div className="purani-quote-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.6rem' }}>
                <div>
                  <p className="purani-quote-text" dir="auto">
                    “{inspiration.text}”
                  </p>
                  {inspiration.meaning && (
                    <p className="purani-quote-meaning">{inspiration.meaning}</p>
                  )}
                  <p className="purani-quote-author">— {inspiration.author}</p>
                </div>
                <button
                  type="button"
                  className="mini-btn"
                  title="Show another inspiring line"
                  onClick={() =>
                    setInspirationIdx((i) => (i + 1) % DREAMS_INSPIRATIONS.length)
                  }
                >
                  <RefreshCw size={12} />
                </button>
              </div>
            </div>
          </div>
        )}

        {mode === 'dua' && (
          <div style={{ marginBottom: '0.65rem' }}>
            <label className="field-label" htmlFor="dua-for-input">
              Dua / Prayer for yourself or someone else (optional — type @ or a name)
            </label>
            <input
              id="dua-for-input"
              type="text"
              dir="auto"
              className="luxe-input"
              maxLength={60}
              placeholder="For myself, my family, or @friend..."
              value={duaFor}
              onChange={(e) => setDuaFor(e.target.value)}
            />
          </div>
        )}

        {(mode === 'message' || mode === 'quote' || mode === 'future' || mode === 'word' || mode === 'dua') && (
          <div style={{ marginTop: mode === 'message' ? '0.45rem' : 0, marginBottom: '0.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.5rem' }}>
              <label className="field-label" htmlFor="dream-text-box">
                {mode === 'message' && 'Type your message (type @ to tag a friend)'}
                {mode === 'quote' && 'Quote to pin on your velvet board (type @ to tag a friend)'}
                {mode === 'dua' && 'Dua / Prayer (type @ to tag a friend)'}
                {mode === 'future' &&
                  'How will your future self feel? (Sealed to friends until Dec 31, 2027)'}
                {mode === 'word' && 'Your Word of 2027 + one line about it'}
              </label>
              <span className={`char-counter ${atLimit ? 'at-limit' : ''}`}>
                {activeCount} / {currentLimit}
              </span>
            </div>

            <textarea
              id="dream-text-box"
              rows={mode === 'word' ? 2 : 3}
              dir="auto"
              className="luxe-textarea wide-typing-box"
              maxLength={MAX_NOTE_CHARS}
              placeholder={
                mode === 'word'
                  ? 'CLARITY — choosing what truly matters...'
                  : mode === 'dua'
                    ? 'Write your Dua / Prayer here...'
                    : mode === 'future'
                      ? 'I feel calm, proud of showing up gently every week...'
                      : mode === 'quote'
                        ? 'Small, steady steps build an extraordinary year.'
                        : 'Write a dream, intention, or wish for 2027...'
              }
              value={text}
              onKeyDown={handleTextareaKeyDown}
              onChange={handleTextareaChange}
            />

            {atLimit && (
              <p className="char-limit-note">
                You reached the calm note limit ({MAX_NOTE_CHARS} characters) so all your words stay inside the shape.
              </p>
            )}
          </div>
        )}

        {/* @ Friend tag suggestions */}
        {mentionMatches.length > 0 && (
          <div className="mention-suggestions" style={{ marginBottom: '0.7rem' }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', alignSelf: 'center' }}>
              Tag friend:
            </span>
            {mentionMatches.map((f) => (
              <button
                key={f.id}
                type="button"
                className="mention-chip"
                onClick={() => pickFriend(f)}
              >
                @{f.name}
              </button>
            ))}
          </div>
        )}

        {/* Tagged friends pills & quick picker */}
        {otherFriends.length > 0 && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '0.4rem',
              marginBottom: '0.8rem',
            }}
          >
            <span
              style={{
                fontSize: '0.78rem',
                color: 'var(--text-muted)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Users size={13} /> Tag together:
            </span>
            {otherFriends.slice(0, 8).map((f) => {
              const active = taggedFriends.some((t) => t.boardId === f.id);
              return (
                <button
                  key={f.id}
                  type="button"
                  className="mention-chip"
                  style={{
                    opacity: active ? 1 : 0.68,
                    background: active ? 'rgba(228, 195, 120, 0.28)' : 'rgba(255,255,255,0.04)',
                  }}
                  onClick={() => {
                    if (active) {
                      setTaggedFriends((prev) => prev.filter((t) => t.boardId !== f.id));
                    } else {
                      setTaggedFriends((prev) => [...prev, { boardId: f.id, name: f.name }]);
                    }
                  }}
                >
                  {active ? '✓ ' : '+ '}
                  {f.name}
                </button>
              );
            })}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.6rem',
          }}
        >
          <button
            type="button"
            className="mini-btn"
            style={{
              borderColor: hidden ? 'var(--gold)' : undefined,
              color: hidden ? 'var(--gold-bright)' : undefined,
            }}
            onClick={() => setHidden((h) => !h)}
          >
            <EyeOff size={13} />
            <span>{hidden ? 'Hidden (only you see this)' : 'Visible to friends'}</span>
          </button>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {onCancel && (
              <button type="button" className="btn-ghost" onClick={onCancel}>
                Close
              </button>
            )}
            <button type="submit" className="btn-gold" disabled={busy}>
              {busy ? 'Saving...' : isEditing ? 'Save changes' : 'Stick it on my board'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
