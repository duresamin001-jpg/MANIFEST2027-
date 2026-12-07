// Voice note helper: recording MIME selection, upload validation/compression, and single-player control

const MAX_AUDIO_DATA_CHARS = 860000;
const MAX_DURATION_SEC = 60;

export function pickSupportedAudioMimeType() {
  if (typeof window === 'undefined' || typeof window.MediaRecorder === 'undefined') {
    return '';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/mp4',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const mime of candidates) {
    try {
      if (window.MediaRecorder.isTypeSupported(mime)) {
        return mime;
      }
    } catch {
      // ignore unsupported check
    }
  }
  return '';
}

export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read audio file.'));
    reader.readAsDataURL(blob);
  });
}

export function getAudioDurationFromBlob(blob) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const audio = new Audio();
    let settled = false;

    const finish = (sec) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(sec) && sec > 0 ? sec : 0);
    };

    const timeout = window.setTimeout(() => finish(0), 2500);

    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      window.clearTimeout(timeout);
      if (audio.duration === Infinity) {
        // WebM from MediaRecorder sometimes reports Infinity until seek
        audio.currentTime = 1e6;
        audio.ontimeupdate = () => {
          audio.ontimeupdate = null;
          finish(audio.duration);
        };
      } else {
        finish(audio.duration);
      }
    };
    audio.onerror = () => {
      window.clearTimeout(timeout);
      finish(0);
    };
    audio.src = url;
  });
}

function encodeMonoWav(audioBuffer, targetRate = 11025) {
  const srcRate = audioBuffer.sampleRate;
  const ratio = srcRate / targetRate;
  const outLen = Math.max(1, Math.floor(audioBuffer.length / ratio));
  const numChannels = audioBuffer.numberOfChannels;

  const samples = new Float32Array(outLen);
  for (let ch = 0; ch < numChannels; ch += 1) {
    const channelData = audioBuffer.getChannelData(ch);
    for (let i = 0; i < outLen; i += 1) {
      samples[i] += channelData[Math.min(channelData.length - 1, Math.floor(i * ratio))] / numChannels;
    }
  }

  const buffer = new ArrayBuffer(44 + outLen * 2);
  const view = new DataView(buffer);
  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + outLen * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, targetRate, true);
  view.setUint32(28, targetRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, outLen * 2, true);

  let offset = 44;
  for (let i = 0; i < outLen; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

async function tryDownsampleAudioBlob(blob) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  const ctx = new AudioCtx();
  try {
    const arr = await blob.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arr);
    if (decoded.duration > MAX_DURATION_SEC + 0.8) {
      throw new Error('Voice notes can be up to 60 seconds long.');
    }
    const compactWav = encodeMonoWav(decoded, 11025);
    const dataUrl = await blobToDataUrl(compactWav);
    return {
      audioData: dataUrl,
      durationSec: Math.max(1, Math.min(MAX_DURATION_SEC, Math.round(decoded.duration))),
    };
  } finally {
    ctx.close().catch(() => {});
  }
}

async function hasAudioMagicSignature(file) {
  if (!file || typeof file.slice !== 'function') return false;
  const buf = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (buf.length < 4) return false;
  // WAV: RIFF....WAVE
  if (
    buf.length >= 12 &&
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x41 &&
    buf[10] === 0x56 &&
    buf[11] === 0x45
  ) {
    return true;
  }
  // OGG: OggS
  if (buf[0] === 0x4f && buf[1] === 0x67 && buf[2] === 0x67 && buf[3] === 0x53) return true;
  // WebM / Matroska: 1A 45 DF A3
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return true;
  // MP3: ID3 tag or MPEG sync frame (FF E0 mask)
  if (buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) return true;
  if (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0) return true;
  // MP4 / M4A: ....ftyp
  if (
    buf.length >= 8 &&
    buf[4] === 0x66 &&
    buf[5] === 0x74 &&
    buf[6] === 0x79 &&
    buf[7] === 0x70
  ) {
    return true;
  }
  return false;
}

export async function fileToAudioPayload(file) {
  if (!file) throw new Error('Please choose an audio file.');
  const extOk = /\.(mp3|m4a|mp4|wav|ogg|webm|aac)$/i.test(file.name || '');
  const mimeOk = !file.type || file.type.startsWith('audio/') || file.type === 'video/mp4';
  const sigOk = await hasAudioMagicSignature(file);
  if ((!extOk && !mimeOk) || !sigOk) {
    throw new Error('Please choose a real audio file (mp3, m4a, wav, ogg, or webm).');
  }

  const measuredSec = await getAudioDurationFromBlob(file);
  if (measuredSec > MAX_DURATION_SEC + 0.8) {
    throw new Error('Please choose a voice note that is 60 seconds or shorter.');
  }

  let audioData = await blobToDataUrl(file);
  let durationSec = measuredSec ? Math.max(1, Math.min(MAX_DURATION_SEC, Math.round(measuredSec))) : 15;

  if (audioData.length > MAX_AUDIO_DATA_CHARS) {
    const compressed = await tryDownsampleAudioBlob(file);
    if (!compressed || compressed.audioData.length > MAX_AUDIO_DATA_CHARS) {
      throw new Error('That audio file is too large. Please try a shorter recording or compressed mp3/m4a.');
    }
    audioData = compressed.audioData;
    durationSec = compressed.durationSec;
  }

  return { audioData, durationSec };
}

export function formatDuration(seconds = 0) {
  const safe = Math.max(0, Math.round(Number(seconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

// Single global audio playback manager (never autoplays, only 1 plays at a time)
let activeAudioEl = null;
let activeId = null;
const listeners = new Set();

function notifyListeners() {
  for (const fn of listeners) {
    try {
      fn(activeId);
    } catch {
      // ignore listener errors
    }
  }
}

export function subscribeVoicePlayback(fn) {
  listeners.add(fn);
  fn(activeId);
  return () => listeners.delete(fn);
}

export function stopVoiceNote(targetId = null) {
  if (targetId && activeId !== targetId) return;
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {
      // ignore pause errors
    }
    activeAudioEl = null;
  }
  activeId = null;
  notifyListeners();
}

export async function toggleVoiceNote(id, src) {
  if (!src) return;
  if (activeId === id) {
    stopVoiceNote();
    return;
  }

  stopVoiceNote();

  const audio = new Audio(src);
  activeAudioEl = audio;
  activeId = id;
  notifyListeners();

  audio.onended = () => {
    if (activeId === id) {
      stopVoiceNote();
    }
  };
  audio.onerror = () => {
    if (activeId === id) {
      stopVoiceNote();
    }
  };

  try {
    await audio.play();
  } catch {
    if (activeId === id) {
      stopVoiceNote();
    }
  }
}
