import React, { useEffect, useId, useMemo, useRef, useState } from 'react';

// 14 lanterns on laptop, 8 on phone (mobile: true on 8), spread evenly left, middle, and right
// Heights (width * 1.25): back 260-340px desk / 180-240px phone; mid 140-200px / 110-150px; front 80-120px / 60-90px
const LANTERNS = [
  // Back layer (5 on laptop, 3 on phone): very big, soft blur, easy to see
  { id: 'l1', left: '3%', wDesk: 240, wMob: 168, dur: 76, delay: -8, layer: 'back', sway: 16, mobile: true },
  { id: 'l2', left: '41%', wDesk: 256, wMob: 176, dur: 82, delay: -34, layer: 'back', sway: -14, mobile: true, center: true },
  { id: 'l3', left: '78%', wDesk: 224, wMob: 156, dur: 72, delay: -54, layer: 'back', sway: 14, mobile: true },
  { id: 'l4', left: '22%', wDesk: 216, wMob: 152, dur: 79, delay: -20, layer: 'back', sway: 13, mobile: false },
  { id: 'l5', left: '61%', wDesk: 248, wMob: 172, dur: 74, delay: -61, layer: 'back', sway: -12, mobile: false, center: true },

  // Middle layer (5 on laptop, 3 on phone): medium-large size & calm speed across left, middle, right
  { id: 'l6', left: '12%', wDesk: 136, wMob: 104, dur: 58, delay: -12, layer: 'mid', sway: 13, mobile: true },
  { id: 'l7', left: '53%', wDesk: 148, wMob: 114, dur: 62, delay: -39, layer: 'mid', sway: -13, mobile: true, center: true },
  { id: 'l8', left: '85%', wDesk: 124, wMob: 96, dur: 55, delay: -28, layer: 'mid', sway: -12, mobile: true },
  { id: 'l9', left: '33%', wDesk: 128, wMob: 98, dur: 60, delay: -48, layer: 'mid', sway: 12, mobile: false, center: true },
  { id: 'l10', left: '71%', wDesk: 144, wMob: 108, dur: 64, delay: -5, layer: 'mid', sway: -11, mobile: false },

  // Front layer (4 on laptop, 2 on phone): brighter accents spread across screen
  { id: 'l11', left: '28%', wDesk: 76, wMob: 58, dur: 46, delay: -15, layer: 'front', sway: 10, mobile: true, center: true },
  { id: 'l12', left: '89%', wDesk: 88, wMob: 68, dur: 49, delay: -31, layer: 'front', sway: -10, mobile: true },
  { id: 'l13', left: '6%', wDesk: 70, wMob: 54, dur: 44, delay: -23, layer: 'front', sway: 9, mobile: false },
  { id: 'l14', left: '64%', wDesk: 90, wMob: 70, dur: 51, delay: -39, layer: 'front', sway: -11, mobile: false, center: true },
];

const GOLD_PARTICLES = [
  { id: 'p1', left: '12%', size: 3, dur: 28, delay: -4, mobile: true },
  { id: 'p2', left: '84%', size: 2.5, dur: 32, delay: -15, mobile: true },
  { id: 'p3', left: '24%', size: 2.5, dur: 26, delay: -21, mobile: true },
  { id: 'p4', left: '73%', size: 3, dur: 30, delay: -9, mobile: true },
  { id: 'p5', left: '38%', size: 2, dur: 34, delay: -18, mobile: false },
  { id: 'p6', left: '61%', size: 2.5, dur: 29, delay: -7, mobile: false },
  { id: 'p7', left: '94%', size: 2, dur: 27, delay: -12, mobile: false },
  { id: 'p8', left: '6%', size: 2.5, dur: 31, delay: -24, mobile: false },
];

