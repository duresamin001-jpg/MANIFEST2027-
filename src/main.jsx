import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/fonts.css';
import './styles/theme.css';
import App from './App';

class SafeErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'grid',
            placeItems: 'center',
            padding: '2rem',
            background: '#0e071a',
            color: '#f5f1fa',
            fontFamily: "system-ui, -apple-system, sans-serif",
            textAlign: 'center',
          }}
        >
          <div style={{ maxWidth: 420 }}>
            <h1 style={{ color: '#f6e4b4', marginTop: 0 }}>Manifest 2027</h1>
            <p style={{ color: '#c2b8d6', lineHeight: 1.5 }}>
              Something slipped on this screen. Reloading keeps your saved boards safe.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                padding: '0.65rem 1.3rem',
                borderRadius: 999,
                border: '1px solid #e4c378',
                background: 'linear-gradient(135deg, #f6e4b4, #c99d45)',
                color: '#1b0f2e',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <SafeErrorBoundary>
      <App />
    </SafeErrorBoundary>
  </React.StrictMode>
);
