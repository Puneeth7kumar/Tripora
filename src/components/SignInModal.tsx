import { useState } from 'react';

interface SignInModalProps {
  open: boolean;
  currentName: string | null;
  onClose: () => void;
  onSaveName: (name: string | null) => void;
}

export function SignInModal({ open, currentName, onClose, onSaveName }: SignInModalProps) {
  const [nameInput, setNameInput] = useState(currentName || '');
  const [emailInput, setEmailInput] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setError('Please enter your name to personalize your saved journeys.');
      return;
    }
    setError('');
    onSaveName(trimmed);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-deep-charcoal/50 backdrop-blur-xs p-gutter-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signin-modal-title"
    >
      <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-xl shadow-lg flex flex-col gap-gutter-lg">
        <div className="flex items-start justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md uppercase tracking-widest text-light-primary">
              Traveler Profile
            </span>
            <h2 id="signin-modal-title" className="font-display text-display-md-mobile text-light-on-surface">
              {currentName ? 'Your Tripora profile' : 'Sign in to Tripora'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="w-9 h-9 rounded-full border border-light-outline-variant flex items-center justify-center text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <p className="font-body text-body-sm text-light-on-surface-variant">
          Your saved destinations and generated itineraries are stored locally in this browser so you can revisit them anytime.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="traveler-name-input" className="font-label text-label-md text-light-on-surface">
              Display name
            </label>
            <input
              id="traveler-name-input"
              type="text"
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. Ananya Rao"
              className="w-full rounded-DEFAULT border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
            />
            {error && <p className="font-body text-body-sm text-light-error">{error}</p>}
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="traveler-email-input" className="font-label text-label-md text-light-on-surface">
              Email (optional)
            </label>
            <input
              id="traveler-email-input"
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="ananya@example.com"
              className="w-full rounded-DEFAULT border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
            {currentName ? (
              <button
                type="button"
                onClick={() => {
                  onSaveName(null);
                  setNameInput('');
                  onClose();
                }}
                className="font-label text-label-md text-light-error hover:underline cursor-pointer"
              >
                Sign out
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface px-gutter-md py-2 font-label text-label-md hover:bg-light-surface-container-low cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-2 font-label text-label-md hover:bg-light-on-primary-container cursor-pointer"
              >
                Continue
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
