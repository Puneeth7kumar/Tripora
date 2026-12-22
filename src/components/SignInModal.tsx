import { useEffect, useId, useState } from 'react';
import sanctuaryDuskImg from '../assets/images/cta_mountain_sanctuary_dusk_1797826622157.jpg';
import heroFjordImg from '../assets/images/hero_alpine_fjord_sunrise_1797826620598.jpg';
import { useTheme } from '../context/ThemeContext';
import { SafeImage } from './SafeImage';
import { Button, IconButton, SegmentedControl, TextInput } from './ui';

interface SignInModalProps {
  open: boolean;
  currentName: string | null;
  onClose: () => void;
  onSaveName: (name: string | null) => void;
}

const STORAGE_EMAIL_KEY = 'tripora_traveler_email_v1';
const STORAGE_HOME_CITY_KEY = 'tripora_traveler_home_city_v1';
const STORAGE_PREFS_KEY = 'tripora_traveler_prefs_v1';

interface TravelerPreferences {
  currency: 'INR' | 'USD';
  pace: 'Relaxed' | 'Balanced' | 'Detailed';
}

function readStoredString(key: string): string {
  try {
    return window.localStorage.getItem(key) || '';
  } catch {
    return '';
  }
}

function readStoredPrefs(): TravelerPreferences {
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TravelerPreferences>;
      return {
        currency: parsed.currency === 'USD' ? 'USD' : 'INR',
        pace:
          parsed.pace === 'Relaxed' || parsed.pace === 'Detailed' ? parsed.pace : 'Balanced',
      };
    }
  } catch {
    // Ignore storage parse errors
  }
  return { currency: 'INR', pace: 'Balanced' };
}