function LanternSvg({ width = null, nameLabel = null, svgClassName = 'lantern-svg' }) {
  const uid = useId().replace(/:/g, '');
  const glowId = `lg_${uid}`;
  const bodyId = `lb_${uid}`;
  const textGlowId = `ltg_${uid}`;

  // Use first name only (up to 14 chars) and scale down cleanly for longer/wider names
  const rawFirst = nameLabel ? String(nameLabel).trim().split(/\s+/)[0] : '';
  const chars = Array.from(rawFirst);
  const cleanName = chars.length > 0 ? chars.slice(0, 14).join('') : null;
  const len = cleanName ? Array.from(cleanName).length : 0;
  const fontSize = cleanName
    ? len <= 4
      ? 11.4
      : len <= 6
        ? 9.4
        : len <= 9
          ? 7.4
          : len <= 12
            ? 5.9
            : 5.0
    : 8;

  return (
    <svg
      viewBox="0 0 64 80"
      className={width ? undefined : svgClassName}
      width={width || undefined}
      height={width ? Math.round((width * 80) / 64) : undefined}
      aria-hidden="true"
      style={{ display: 'block', overflow: 'visible' }}
    >
      <defs>
        <radialGradient id={glowId} cx="50%" cy="54%" r="60%">
          <stop offset="0%" stopColor="#fff9e2" stopOpacity="1" />
          <stop offset="38%" stopColor="#efc76e" stopOpacity="0.62" />
          <stop offset="72%" stopColor="#d89d6c" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#e8c373" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={bodyId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f8df9f" stopOpacity="0.88" />
          <stop offset="56%" stopColor="#e7b85e" stopOpacity="0.96" />
          <stop offset="100%" stopColor="#fff7d8" stopOpacity="1" />
        </linearGradient>
        {cleanName && (
          <filter id={textGlowId} x="-35%" y="-35%" width="170%" height="170%">
            <feDropShadow dx="0" dy="0" stdDeviation="1.4" floodColor="#fff5cc" floodOpacity="0.9" />
          </filter>
        )}
      </defs>
      {/* Bigger, warmer ambient glow */}
      <circle cx="32" cy="40" r="44" fill={`url(#${glowId})`} />
      {/* Thin top rim */}
      <ellipse cx="32" cy="18" rx="13" ry="3" fill="none" stroke="#f7e4b4" strokeWidth="1.5" opacity="0.82" />
      {/* Champagne-gold lantern body */}
      <path
        d="M19 18 Q12 38 20 58 L44 58 Q52 38 45 18 Z"
        fill={`url(#${bodyId})`}
        stroke="#f6e3b5"
        strokeWidth="1.2"
      />
      {/* Warm inner light */}
      <ellipse cx="32" cy="44" rx="8" ry="10" fill="#fff9e8" opacity="0.86" />
      {/* Bold glowing cream-gold Name inside lantern (English, Hindi, Urdu, Arabic) */}
      {cleanName && (
        <text
          x="32"
          y="38"
          textAnchor="middle"
          dominantBaseline="central"
          fill="#fff6cf"
          stroke="rgba(42, 18, 60, 0.52)"
          strokeWidth="0.95"
          paintOrder="stroke"
          filter={`url(#${textGlowId})`}
          fontWeight="800"
          fontSize={fontSize}
          fontFamily="'DM Sans', 'Noto Sans Arabic', 'Noto Sans Devanagari', system-ui, sans-serif"
          direction="auto"
        >
          {cleanName}
        </text>
      )}
      {/* Thin bottom edge */}
      <line x1="21" y1="59" x2="43" y2="59" stroke="#c89a48" strokeWidth="1.8" strokeLinecap="round" />
      {/* Small gold sparkle for name lantern */}
      {cleanName && (
        <path
          d="M52 14 L53.6 18.4 L58 20 L53.6 21.6 L52 26 L50.4 21.6 L46 20 L50.4 18.4 Z"
          fill="#fff4cf"
          opacity="0.92"
        />
      )}
    </svg>
  );
}

