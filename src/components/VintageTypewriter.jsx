import React, { useEffect, useMemo, useState } from 'react';
import { Volume2, VolumeX, ChevronDown, ChevronUp } from 'lucide-react';
import { soundEngine } from '../lib/sound';

const ROW_1 = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'];
const ROW_2 = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'];
const ROW_3 = ['Z', 'X', 'C', 'V', 'B', 'N', 'M', '⌫'];

function hasNonLatin(str) {
  return /[^\u0000-\u024F\s\p{P}\p{S}]/u.test(str || '');
}

function wrapLines(text, maxChars = 37) {
  const rawLines = (text || '').split('\n');
  const out = [];
  for (const raw of rawLines) {
    if (raw.length <= maxChars) {
      out.push(raw);
      continue;
    }
    let rest = raw;
    while (rest.length > maxChars) {
      let cut = rest.lastIndexOf(' ', maxChars);
      if (cut < 12) cut = maxChars;
      out.push(rest.slice(0, cut));
      rest = rest.slice(cut).trimStart();
    }
    if (rest.length > 0) out.push(rest);
  }
  return out;
}

export function VintageTypewriter({
  text,
  activeKey,
  enterPulse,
  ejecting,
  visible,
  onToggleVisible,
  onKeyTap,
}) {
  const [soundOn, setSoundOn] = useState(soundEngine.typewriterSoundEnabled);
  const [strikePulse, setStrikePulse] = useState(false);

  useEffect(() => {
    if (!text) return;
    setStrikePulse(true);
    const t = window.setTimeout(() => setStrikePulse(false), 140);
    return () => clearTimeout(t);
  }, [text]);

  const lines = useMemo(() => wrapLines(text || '', 37), [text]);
  const visibleLines = lines.slice(-6);
  const paperLift = Math.min(Math.max(lines.length - 1, 0), 4) * 15;
  const nonLatin = hasNonLatin(text);

  const toggleSound = () => {
    const next = !soundOn;
    soundEngine.typewriterSoundEnabled = next;
    setSoundOn(next);
  };

  if (!visible) {
    return (
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '0.5rem',
        }}
      >
        <button type="button" className="mini-btn" onClick={onToggleVisible}>
          <ChevronUp size={14} /> Show typewriter
        </button>
      </div>
    );
  }

  return (
    <div className="typewriter-stage">
      <div
        style={{
          width: '100%',
          maxWidth: 640,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '0.35rem',
          gap: '0.5rem',
        }}
      >
        <button
          type="button"
          className="mini-btn"
          onClick={toggleSound}
          aria-label={soundOn ? 'Mute typewriter clicks' : 'Enable typewriter clicks'}
        >
          {soundOn ? <Volume2 size={13} /> : <VolumeX size={13} />}
          <span>{soundOn ? 'Key clicks: On' : 'Key clicks: Off'}</span>
        </button>

        <button type="button" className="mini-btn" onClick={onToggleVisible}>
          <ChevronDown size={13} /> Hide
        </button>
      </div>

      <div className={`typewriter-svg-wrap ${ejecting ? 'is-ejecting' : ''}`}>
        <svg
          viewBox="0 0 600 400"
          role="img"
          aria-label="Vintage midnight-purple and gold typewriter"
          style={{ display: 'block', width: '100%', height: 'auto', overflow: 'visible' }}
        >
          <defs>
            <linearGradient id="twBody" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2c174d" />
              <stop offset="48%" stopColor="#1b0d33" />
              <stop offset="100%" stopColor="#100720" />
            </linearGradient>
            <linearGradient id="twGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f8e6b8" />
              <stop offset="50%" stopColor="#d8b05c" />
              <stop offset="100%" stopColor="#9c752b" />
            </linearGradient>
            <linearGradient id="twSilver" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#eef2fb" />
              <stop offset="55%" stopColor="#aeb7ca" />
              <stop offset="100%" stopColor="#6f778b" />
            </linearGradient>
            <linearGradient id="twPaper" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fcf7ed" />
              <stop offset="100%" stopColor="#efe2cc" />
            </linearGradient>
            <linearGradient id="twPlaten" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b2b52" />
              <stop offset="45%" stopColor="#181026" />
              <stop offset="100%" stopColor="#0b0614" />
            </linearGradient>
            <clipPath id="paperClip">
              <rect x="118" y="-40" width="364" height="196" rx="4" />
            </clipPath>
            <filter id="goldGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Back paper support plate (wider from sides, same height) */}
          <path
            d="M128 140 L146 68 L454 68 L472 140 Z"
            fill="#140926"
            stroke="url(#twGold)"
            strokeWidth="2"
          />

          {/* Wider sheet of paper coming out of the top */}
          <g clipPath="url(#paperClip)">
            <g
              className="tw-paper-group"
              style={{
                transform: `translateY(${Math.max(-52, 18 - paperLift)}px)`,
                transition: 'transform 0.24s ease-out',
              }}
            >
              <rect
                x="136"
                y="16"
                width="328"
                height="168"
                rx="3"
                fill="url(#twPaper)"
                stroke="#d6c4a8"
                strokeWidth="1.2"
              />
              {/* Faint paper header rule */}
              <line x1="154" y1="36" x2="446" y2="36" stroke="#d9c6a9" strokeWidth="1" />

              {visibleLines.length === 0 ? (
                <text
                  x="154"
                  y="62"
                  fill="#9b8977"
                  fontSize="12"
                  fontFamily="'Special Elite', monospace"
                >
                  Start typing your dream...
                </text>
              ) : (
                visibleLines.map((line, i) => (
                  <text
                    key={i}
                    x="154"
                    y={58 + i * 17}
                    fill="#241a2e"
                    fontSize={nonLatin ? '12.5' : '12'}
                    fontFamily={
                      nonLatin
                        ? "'DM Sans', system-ui, sans-serif"
                        : "'Special Elite', 'Courier New', monospace"
                    }
                  >
                    {line}
                  </text>
                ))
              )}

              {/* Subtle typing strike cursor bar */}
              <rect
                x={Math.min(442, 154 + (visibleLines[visibleLines.length - 1] || '').length * 7.1)}
                y={46 + Math.max(0, visibleLines.length - 1) * 17}
                width="2.5"
                height="14"
                fill={strikePulse ? '#d49d38' : '#7b5d3b'}
                opacity={strikePulse ? 1 : 0.7}
              />
            </g>
          </g>

          {/* Carriage return lever on left */}
          <g
            style={{
              transformOrigin: '108px 146px',
              transform: enterPulse ? 'rotate(24deg)' : 'rotate(0deg)',
              transition: 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <path
              d="M108 146 L68 122 Q56 115 62 105 L77 101"
              fill="none"
              stroke="url(#twSilver)"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <ellipse cx="76" cy="101" rx="10" ry="5" fill="url(#twGold)" />
          </g>

          {/* Platen (roller) + knobs on both sides */}
          <rect x="44" y="136" width="16" height="24" rx="4" fill="url(#twGold)" />
          <rect x="24" y="130" width="22" height="36" rx="7" fill="url(#twSilver)" stroke="#3b2e4d" strokeWidth="1.5" />
          <rect x="540" y="136" width="16" height="24" rx="4" fill="url(#twGold)" />
          <rect x="554" y="130" width="22" height="36" rx="7" fill="url(#twSilver)" stroke="#3b2e4d" strokeWidth="1.5" />

          <rect
            x="60"
            y="132"
            width="480"
            height="32"
            rx="12"
            fill="url(#twPlaten)"
            stroke="url(#twGold)"
            strokeWidth="2"
          />
          {/* Paper bail bar with two gold rollers */}
          <line x1="136" y1="145" x2="464" y2="145" stroke="url(#twSilver)" strokeWidth="2.5" />
          <circle cx="194" cy="145" r="4.5" fill="url(#twGold)" />
          <circle cx="406" cy="145" r="4.5" fill="url(#twGold)" />

          {/* Tapered vintage typewriter body */}
          <path
            d="M106 162 L494 162 L526 226 L544 346 Q546 370 520 372 L80 372 Q54 370 56 346 L74 226 Z"
            fill="url(#twBody)"
            stroke="url(#twGold)"
            strokeWidth="2.5"
          />
          {/* Inner stepped silver-gold frame */}
          <path
            d="M122 176 L478 176 L498 220 L102 220 Z"
            fill="#130824"
            stroke="rgba(228,195,120,0.35)"
            strokeWidth="1.4"
          />

          {/* Ribbon spools accent */}
          <circle cx="160" cy="196" r="14" fill="#1e1036" stroke="url(#twGold)" strokeWidth="2" />
          <circle cx="160" cy="196" r="4" fill="url(#twSilver)" />
          <circle cx="440" cy="196" r="14" fill="#1e1036" stroke="url(#twGold)" strokeWidth="2" />
          <circle cx="440" cy="196" r="4" fill="url(#twSilver)" />

          {/* Gold Name Plate */}
          <rect
            x="232"
            y="186"
            width="136"
            height="22"
            rx="5"
            fill="#1a0d2e"
            stroke="url(#twGold)"
            strokeWidth="1.5"
          />
          <text
            x="300"
            y="201"
            textAnchor="middle"
            fill="#f4dda3"
            fontSize="10"
            letterSpacing="2.4"
            fontFamily="'Cormorant Garamond', Georgia, serif"
            fontWeight="700"
          >
            MANIFEST · 27
          </text>

          {/* Keyboard well */}
          <path
            d="M96 232 L504 232 L522 352 Q522 360 510 360 L90 360 Q78 360 78 352 Z"
            fill="#0d051a"
            stroke="rgba(217,222,235,0.22)"
            strokeWidth="1.2"
          />

          {/* Row 1 keys */}
          {ROW_1.map((k, idx) => {
            const cx = 129 + idx * 38;
            const cy = 252;
            const pressed = activeKey === k;
            return (
              <g
                key={k}
                style={{
                  transform: pressed ? 'translateY(3px)' : 'translateY(0)',
                  transition: 'transform 0.08s ease',
                  cursor: 'pointer',
                }}
                filter={pressed ? 'url(#goldGlow)' : undefined}
                onClick={() => onKeyTap?.(k)}
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r="14"
                  fill={pressed ? '#4f3314' : '#1b1030'}
                  stroke={pressed ? '#fff0c2' : 'url(#twGold)'}
                  strokeWidth={pressed ? '2.6' : '1.8'}
                />
                <text
                  x={cx}
                  y={cy + 4}
                  textAnchor="middle"
                  fill={pressed ? '#fff5d6' : '#e6e9f2'}
                  fontSize="11"
                  fontFamily="'DM Sans', sans-serif"
                  fontWeight="600"
                >
                  {k}
                </text>
              </g>
            );
          })}

          {/* Row 2 keys */}
          {ROW_2.map((k, idx) => {
            const cx = 148 + idx * 38;
            const cy = 285;
            const pressed = activeKey === k || (activeKey === 'GENERIC' && k === 'G');
            return (
              <g
                key={k}
                style={{
                  transform: pressed ? 'translateY(3px)' : 'translateY(0)',
                  transition: 'transform 0.08s ease',
                  cursor: 'pointer',
                }}
                filter={pressed ? 'url(#goldGlow)' : undefined}
                onClick={() => onKeyTap?.(k)}
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r="14"
                  fill={pressed ? '#4f3314' : '#1b1030'}
                  stroke={pressed ? '#fff0c2' : 'url(#twGold)'}
                  strokeWidth={pressed ? '2.6' : '1.8'}
                />
                <text
                  x={cx}
                  y={cy + 4}
                  textAnchor="middle"
                  fill={pressed ? '#fff5d6' : '#e6e9f2'}
                  fontSize="11"
                  fontFamily="'DM Sans', sans-serif"
                  fontWeight="600"
                >
                  {k}
                </text>
              </g>
            );
          })}

          {/* Row 3 keys */}
          {ROW_3.map((k, idx) => {
            const cx = 167 + idx * 38;
            const cy = 318;
            const isBack = k === '⌫';
            const pressed = activeKey === k || (isBack && activeKey === 'BACKSPACE');
            return (
              <g
                key={k}
                style={{
                  transform: pressed ? 'translateY(3px)' : 'translateY(0)',
                  transition: 'transform 0.08s ease',
                  cursor: 'pointer',
                }}
                filter={pressed ? 'url(#goldGlow)' : undefined}
                onClick={() => onKeyTap?.(isBack ? 'BACKSPACE' : k)}
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r="14"
                  fill={pressed ? '#4f3314' : '#1b1030'}
                  stroke={pressed ? '#fff0c2' : 'url(#twGold)'}
                  strokeWidth={pressed ? '2.6' : '1.8'}
                />
                <text
                  x={cx}
                  y={cy + 4}
                  textAnchor="middle"
                  fill={pressed ? '#fff5d6' : '#e6e9f2'}
                  fontSize="11"
                  fontFamily="'DM Sans', sans-serif"
                  fontWeight="600"
                >
                  {k}
                </text>
              </g>
            );
          })}

          {/* Enter return key on right */}
          <g
            style={{
              transform: activeKey === 'ENTER' ? 'translateY(3px)' : 'translateY(0)',
              transition: 'transform 0.08s ease',
              cursor: 'pointer',
            }}
            filter={activeKey === 'ENTER' ? 'url(#goldGlow)' : undefined}
            onClick={() => onKeyTap?.('ENTER')}
          >
            <rect
              x="456"
              y="304"
              width="38"
              height="26"
              rx="13"
              fill={activeKey === 'ENTER' ? '#4f3314' : '#1b1030'}
              stroke={activeKey === 'ENTER' ? '#fff0c2' : 'url(#twGold)'}
              strokeWidth="1.8"
            />
            <text
              x="475"
              y="321"
              textAnchor="middle"
              fill="#f4dda3"
              fontSize="11"
              fontWeight="600"
            >
              ↵
            </text>
          </g>

          {/* Long Space Bar */}
          <g
            style={{
              transform: activeKey === 'SPACE' ? 'translateY(3px)' : 'translateY(0)',
              transition: 'transform 0.08s ease',
              cursor: 'pointer',
            }}
            filter={activeKey === 'SPACE' ? 'url(#goldGlow)' : undefined}
            onClick={() => onKeyTap?.('SPACE')}
          >
            <rect
              x="186"
              y="339"
              width="228"
              height="16"
              rx="8"
              fill={activeKey === 'SPACE' ? '#4f3314' : '#1f1236'}
              stroke={activeKey === 'SPACE' ? '#fff0c2' : 'url(#twGold)'}
              strokeWidth="1.8"
            />
          </g>
        </svg>
      </div>
    </div>
  );
}
