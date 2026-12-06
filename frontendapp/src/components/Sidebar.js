import React from 'react';

export function Sidebar({
  runs,
  activeRunId,
  onSelectRun,
  onNewPrompt,
  onClearHistory,
  isOpen,
  onClose,
  onNavigate,
}) {
  return (
    <aside
      id="workspace-sidebar"
      className={`sidebar ${isOpen ? 'sidebar--open' : ''}`}
      aria-label="Prompt history and workspace navigation"
      aria-hidden={!isOpen}
    >
      <div className="sidebar__header">
        <div className="brand">
          <span className="brand__mark" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1.25" fill="currentColor" />
              <rect x="9" y="1.5" width="5.5" height="5.5" rx="1.25" stroke="currentColor" strokeWidth="1.5" />
              <rect x="1.5" y="9" width="5.5" height="5.5" rx="1.25" stroke="currentColor" strokeWidth="1.5" />
              <rect x="9" y="9" width="5.5" height="5.5" rx="1.25" fill="currentColor" />
            </svg>
          </span>
          <span className="brand__name">Automation Studio</span>
        </div>

        <button
          type="button"
          className="icon-btn sidebar__close"
          onClick={onClose}
          aria-label="Close history sidebar"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M4 4L12 12M12 4L4 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div className="sidebar__actions">
        <button
          type="button"
          className="btn btn--secondary btn--full"
          onClick={() => {
            onNewPrompt();
            onNavigate();
          }}
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M8 3V13M3 8H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          New prompt
        </button>
      </div>

      <div className="sidebar__section-header">
        <h2 className="sidebar__heading">Recent runs</h2>
        {runs.length > 0 && (
          <button
            type="button"
            className="text-btn"
            onClick={onClearHistory}
          >
            Clear
          </button>
        )}
      </div>

      <div className="sidebar__list-wrap">
        {runs.length === 0 ? (
          <p className="sidebar__empty">
            Your prompt runs for this session will appear here.
          </p>
        ) : (
          <ul className="history-list">
            {runs.map((run) => {
              const isActive = run.id === activeRunId;
              return (
                <li key={run.id}>
                  <button
                    type="button"
                    className={`history-item ${isActive ? 'history-item--active' : ''}`}
                    onClick={() => {
                      onSelectRun(run.id);
                      onNavigate();
                    }}
                    aria-current={isActive ? 'true' : undefined}
                  >
                    <span className="history-item__prompt">{run.prompt}</span>
                    <span className="history-item__meta">
                      {run.status === 'error' ? 'Failed' : `${run.durationMs} ms`} · {run.createdAt}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="sidebar__footer">
        <div className="status-pill">
          <span className="status-pill__dot" aria-hidden="true" />
          <span>NVIDIA NIM · :5180</span>
        </div>
      </div>
    </aside>
  );
}
