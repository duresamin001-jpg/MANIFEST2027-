import React, { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  APP_CONFIG,
  EXAMPLE_BOARDS,
  EXAMPLE_MINI_SCENES,
  getCountdownStats,
} from '../config';
import { Pinboard } from '../components/Pinboard';

export function HomeScreen({ hasBoard, boardCount, maxBoards, deadlineDate, onStartBoard }) {
  const stats = useMemo(
    () => getCountdownStats(new Date(), deadlineDate || APP_CONFIG.deadlineDate),
    [deadlineDate]
  );
  const [activeExampleIdx, setActiveExampleIdx] = useState(0);
  const currentExample = EXAMPLE_BOARDS[activeExampleIdx] || EXAMPLE_BOARDS[0];

  return (
    <div>
      <section className="hero-section">
        <div className="hero-eyebrow">
          A 2027 Time Capsule · {boardCount}/{maxBoards} Boards
        </div>
        <h1 className="hero-title">{APP_CONFIG.appName}</h1>
        <p className="hero-subtitle">{APP_CONFIG.tagline}</p>

        <button type="button" className="btn-gold" onClick={onStartBoard}>
          <span>{hasBoard ? 'Open my board' : 'Start my board'}</span>
          <ArrowRight size={17} />
        </button>

        <div>
          <div className="countdown-strip" aria-label="2027 countdown">
            <div className="countdown-cell">
              <span className="countdown-num">{stats.daysTo2027}</span>
              <span className="countdown-label">days until 2027</span>
            </div>
            <div
              className="countdown-divider"
              style={{ width: 1, background: 'rgba(228,195,120,0.22)', alignSelf: 'stretch' }}
              aria-hidden="true"
            />
            <div className="countdown-cell">
              <span className="countdown-num">
                {stats.isDeadlineReached ? 'Open' : stats.daysToDeadline}
              </span>
              <span className="countdown-label">
                {stats.isDeadlineReached
                  ? 'Our 2027 Dreams is live'
                  : `days until ${stats.deadlineLabel} deadline`}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="How it works">
        <div className="steps-grid">
          <div className="step-card">
            <div className="step-num">One</div>
            <h2 className="step-title">Make your board</h2>
            <p className="step-desc">
              Type your name and pin polaroids, quotes, and vintage-typed wishes onto your midnight velvet board.
            </p>
          </div>
          <div className="step-card">
            <div className="step-num">Two</div>
            <h2 className="step-title">Share the link</h2>
            <p className="step-desc">
              Send one quiet link to your friends — up to 30 boards, no sign-up needed.
            </p>
          </div>
          <div className="step-card">
            <div className="step-num">Three</div>
            <h2 className="step-title">Read each other’s dreams</h2>
            <p className="step-desc">
              Cheer each other on, tag shared dreams with @, and gather every wish together on the deadline.
            </p>
          </div>
        </div>
      </section>

      <section aria-label="DK Board Example vision board" style={{ marginBottom: '2.5rem' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '0.7rem',
            flexWrap: 'wrap',
            gap: '0.6rem',
          }}
        >
          <div>
            <h2
              style={{
                margin: 0,
                fontFamily: 'var(--font-title)',
                fontSize: '1.65rem',
                color: 'var(--gold-bright)',
              }}
            >
              {currentExample.title}
            </h2>
            <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              {currentExample.subtitle} · Touch or hover any item to feel it swing gently
            </span>
          </div>

          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            {EXAMPLE_BOARDS.map((ex, i) => (
              <button
                key={ex.id}
                type="button"
                className={`mini-btn ${i === activeExampleIdx ? 'active-shape' : ''}`}
                style={
                  i === activeExampleIdx
                    ? {
                        borderColor: 'var(--gold)',
                        background: 'rgba(228,195,120,0.2)',
                        color: 'var(--gold-bright)',
                      }
                    : undefined
                }
                onClick={() => setActiveExampleIdx(i)}
              >
                Example {i + 1}
              </button>
            ))}
          </div>
        </div>

        <Pinboard
          key={currentExample.id}
          items={currentExample.items}
          editable={false}
          compact
          badgeText="Example"
        />

        <div className="example-scenes-strip" aria-label="Example scene illustrations">
          <span className="example-scenes-label">Example art scenes</span>
          {EXAMPLE_MINI_SCENES.map((sc) => (
            <div key={sc.id} className="example-scene-chip">
              <img src={sc.src} alt={`DK Board Example ${sc.label}`} />
              <span>{sc.label} (Example)</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
