import React, { useState } from 'react';
import './App.css';

function App() {
  const [prompt, setPrompt] = useState('');
  const [response, setResponse] = useState('Enter a prompt to generate an LLM response.');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setIsLoading(true);
    setResponse('Generating response...');

    // NOTE: Replace with the actual local URL of the .Net Core API
    const apiUrl = 'http://localhost:5000/api/LLM/generate';

    try {
      const responseData = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt: prompt }),
      });

      if (!responseData.ok) {
        const errorData = await responseData.json();
        throw new Error(errorData.error || 'Failed to connect to LLM API.');
      }

      const data = await responseData.json();
      setResponse(data.message || 'Received an empty response.');

    } catch (error) {
      console.error("API Call Error:", error);
      setResponse(`Error: ${error.message}. Ensure the .Net Core API is running and accessible at ${apiUrl}.`);
    } finally {
      setIsLoading(false);
      setPrompt('');
    }
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>AI Automation Demo</h1>
        <form onSubmit={handleSubmit} style={{ marginBottom: '20px' }}>
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g., Write a short pitch for a US client about AI automation"
            disabled={isLoading}
          />
          <button type="submit" disabled={isLoading}>
            {isLoading ? 'Generating...' : 'Generate Response'}
          </button>
        </form>

        <div style={{ border: '1px solid #ccc', padding: '15px', minHeight: '100px', whiteSpace: 'pre-wrap' }}>
          <strong>LLM Output:</strong><br/>
          {response}
        </div>
      </header>
    </div>
  );
}

export default App;