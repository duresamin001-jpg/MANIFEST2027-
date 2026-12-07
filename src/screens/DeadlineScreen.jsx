import React, { useEffect, useState } from 'react';
import { Download, Eye, Lock, Sparkles, Users } from 'lucide-react';
import { api } from '../lib/api';
import { exportDeadlineSummaryAsPng } from '../lib/exportImage';
import { getAdaptiveTextMetrics, getShapeLabel } from '../data/noteShapes';
import { NoteShapeSvg } from '../components/NoteShapeSvg';

export function DeadlineScreen() {
  const [data, setData] = useState(null);
  const [preview, setPreview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getDeadline(preview)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load deadline summary.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [preview]);

  const handleSaveImage = async () => {
    if (!data || data.locked) return;
    setDownloading(true);
    try {
      const blob = await exportDeadlineSummaryAsPng({
        stats: data.stats,
        sharedDreams: data.sharedDreams,
        groups: data.groups,
      });
      if (!blob) throw new Error('Could not create image.');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'our-2027-dreams.png';
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (err) {
      setError(err.message || 'Could not save image.');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return <div className="status-banner">Gathering 2027 dreams...</div>;
  }

  if (error) {
    return <div className="status-banner error">{error}</div>;
  }

  if (!data) return null;

  if (data.locked) {
    return (
      <div className="name-card" style={{ maxWidth: 560 }}>
        <div style={{ display: 'inline-flex', padding: 14, borderRadius: '50%', background: 'rgba(228,195,120,0.12)', marginBottom: '0.8rem' }}>
          <Lock size={26} color="#e4c378" />
        </div>
        <h1
          style={{
            margin: '0 0 0.5rem',
            fontFamily: 'var(--font-title)',
            fontSize: '2.4rem',
            color: 'var(--gold-bright)',
          }}
        >
          Our 2027 Dreams
        </h1>
        <p style={{ color: 'var(--silver)', lineHeight: 1.6, margin: '0 0 1.1rem' }}>
          This combined keepsake page opens on <strong>{data.stats.deadlineDate}</strong>.
          So far: {data.stats.friendsCount} friends, {data.stats.dreamsCount} dreams,{' '}
          {data.stats.sharedDreamsCount} shared dreams.
        </p>
        <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
          Hidden items are always kept private and never appear here.
        </p>
        <button type="button" className="btn-silver" onClick={() => setPreview(true)}>
          <Eye size={15} /> Preview how the combined page looks
        </button>
      </div>
    );
  }

  const { stats, sharedDreams = [], groups = [] } = data;

  return (
    <div>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.8rem',
          marginBottom: '1.4rem',
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              fontFamily: 'var(--font-title)',
              fontSize: 'clamp(2.2rem, 5vw, 3.2rem)',
              color: 'var(--gold-bright)',
            }}
          >
            Our 2027 Dreams
          </h1>
          <p style={{ margin: '0.3rem 0 0', fontSize: '1.02rem', color: 'var(--silver)' }}>
            {stats.friendsCount} friends, {stats.dreamsCount} dreams, {stats.sharedDreamsCount} shared dreams
          </p>
          {stats.isPreview && (
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: 'var(--gold)' }}>
              Preview mode (official opening: {stats.deadlineDate})
            </p>
          )}
        </div>

        <button
          type="button"
          className="btn-gold"
          disabled={downloading}
          onClick={handleSaveImage}
        >
          <Download size={16} />
          <span>{downloading ? 'Saving...' : 'Save as one image'}</span>
        </button>
      </div>

      {sharedDreams.length > 0 && (
        <section style={{ marginBottom: '2rem' }}>
          <h2
            style={{
              fontFamily: 'var(--font-title)',
              fontSize: '1.65rem',
              color: 'var(--gold-bright)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              marginBottom: '0.75rem',
            }}
          >
            <Users size={18} /> Shared Dreams Together
          </h2>
          <div className="wall-grid" style={{ marginTop: 0 }}>
            {sharedDreams.map((sd) => (
              <div key={sd.id} className="step-card" style={{ borderColor: 'rgba(228,195,120,0.36)' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--gold)', marginBottom: '0.35rem', fontWeight: 600 }}>
                  {sd.participants.join(' & ')}
                </div>
                {sd.imageUrl && (
                  <img
                    src={sd.imageUrl}
                    alt={sd.caption || 'Shared dream'}
                    style={{ width: '100%', height: 140, objectFit: 'cover', borderRadius: 10, marginBottom: '0.5rem' }}
                  />
                )}
                <p style={{ margin: 0, color: 'var(--text-main)', fontSize: '0.94rem', lineHeight: 1.45 }}>
                  {sd.text || sd.caption}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {groups.length === 0 ? (
        <div className="step-card" style={{ textAlign: 'center', padding: '2rem' }}>
          No public dreams have been pinned yet.
        </div>
      ) : (
        <section style={{ display: 'grid', gap: '1.1rem' }}>
          {groups.map((g, idx) => (
            <div key={idx} className="step-card" style={{ padding: '1.35rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.35rem' }}>
                <Sparkles size={16} color="#e4c378" />
                <h2 style={{ margin: 0, fontFamily: 'var(--font-title)', fontSize: '1.6rem', color: 'var(--gold-bright)' }}>
                  {g.theme}
                </h2>
              </div>
              <p style={{ margin: '0 0 0.85rem', color: 'var(--silver)', fontSize: '0.95rem', lineHeight: 1.5 }}>
                {g.summary}
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                {g.items.map((item) => {
                  const shape = item.kind === 'message' ? item.noteShape || 'classic' : 'classic';
                  const bodyText = item.text || item.caption || 'Visual dream';
                  const textStyle = getAdaptiveTextMetrics(bodyText, shape);
                  return (
                    <div
                      key={item.id}
                      className={`deadline-dream-slip ${shape !== 'classic' ? `deadline-shape--${shape}` : ''}`}
                    >
                      {shape !== 'classic' && <NoteShapeSvg shape={shape} />}
                      <div className="deadline-dream-inner">
                        <div style={{ fontSize: '0.72rem', color: '#7c5617', fontWeight: 700, marginBottom: '0.2rem' }}>
                          {item.ownerName}
                          {shape !== 'classic' ? ` · ${getShapeLabel(shape)}` : ''}
                        </div>
                        <div
                          style={{
                            color: '#241b2e',
                            overflowWrap: 'anywhere',
                            wordBreak: 'break-word',
                            ...textStyle,
                          }}
                          dir="auto"
                        >
                          {bodyText}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
