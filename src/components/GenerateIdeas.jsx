import React, { useState } from 'react';
import { Check, Copy, Lightbulb, RefreshCw, X } from 'lucide-react';
import { IDEA_QUESTIONS, IDEA_TABS, pickRandomIdeas } from '../data/ideaPrompts';

export function GenerateIdeasContent({ onClose }) {
  // activeTab: 'questions' | 'quotes' | 'inspiring' | 'dreams' | 'suggestions'
  const [activeTab, setActiveTab] = useState('questions');
  const [selectedQId, setSelectedQId] = useState(IDEA_QUESTIONS[0].id);
  const [shownIdeas, setShownIdeas] = useState(() =>
    pickRandomIdeas(IDEA_QUESTIONS[0].ideas, 15)
  );
  const [copiedIdx, setCopiedIdx] = useState(null);

  const activeQuestion =
    IDEA_QUESTIONS.find((q) => q.id === selectedQId) || IDEA_QUESTIONS[0];

  const activeCustomTab = IDEA_TABS.find((t) => t.id === activeTab) || null;

  const switchTab = (tabId) => {
    setActiveTab(tabId);
    setCopiedIdx(null);
    if (tabId === 'questions') {
      setShownIdeas(pickRandomIdeas(activeQuestion.ideas, 15));
    } else {
      const found = IDEA_TABS.find((t) => t.id === tabId);
      if (found) setShownIdeas(pickRandomIdeas(found.items, 15));
    }
  };

  const selectQuestion = (q) => {
    setSelectedQId(q.id);
    setShownIdeas(pickRandomIdeas(q.ideas, 15));
    setCopiedIdx(null);
  };

  const refreshIdeas = () => {
    const pool = activeTab === 'questions' ? activeQuestion.ideas : activeCustomTab?.items || [];
    setShownIdeas(pickRandomIdeas(pool, 15));
    setCopiedIdx(null);
  };

  const handleCopy = async (idea, idx) => {
    try {
      await navigator.clipboard.writeText(idea);
      setCopiedIdx(idx);
      window.setTimeout(() => {
        setCopiedIdx((cur) => (cur === idx ? null : cur));
      }, 1800);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = idea;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setCopiedIdx(idx);
        window.setTimeout(() => setCopiedIdx(null), 1800);
      } finally {
        document.body.removeChild(ta);
      }
    }
  };

  return (
    <div className="ideas-panel">
      <div className="ideas-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <Lightbulb size={16} color="#e4c378" />
          <h2 className="ideas-title">Generate Ideas</h2>
        </div>
        {onClose && (
          <button
            type="button"
            className="mini-btn"
            onClick={onClose}
            aria-label="Close Generate Ideas"
          >
            <X size={13} /> Close
          </button>
        )}
      </div>

      <p className="ideas-subtitle">
        Pick a tab or question and copy any line into a Message or Quote.
      </p>

      {/* New category tabs inside Generate Ideas */}
      <div className="ideas-tabs-row" role="tablist" aria-label="Idea collections">
        <button
          type="button"
          className={`ideas-tab-chip ${activeTab === 'questions' ? 'active' : ''}`}
          onClick={() => switchTab('questions')}
        >
          Questions
        </button>
        {IDEA_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`ideas-tab-chip ${activeTab === t.id ? 'active' : ''}`}
            onClick={() => switchTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'questions' && (
        <div className="ideas-questions">
          {IDEA_QUESTIONS.map((q) => (
            <button
              key={q.id}
              type="button"
              className={`ideas-q-btn ${selectedQId === q.id ? 'active' : ''}`}
              onClick={() => selectQuestion(q)}
            >
              {q.question}
            </button>
          ))}
        </div>
      )}

      <div className="ideas-list">
        {shownIdeas.map((idea, idx) => (
          <div key={`${activeTab}-${selectedQId}-${idx}`} className="idea-row">
            <span className="idea-text">{idea}</span>
            <button
              type="button"
              className="mini-btn idea-copy-btn"
              onClick={() => handleCopy(idea, idx)}
            >
              {copiedIdx === idx ? <Check size={12} /> : <Copy size={12} />}
              <span>{copiedIdx === idx ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        className="btn-silver"
        style={{ width: '100%', marginTop: '0.75rem', padding: '0.5rem 0.9rem', fontSize: '0.84rem' }}
        onClick={refreshIdeas}
      >
        <RefreshCw size={14} /> Show more ideas
      </button>
    </div>
  );
}
