import React, { useState } from 'react';
import './App.css';
import { Sidebar } from './components/Sidebar';
import { PromptComposer } from './components/PromptComposer';
import { OutputPanel } from './components/OutputPanel';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5180/api/LLM/generate';

function App() {
  const [prompt, setPrompt] = useState('');
  const [runs, setRuns] = useState([]);
  const [activeRunId, setActiveRunId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth > 768 : true
  );

  const activeRun = runs.find((run) => run.id === activeRunId) || null;

  const executePrompt = async (promptText) => {
    const trimmed = promptText.trim();
    if (!trimmed || isLoading) return;

    setIsLoading(true);
    const startedAt = Date.now();
    const runId = `${startedAt}-${Math.random().toString(36).slice(2, 7)}`;

    try {
      const responseData = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt: trimmed }),
      });

      if (!responseData.ok) {
        const errorData = await responseData.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to connect to LLM API.');
      }

      const data = await responseData.json();
      const durationMs = Math.max(1, Date.now() - startedAt);
      const newRun = {
        id: runId,
        prompt: trimmed,
        output: data.message || 'Received an empty response.',
        status: 'success',
        durationMs,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setRuns((prev) => [newRun, ...prev]);
      setActiveRunId(runId);
      setPrompt('');
    } catch (error) {
      console.error('API Call Error:', error);
      const failedRun = {
        id: runId,
        prompt: trimmed,
        output: `Error: ${error.message}. Ensure the Flask API is running and accessible at ${API_URL}.`,
        status: 'error',
        durationMs: Math.max(1, Date.now() - startedAt),
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setRuns((prev) => [failedRun, ...prev]);
      setActiveRunId(runId);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    executePrompt(prompt);
  };

  const handleNewPrompt = () => {
    setActiveRunId(null);
    setPrompt('');
  };

  const handleClearHistory = () => {
    setRuns([]);
    setActiveRunId(null);
  };

  const handleSidebarNavigate = () => {
    if (typeof window !== 'undefined' && window.innerWidth <= 768) {
      setSidebarOpen(false);
    }
  };

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <Sidebar
        runs={runs}
        activeRunId={activeRunId}
        onSelectRun={setActiveRunId}
        onNewPrompt={handleNewPrompt}
        onClearHistory={handleClearHistory}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNavigate={handleSidebarNavigate}
      />

      <div className="main-area">
        <header className="topbar">
          <div className="topbar__left">
            <button
              type="button"
              className="icon-btn topbar__menu-btn"
              onClick={() => setSidebarOpen((open) => !open)}
              aria-expanded={sidebarOpen}
              aria-controls="workspace-sidebar"
              aria-label={sidebarOpen ? 'Hide history sidebar' : 'Show history sidebar'}
              title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <rect x="2" y="2.5" width="12" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
                <path d="M6 2.5V13.5" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            </button>
            <div>
              <h1 className="topbar__title">AI Automation Demo</h1>
              <p className="topbar__subtitle">Prompt workbench powered by Flask &amp; NVIDIA NIM</p>
            </div>
          </div>

          <span className="topbar__badge">Nemotron Super 49B</span>
        </header>

        <main className="workspace-content">
          <PromptComposer
            prompt={prompt}
            onPromptChange={setPrompt}
            onSubmit={handleSubmit}
            isLoading={isLoading}
          />

          <OutputPanel
            activeRun={activeRun}
            isLoading={isLoading}
            onRetry={executePrompt}
          />
        </main>
      </div>
    </div>
  );
}

export default App;
