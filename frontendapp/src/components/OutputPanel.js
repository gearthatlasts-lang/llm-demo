import React, { useState } from 'react';

export function OutputPanel({
  activeRun,
  isLoading,
  onRetry,
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!activeRun?.output) return;
    try {
      await navigator.clipboard.writeText(activeRun.output);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="card output-card" aria-labelledby="output-heading">
      <div className="output-card__header">
        <div className="output-card__title-group">
          <h2 id="output-heading" className="output-card__title">
            LLM Output
          </h2>
          {!isLoading && activeRun && activeRun.status === 'success' && (
            <span className="meta-badge">{activeRun.durationMs} ms</span>
          )}
        </div>

        {!isLoading && activeRun?.output && activeRun.status === 'success' && (
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={handleCopy}
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
        )}
      </div>

      <div className="output-card__body">
        {isLoading ? (
          <div
            className="skeleton-stack"
            role="status"
            aria-busy="true"
            aria-label="Generating response"
          >
            <p className="loading-caption">Generating response with NVIDIA NIM...</p>
            <div className="skeleton-line skeleton-line--lg" />
            <div className="skeleton-line skeleton-line--md" />
            <div className="skeleton-line skeleton-line--sm" />
          </div>
        ) : !activeRun ? (
          <div className="empty-state" role="status">
            <div className="empty-state__icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path
                  d="M4 5.5C4 4.67157 4.67157 4 5.5 4H14.5C15.3284 4 16 4.67157 16 5.5V12.5C16 13.3284 15.3284 14 14.5 14H8L4 17V5.5Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <h3 className="empty-state__title">Ready to generate</h3>
            <p className="empty-state__desc">
              Enter a prompt above or pick a template chip to run an inference request against your local Flask + NVIDIA NIM backend.
            </p>
          </div>
        ) : activeRun.status === 'error' ? (
          <div className="error-banner" role="alert">
            <div className="error-banner__content">
              <strong className="error-banner__title">Request failed</strong>
              <p className="error-banner__message">{activeRun.output}</p>
            </div>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => onRetry(activeRun.prompt)}
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="output-result">
            <div className="output-result__prompt">
              <span className="output-result__label">Prompt</span>
              <p>{activeRun.prompt}</p>
            </div>
            <div className="output-result__content">
              {activeRun.output}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
