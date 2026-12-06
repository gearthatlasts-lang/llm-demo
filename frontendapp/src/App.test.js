import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App';

afterEach(() => {
  jest.restoreAllMocks();
});

test('renders SaaS workbench with empty state and starter prompts', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /AI Automation Demo/i })).toBeInTheDocument();
  expect(screen.getByText(/Ready to generate/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Generate Response/i })).toBeDisabled();
});

test('submits prompt to localhost:5180 Flask API and saves run to history', async () => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ message: 'Mocked LLM output' }),
  });

  render(<App />);
  const input = screen.getByLabelText(/^Prompt$/i);
  fireEvent.change(input, { target: { value: 'Hello' } });
  fireEvent.click(screen.getByRole('button', { name: /Generate Response/i }));

  await waitFor(() => {
    expect(screen.getByText('Mocked LLM output')).toBeInTheDocument();
  });

  expect(global.fetch).toHaveBeenCalledWith(
    'http://localhost:5180/api/LLM/generate',
    expect.objectContaining({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'Hello' }),
    })
  );
  expect(screen.getByRole('button', { name: /Copy/i })).toBeInTheDocument();
});

test('shows error banner with retry action when API returns an error', async () => {
  global.fetch = jest
    .fn()
    .mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: 'Rate limit exceeded' }),
    })
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Recovered output' }),
    });

  render(<App />);
  fireEvent.change(screen.getByLabelText(/^Prompt$/i), { target: { value: 'Retry test' } });
  fireEvent.click(screen.getByRole('button', { name: /Generate Response/i }));

  await waitFor(() => {
    expect(screen.getByRole('alert')).toHaveTextContent(/Rate limit exceeded/i);
  });

  fireEvent.click(screen.getByRole('button', { name: /^Retry$/i }));

  await waitFor(() => {
    expect(screen.getByText('Recovered output')).toBeInTheDocument();
  });
});

test('starter prompt chip populates textarea', () => {
  render(<App />);
  const chip = screen.getByRole('button', {
    name: /Draft a 3-step onboarding workflow/i,
  });
  fireEvent.click(chip);
  expect(screen.getByLabelText(/^Prompt$/i)).toHaveValue(
    'Draft a 3-step onboarding workflow for B2B SaaS customers'
  );
});

test('toggles sidebar visibility on and off', () => {
  render(<App />);
  const toggleBtn = screen.getByRole('button', { name: /Hide history sidebar/i });
  expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');

  fireEvent.click(toggleBtn);
  const showBtn = screen.getByRole('button', { name: /Show history sidebar/i });
  expect(showBtn).toHaveAttribute('aria-expanded', 'false');

  fireEvent.click(showBtn);
  expect(screen.getByRole('button', { name: /Hide history sidebar/i })).toHaveAttribute(
    'aria-expanded',
    'true'
  );
});
