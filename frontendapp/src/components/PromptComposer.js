import React from 'react';

const STARTER_PROMPTS = [
  'Write a short pitch for a US client about AI automation',
  'Draft a 3-step onboarding workflow for B2B SaaS customers',
  'Summarize the ROI of automating invoice reconciliation',
];

export function PromptComposer({
  prompt,
  onPromptChange,
  onSubmit,
  isLoading,
}) {
  const handleKeyDown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      if (!isLoading && prompt.trim()) {
        onSubmit(e);
      }
    }
  };

  return (
    <section className="card composer-card" aria-label="Prompt composer">
      <form onSubmit={onSubmit} className="composer-form">
        <div className="composer-form__top">
          <label htmlFor="prompt-input" className="composer-form__label">
            Prompt
          </label>
          <span className="composer-form__hint">
            Press <kbd>⌘</kbd> + <kbd>Enter</kbd> to run
          </span>
        </div>

        <textarea
          id="prompt-input"
          className="composer-textarea"
          rows={3}
          value={prompt}
          onChange={(e) => onPromptChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="e.g., Write a short pitch for a US client about AI automation"
          disabled={isLoading}
        />

        <div className="composer-form__footer">
          <div className="starter-chips" aria-label="Example prompts">
            {STARTER_PROMPTS.map((example) => (
              <button
                key={example}
                type="button"
                className="chip-btn"
                disabled={isLoading}
                onClick={() => onPromptChange(example)}
              >
                {example}
              </button>
            ))}
          </div>

          <button
            type="submit"
            className="btn btn--primary"
            disabled={isLoading || !prompt.trim()}
          >
            {isLoading ? 'Generating...' : 'Generate Response'}
          </button>
        </div>
      </form>
    </section>
  );
}