export function SignInModal({ open, currentName, onClose, onSaveName }: SignInModalProps) {
  const titleId = useId();
  const { resolvedTheme, themeMode, setThemeMode } = useTheme();

  const [activeTab, setActiveTab] = useState<'profile' | 'settings'>('profile');
  const [nameInput, setNameInput] = useState(currentName || '');
  const [emailInput, setEmailInput] = useState(() => readStoredString(STORAGE_EMAIL_KEY));
  const [homeCityInput, setHomeCityInput] = useState(() =>
    readStoredString(STORAGE_HOME_CITY_KEY)
  );
  const [prefs, setPrefs] = useState<TravelerPreferences>(() => readStoredPrefs());
  const [error, setError] = useState('');
  const [settingsSavedNotice, setSettingsSavedNotice] = useState(false);

  useEffect(() => {
    if (open) {
      setActiveTab('profile');
      setNameInput(currentName || '');
      setEmailInput(readStoredString(STORAGE_EMAIL_KEY));
      setHomeCityInput(readStoredString(STORAGE_HOME_CITY_KEY));
      setPrefs(readStoredPrefs());
      setError('');
      setSettingsSavedNotice(false);
    }
  }, [open, currentName]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const persistLocalDetails = (trimmedEmail: string, trimmedCity: string) => {
    try {
      if (trimmedEmail) {
        window.localStorage.setItem(STORAGE_EMAIL_KEY, trimmedEmail);
      } else {
        window.localStorage.removeItem(STORAGE_EMAIL_KEY);
      }
      if (trimmedCity) {
        window.localStorage.setItem(STORAGE_HOME_CITY_KEY, trimmedCity);
      } else {
        window.localStorage.removeItem(STORAGE_HOME_CITY_KEY);
      }
    } catch {
      // Ignore storage access errors
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setError('Please enter your name to personalize your saved journeys.');
      return;
    }
    setError('');
    persistLocalDetails(emailInput.trim(), homeCityInput.trim());
    onSaveName(trimmed);
    onClose();
  };

  const handleSignOut = () => {
    onSaveName(null);
    setNameInput('');
    setEmailInput('');
    setHomeCityInput('');
    persistLocalDetails('', '');
    onClose();
  };

  const updatePrefs = (next: TravelerPreferences) => {
    setPrefs(next);
    try {
      window.localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(next));
      setSettingsSavedNotice(true);
    } catch {
      // Ignore storage access errors
    }
  };

  const displayPreviewName = nameInput.trim() || currentName || 'Guest Traveler';
  const avatarInitial = displayPreviewName.charAt(0).toUpperCase();

  return (
    <div
      className="animate-tripora-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#080D0B]/65 backdrop-blur-md p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="animate-tripora-modal-in w-full max-w-3xl bg-surface border border-hairline rounded-2xl shadow-lg overflow-hidden grid grid-cols-1 md:grid-cols-12 my-auto">
        {/* Left 5 Columns: Editorial Traveler Passport Panel */}
        <aside className="relative md:col-span-5 min-h-[180px] md:min-h-[480px] bg-[#0B1210] p-6 sm:p-7 flex flex-col justify-between overflow-hidden">
          <SafeImage
            src={sanctuaryDuskImg}
            alt="Mountain sanctuary at dusk"
            fallbackLabel="Tripora Traveler Passport"
            fallbackSrc={heroFjordImg}
            loading="eager"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#080D0B]/95 via-[#080D0B]/70 to-[#080D0B]/45"
          />

          {/* Top Compass Emblem */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 text-pure-white">
              <svg
                width="22"
                height="22"
                viewBox="0 0 28 28"
                fill="none"
                aria-hidden="true"
                className="text-[#A8DFC6]"
              >
                <circle cx="14" cy="14" r="11.5" stroke="currentColor" strokeWidth="1.4" />
                <path
                  d="M6.2 16.5C10 12.6 18 12.6 21.8 16.5"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
                <path
                  d="M14 4.8V11.2"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
                <circle cx="14" cy="14" r="2.1" fill="currentColor" />
              </svg>
              <span className="font-display text-[19px] tracking-[-0.02em]">Tripora</span>
            </div>

            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#A8DFC6]">
              {currentName ? 'Signed in' : 'Local pass'}
            </span>
          </div>

          {/* Bottom Traveler Identity Preview */}
          <div className="relative z-10 flex flex-col gap-4 pt-8">
            <div className="flex items-center gap-3.5">
              <div
                aria-hidden="true"
                className="w-12 h-12 rounded-full bg-pure-white/15 backdrop-blur-md border border-pure-white/25 text-pure-white font-display text-[22px] flex items-center justify-center shrink-0"
              >
                {avatarInitial}
              </div>
              <div className="min-w-0">
                <span className="font-label text-[11px] uppercase tracking-[0.12em] text-[#A8DFC6] block">
                  Traveler Passport
                </span>
                <p className="font-display text-[22px] leading-[28px] text-pure-white truncate">
                  {displayPreviewName}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-pure-white/20 flex flex-col gap-1.5 text-pure-white/85 font-body text-body-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-pure-white/70">Session storage</span>
                <span className="font-mono text-[12px] text-pure-white">Browser local</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-pure-white/70">Theme mode</span>
                <span className="font-mono text-[12px] text-pure-white capitalize">
                  {themeMode} ({resolvedTheme})
                </span>
              </div>
              {homeCityInput.trim() && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-pure-white/70">Home base</span>
                  <span className="font-mono text-[12px] text-pure-white truncate max-w-[140px]">
                    {homeCityInput.trim()}
                  </span>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Right 7 Columns: Profile, Auth & Settings Workspace */}
        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-5">
            {/* Dialog Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-sm uppercase tracking-[0.14em] text-accent">
                  Traveler Profile
                </span>
                <h2
                  id={titleId}
                  className="font-display text-display-md-mobile md:text-[28px] md:leading-[34px] text-ink"
                >
                  {currentName ? 'Your Tripora profile' : 'Sign in to Tripora'}
                </h2>
              </div>

              <IconButton
                variant="outline"
                size="sm"
                label="Close dialog"
                onClick={onClose}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </IconButton>
            </div>

            {/* Section Switcher */}
            <SegmentedControl
              value={activeTab}
              onChange={(val) => {
                setActiveTab(val);
                setSettingsSavedNotice(false);
              }}
              ariaLabel="Profile and settings sections"
              fullWidth
              size="sm"
              options={[
                {
                  value: 'profile',
                  label: 'Profile & Auth',
                  icon: (
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      person
                    </span>
                  ),
                },
                {
                  value: 'settings',
                  label: 'Settings & Theme',
                  icon: (
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      tune
                    </span>
                  ),
                },
              ]}
            />

            {activeTab === 'profile' ? (
              <div className="animate-tripora-fade-up flex flex-col gap-4">
                <p className="font-body text-body-sm text-ink-secondary text-pretty">
                  Your saved destinations and generated itineraries are stored locally in this browser so you can revisit them anytime.
                </p>

                <form id="tripora-profile-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
                  <TextInput
                    id="traveler-name-input"
                    label="Display name"
                    type="text"
                    value={nameInput}
                    onChange={(e) => {
                      setNameInput(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="e.g. Ananya Rao"
                    error={error}
                    autoFocus
                  />

                  <TextInput
                    id="traveler-email-input"
                    label="Email (optional)"
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="ananya@example.com"
                  />

                  <TextInput
                    id="traveler-home-city-input"
                    label="Home departure city (optional)"
                    type="text"
                    value={homeCityInput}
                    onChange={(e) => setHomeCityInput(e.target.value)}
                    placeholder="e.g. Bengaluru, India"
                  />
                </form>
              </div>
            ) : (
              <div className="animate-tripora-fade-up flex flex-col gap-5">
                {/* Appearance Mode Control */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-ink">Appearance</span>
                    <span className="font-mono text-label-sm text-ink-muted capitalize">
                      {resolvedTheme} active
                    </span>
                  </div>
                  <SegmentedControl
                    ariaLabel="Appearance theme"
                    value={themeMode}
                    onChange={setThemeMode}
                    fullWidth
                    size="sm"
                    options={[
                      {
                        value: 'light',
                        label: 'Light',
                        icon: (
                          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                            light_mode
                          </span>
                        ),
                      },
                      {
                        value: 'dark',
                        label: 'Dark',
                        icon: (
                          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                            dark_mode
                          </span>
                        ),
                      },
                      {
                        value: 'system',
                        label: 'System',
                        icon: (
                          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                            desktop_windows
                          </span>
                        ),
                      },
                    ]}
                  />
                </div>

                {/* Default Travel Pace */}
                <div className="flex flex-col gap-2 pt-4 border-t border-hairline">
                  <span className="font-label text-label-md text-ink">Preferred itinerary pace</span>
                  <SegmentedControl
                    ariaLabel="Preferred itinerary pace"
                    value={prefs.pace}
                    onChange={(pace) => updatePrefs({ ...prefs, pace })}
                    fullWidth
                    size="sm"
                    options={[
                      { value: 'Relaxed', label: 'Relaxed' },
                      { value: 'Balanced', label: 'Balanced' },
                      { value: 'Detailed', label: 'Detailed' },
                    ]}
                  />
                </div>

                {/* Preferred Display Currency */}
                <div className="flex flex-col gap-2 pt-4 border-t border-hairline">
                  <span className="font-label text-label-md text-ink">Default reference currency</span>
                  <SegmentedControl
                    ariaLabel="Default reference currency"
                    value={prefs.currency}
                    onChange={(currency) => updatePrefs({ ...prefs, currency })}
                    fullWidth
                    size="sm"
                    options={[
                      { value: 'INR', label: 'INR (₹)' },
                      { value: 'USD', label: 'USD ($)' },
                    ]}
                  />
                </div>

                {settingsSavedNotice && (
                  <p className="font-label text-label-sm text-status-success flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      check_circle
                    </span>
                    <span>Preferences updated locally.</span>
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Dialog Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-hairline">
            {currentName ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 font-label text-label-md text-status-danger hover:underline cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  logout
                </span>
                <span>Sign out</span>
              </button>
            ) : (
              <span className="font-body text-body-sm text-ink-muted">
                No password required
              </span>
            )}

            <div className="flex items-center gap-2.5 ml-auto">
              <Button variant="outline" size="sm" onClick={onClose}>
                {activeTab === 'settings' ? 'Done' : 'Cancel'}
              </Button>
              {activeTab === 'profile' && (
                <Button type="submit" form="tripora-profile-form" variant="primary" size="sm">
                  Continue
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