export function CosmicBackdrop({ postedCelebration = null, tiltPermissionNeeded = false, onRequestTiltPermission }) {
  const [tabHidden, setTabHidden] = useState(
    () => typeof document !== 'undefined' && document.hidden
  );
  const [ambientReady, setAmbientReady] = useState(false);
  const [isLowPower] = useState(() => {
    if (typeof navigator === 'undefined') return false;
    const lowCores = typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 2;
    const lowMem = typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 2;
    const saveData = Boolean(navigator.connection && navigator.connection.saveData);
    return lowCores || lowMem || saveData;
  });
  const [shootingStars, setShootingStars] = useState([]);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [activeNameLantern, setActiveNameLantern] = useState(null);

  const timerRef = useRef(null);
  const rafRef = useRef(null);
  const targetParallaxRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    // Let main UI paint first before mounting ambient layer animations (helps slow 3G/older phones)
    const t = window.setTimeout(() => setAmbientReady(true), 80);
    return () => clearTimeout(t);
  }, []);

  const stars = useMemo(() => {
    return Array.from({ length: 44 }, (_, i) => {
      const left = ((i * 37 + 13) % 97) + 1;
      const top = ((i * 53 + 7) % 95) + 1;
      const size = i % 5 === 0 ? 3 : i % 2 === 0 ? 2 : 1.5;
      const dur = 4.5 + (i % 6) * 0.9;
      const delay = (i % 7) * 0.65;
      return { id: i, left, top, size, dur, delay };
    });
  }, []);

  useEffect(() => {
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Gentle 3D parallax: mouse on laptop, tilt on phone (auto-disabled on low-power devices)
  useEffect(() => {
    const reducedMotion =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || tabHidden || isLowPower || !ambientReady) return;

    const commitParallax = () => {
      rafRef.current = null;
      setParallax({ ...targetParallaxRef.current });
    };

    const scheduleFrame = () => {
      if (!rafRef.current) {
        rafRef.current = window.requestAnimationFrame(commitParallax);
      }
    };

    const onPointerMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      targetParallaxRef.current = { x: nx, y: ny };
      scheduleFrame();
    };

    const onDeviceOrientation = (e) => {
      if (typeof e.gamma !== 'number' || typeof e.beta !== 'number') return;
      const nx = Math.max(-1, Math.min(1, e.gamma / 30));
      const ny = Math.max(-1, Math.min(1, (e.beta - 40) / 30));
      targetParallaxRef.current = { x: nx, y: ny };
      scheduleFrame();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('deviceorientation', onDeviceOrientation, { passive: true });

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('deviceorientation', onDeviceOrientation);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [tabHidden]);

  // Regular shooting stars (every 6 to 10 seconds, 1-in-4 chance of a pair, back layer behind lanterns)
  useEffect(() => {
    const reducedMotion =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion || tabHidden || isLowPower || !ambientReady) {
      setShootingStars([]);
      return;
    }

    const extraTimers = [];

    const spawnOne = (offsetIdx = 0) => {
      const id = `ss_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const lenDesk = 260 + Math.round(Math.random() * 130); // 260..390px
      const lenMob = 160 + Math.round(Math.random() * 85);   // 160..245px
      const star = {
        id,
        top: 6 + Math.round(Math.random() * 34) + offsetIdx * 7,
        left: 4 + Math.round(Math.random() * 68),
        angle: 11 + Math.round(Math.random() * 14),
        lenDesk,
        lenMob,
      };
      setShootingStars((prev) => [...prev.slice(-3), star]);
      const cleanup = window.setTimeout(() => {
        setShootingStars((prev) => prev.filter((s) => s.id !== id));
      }, 1650);
      extraTimers.push(cleanup);
    };

    const scheduleNext = () => {
      const waitMs = 6000 + Math.floor(Math.random() * 4000);
      timerRef.current = window.setTimeout(() => {
        if (!document.hidden) {
          spawnOne(0);
          // 1 in 4 times show a second shooting star close together
          if (Math.random() < 0.25) {
            const pairTimer = window.setTimeout(() => {
              if (!document.hidden) spawnOne(1);
            }, 420);
            extraTimers.push(pairTimer);
          }
        }
        scheduleNext();
      }, waitMs);
    };

    scheduleNext();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      extraTimers.forEach(clearTimeout);
    };
  }, [tabHidden]);

  // Board posted celebration: 1 rising Name Lantern (8-10s) + 3 staggered shooting stars
  useEffect(() => {
    if (!postedCelebration?.name) return;
    const reducedMotion =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    setActiveNameLantern({
      id: postedCelebration.id || Date.now(),
      name: postedCelebration.name,
    });
    const clearLantern = window.setTimeout(() => {
      setActiveNameLantern(null);
    }, 10400);

    const burstTimers = [];
    if (!reducedMotion) {
      [0, 550, 1200].forEach((delay, idx) => {
        const t = window.setTimeout(() => {
          const sid = `burst_${Date.now()}_${idx}`;
          const star = {
            id: sid,
            top: 6 + idx * 6,
            left: 14 + idx * 18,
            angle: 14 + idx * 3,
            lenDesk: 290 + idx * 35,
            lenMob: 175 + idx * 25,
          };
          setShootingStars((prev) => [...prev.slice(-3), star]);
          window.setTimeout(() => {
            setShootingStars((prev) => prev.filter((s) => s.id !== sid));
          }, 1650);
        }, delay);
        burstTimers.push(t);
      });
    }

    return () => {
      clearTimeout(clearLantern);
      burstTimers.forEach(clearTimeout);
    };
  }, [postedCelebration]);

  return (
    <div
      className={`cosmic-backdrop ${tabHidden ? 'backdrop-paused' : ''} ${isLowPower ? 'backdrop-lite' : ''}`}
      aria-hidden="true"
    >
      {/* Far-back rotating faint gold planetary rings */}
      {ambientReady && !isLowPower && (
        <div className="orbital-rings-wrap">
          <div className="orbital-ring orbital-ring--outer" />
          <div className="orbital-ring orbital-ring--inner" />
        </div>
      )}

      {/* Existing twinkling stars */}
      {stars.map((s) => (
        <span
          key={s.id}
          className="star-dot"
          style={{
            left: `${s.left}%`,
            top: `${s.top}%`,
            width: `${s.size}px`,
            height: `${s.size}px`,
            '--twinkle-dur': `${s.dur}s`,
            '--twinkle-delay': `${s.delay}s`,
          }}
        />
      ))}

      {/* Tiny slow drifting gold light particles */}
      {ambientReady &&
        !isLowPower &&
        GOLD_PARTICLES.map((p) => (
          <span
            key={p.id}
            className={`gold-particle ${!p.mobile ? 'lantern-desktop-only' : ''}`}
            style={{
              left: p.left,
              width: `${p.size}px`,
              height: `${p.size}px`,
              '--p-dur': `${p.dur}s`,
              '--p-delay': `${p.delay}s`,
            }}
          />
        ))}

      {/* Shooting stars in the back layer behind the lanterns */}
      {ambientReady && (
        <div className="shooting-stars-layer">
          {shootingStars.map((s) => (
            <div
              key={s.id}
              className="shooting-star"
              style={{
                top: `${s.top}%`,
                left: `${s.left}%`,
                '--star-angle': `${s.angle}deg`,
                '--star-len-desk': `${s.lenDesk || 320}px`,
                '--star-len-mob': `${s.lenMob || 200}px`,
              }}
            />
          ))}
        </div>
      )}

      {/* 3-layer 3D parallax floating lanterns */}
      {ambientReady &&
        ['back', 'mid', 'front'].map((layerName) => {
          const mult = layerName === 'back' ? 6 : layerName === 'mid' ? 14 : 24;
          const tx = Math.round(parallax.x * mult * 10) / 10;
          const ty = Math.round(parallax.y * mult * 10) / 10;
          const layerLanterns = LANTERNS.filter(
            (l) => l.layer === layerName && (!isLowPower || l.mobile)
          );
          return (
            <div
              key={layerName}
              className={`lantern-depth-layer lantern-depth-layer--${layerName}`}
              style={{ transform: `translate3d(${tx}px, ${ty}px, 0)` }}
            >
              {layerLanterns.map((l) => (
              <div
                key={l.id}
                className={[
                  'floating-lantern',
                  `floating-lantern--${l.layer}`,
                  l.center ? 'floating-lantern--center' : '',
                  !l.mobile ? 'lantern-desktop-only' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={{
                  left: l.left,
                  '--rise-dur': `${l.dur}s`,
                  '--rise-delay': `${l.delay}s`,
                  '--sway-x': `${l.sway}px`,
                  '--lw-desk': `${l.wDesk}px`,
                  '--lh-desk': `${Math.round((l.wDesk * 80) / 64)}px`,
                  '--lw-mob': `${l.wMob}px`,
                  '--lh-mob': `${Math.round((l.wMob * 80) / 64)}px`,
                }}
              >
                <LanternSvg />
              </div>
            ))}
          </div>
        );
      })}

      {/* Name Lantern rising once when a board is posted (~1.5x bigger, bold cream-gold glow) */}
      {activeNameLantern && (
        <div key={activeNameLantern.id} className="name-lantern-rise">
          <LanternSvg nameLabel={activeNameLantern.name} svgClassName="name-lantern-svg" />
        </div>
      )}
    </div>
  );
}
