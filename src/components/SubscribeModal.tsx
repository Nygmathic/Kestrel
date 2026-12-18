import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  X,
} from 'lucide-react';
import {
  LAST_SUBSCRIBED_STORAGE_KEY,
  loadSavedWebhookUrl,
  saveMemberSession,
  submitToSheetsWebhook,
  validateRealEmailInput,
} from '../utils/sheetsWebhook';

interface SubscribeModalProps {
  isOpen: boolean;
  onClose: () => void;
  sourceRouteLabel: string;
  initialEmail?: string;
}

const DESK_OPTIONS = [
  'All Desks',
  'AI Systems',
  'Engineering',
  'Linux',
  'Silicon',
  'Security',
  'Workflows',
];

function focusNoScroll(el: HTMLElement | null) {
  if (!el) return;
  const sx = window.scrollX;
  const sy = window.scrollY;
  try {
    el.focus({ preventScroll: true });
  } catch {
    el.focus();
  }
  if (Math.abs(window.scrollY - sy) > 1 || Math.abs(window.scrollX - sx) > 1) {
    window.scrollTo({ left: sx, top: sy, behavior: 'instant' as ScrollBehavior });
  }
}

export function SubscribeModal({
  isOpen,
  onClose,
  sourceRouteLabel,
  initialEmail = '',
}: SubscribeModalProps) {
  const [email, setEmail] = useState(initialEmail);
  const [name, setName] = useState('');
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [desk, setDesk] = useState('All Desks');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [generatedToken, setGeneratedToken] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState(false);
  const emailInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setGeneratedToken(null);
    setCopiedToken(false);
    if (initialEmail) {
      setEmail(initialEmail);
    }
    const timer = window.setTimeout(() => {
      focusNoScroll(emailInputRef.current);
    }, 20);
    return () => window.clearTimeout(timer);
  }, [isOpen, initialEmail]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setGeneratedToken(null);
    setCopiedToken(false);

    const normalizedEmail = email.trim().toLowerCase();
    const emailErr = validateRealEmailInput(normalizedEmail);
    if (emailErr) {
      setErrorMsg(emailErr);
      focusNoScroll(emailInputRef.current);
      return;
    }

    const cleanPass = passcode.trim();
    if (cleanPass && cleanPass.length < 4) {
      setErrorMsg('Passcode / token must be at least 4 characters (or leave blank to generate one).');
      return;
    }

    const webhookUrl = loadSavedWebhookUrl();
    if (!webhookUrl) {
      setErrorMsg(
        'Newsletter webhook is not configured yet. Site owners can configure Google Sheets in Author Mode.'
      );
      return;
    }

    const cleanName = name.trim();
    const payload = {
      email: normalizedEmail,
      name: cleanName,
      desk,
      subscribedAt: new Date().toISOString(),
      source: sourceRouteLabel,
      passcode: cleanPass || undefined,
    };

    setIsSubmitting(true);
    try {
      const res = await submitToSheetsWebhook(webhookUrl, payload);
      const resolvedName = res.name || cleanName;
      try {
        sessionStorage.setItem(
          LAST_SUBSCRIBED_STORAGE_KEY,
          JSON.stringify({ email: normalizedEmail, name: resolvedName })
        );
        if (res.token) {
          saveMemberSession({
            token: res.token,
            name: resolvedName,
            emailHint: res.emailHint || normalizedEmail,
            expiresAt: res.expiresAt,
          });
        }
        window.dispatchEvent(
          new CustomEvent('tj:subscribed', {
            detail: {
              email: normalizedEmail,
              name: resolvedName,
              token: res.token || '',
              generatedToken: res.generatedToken || '',
              emailHint: res.emailHint || normalizedEmail,
              expiresAt: res.expiresAt || '',
            },
          })
        );
      } catch {
        // Ignore storage/event errors
      }
      setEmail('');
      setName('');
      setPasscode('');
      if (res.generatedToken) {
        setGeneratedToken(res.generatedToken);
      }
      setSuccessMsg(
        res.message ||
          `Subscribed ${normalizedEmail}! Your subscriber comment token is now active.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not submit subscription right now.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyToken = async () => {
    if (!generatedToken) return;
    try {
      await navigator.clipboard.writeText(generatedToken);
      setCopiedToken(true);
      window.setTimeout(() => setCopiedToken(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="subscribe-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030914]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-[#0052FF]/35 dark:border-[#3B82F6]/40 border-t-[3px] border-t-[#0052FF] dark:border-t-[#3B82F6] bg-[#EEF3FF] dark:bg-[#0D1B33] shadow-[0_24px_70px_rgba(3,9,20,0.45)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 py-4 border-b border-black/[0.10] dark:border-white/[0.12] bg-white/80 dark:bg-[#071122]/85">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#0052FF] dark:text-[#60A5FA]">
              <span
                aria-hidden="true"
                className="inline-block w-2 h-2 rounded-full bg-[#047857] dark:bg-[#10B981]"
              />
              <Mail className="w-3.5 h-3.5" />
              <span>Field Dispatch Newsletter</span>
            </div>
            <h2
              id="subscribe-modal-title"
              className="font-display text-lg sm:text-xl font-extrabold tracking-[-0.025em] text-[#0A0A0C] dark:text-[#F7F7F9]"
            >
              Subscribe &amp; unlock comment token
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close subscribe dialog"
            className="p-2 rounded-xl text-[#5C5E66] dark:text-[#8E9099] hover:text-[#0A0A0C] hover:bg-black/[0.06] dark:hover:text-[#F5F5F7] dark:hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3" noValidate>
            <p className="text-xs leading-relaxed text-[#4B4D56] dark:text-[#989AA4]">
              Comments are public to read. Subscribing saves your email and immediately unlocks your 30-day subscriber comment token.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="modal-newsletter-email"
                  className="block text-[11px] font-mono font-semibold uppercase tracking-[0.08em] text-[#4B4D56] dark:text-[#989AA4] mb-1.5"
                >
                  Email Address *
                </label>
                <input
                  ref={emailInputRef}
                  id="modal-newsletter-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  autoComplete="email"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#0A0A0C]/22 dark:border-white/[0.20] bg-white dark:bg-[#071122] text-[#0A0A0C] dark:text-[#F7F7F9] placeholder:text-[#8E9099] focus:outline-none focus:ring-2 focus:ring-[#047857] dark:focus:ring-[#10B981]"
                />
              </div>

              <div>
                <label
                  htmlFor="modal-newsletter-name"
                  className="block text-[11px] font-mono font-semibold uppercase tracking-[0.08em] text-[#4B4D56] dark:text-[#989AA4] mb-1.5"
                >
                  Name (Optional)
                </label>
                <input
                  id="modal-newsletter-name"
                  type="text"
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Chen"
                  autoComplete="name"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#0A0A0C]/22 dark:border-white/[0.20] bg-white dark:bg-[#071122] text-[#0A0A0C] dark:text-[#F7F7F9] placeholder:text-[#8E9099] focus:outline-none focus:ring-2 focus:ring-[#047857] dark:focus:ring-[#10B981]"
                />
              </div>

              <div>
                <label
                  htmlFor="modal-newsletter-passcode"
                  className="block text-[11px] font-mono font-semibold uppercase tracking-[0.08em] text-[#4B4D56] dark:text-[#989AA4] mb-1.5"
                >
                  Passcode / Token (Optional)
                </label>
                <div className="relative">
                  <input
                    id="modal-newsletter-passcode"
                    type={showPasscode ? 'text' : 'password'}
                    maxLength={128}
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Min 4 chars (or auto)"
                    autoComplete="new-password"
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm rounded-xl border border-[#0A0A0C]/22 dark:border-white/[0.20] bg-white dark:bg-[#071122] text-[#0A0A0C] dark:text-[#F7F7F9] placeholder:text-[#8E9099] focus:outline-none focus:ring-2 focus:ring-[#047857] dark:focus:ring-[#10B981]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasscode((p) => !p)}
                    aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#5C5E66] dark:text-[#8E9099] hover:text-[#0A0A0C] dark:hover:text-white cursor-pointer"
                  >
                    {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="modal-newsletter-desk"
                  className="block text-[11px] font-mono font-semibold uppercase tracking-[0.08em] text-[#4B4D56] dark:text-[#989AA4] mb-1.5"
                >
                  Focus Track
                </label>
                <select
                  id="modal-newsletter-desk"
                  value={desk}
                  onChange={(e) => setDesk(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#0A0A0C]/22 dark:border-white/[0.20] bg-white dark:bg-[#071122] text-[#0A0A0C] dark:text-[#F7F7F9] focus:outline-none focus:ring-2 focus:ring-[#047857] dark:focus:ring-[#10B981]"
                >
                  {DESK_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[#4B4D56] dark:text-[#989AA4]">
                <KeyRound className="w-3.5 h-3.5 text-[#047857] dark:text-[#10B981]" />
                <span>Instant comment token · No spam</span>
              </span>
              <button
                type="submit"
                disabled={isSubmitting}
                className="group inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold rounded-xl bg-[#047857] hover:bg-[#065F46] text-white dark:bg-[#10B981] dark:hover:bg-[#34D399] dark:text-[#052E16] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{isSubmitting ? 'Subscribing...' : 'Subscribe & Get Token'}</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>
            </div>
          </form>

          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 rounded-xl border border-[#E12D1B]/30 bg-[#FFF5F4] dark:bg-[#E12D1B]/10 text-xs text-[#B42318] dark:text-[#FF8A7A] flex items-start gap-2.5"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="p-3.5 rounded-xl border border-[#00875A]/30 bg-[#ECFDF5] dark:bg-[#30D158]/10 text-xs text-[#006B47] dark:text-[#30D158] space-y-2.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{successMsg}</span>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-2.5 py-1 rounded-lg bg-[#047857] text-white dark:bg-[#10B981] dark:text-[#052E16] text-[11px] font-semibold shrink-0 cursor-pointer"
                >
                  Done
                </button>
              </div>
              {generatedToken && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#047857]/20 dark:border-[#10B981]/25">
                  <span className="font-mono font-bold tracking-wide text-[#0A0A0C] dark:text-white">
                    {generatedToken}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyToken()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#047857]/30 bg-white dark:bg-[#071122] text-[#047857] dark:text-[#34D399] font-semibold cursor-pointer"
                  >
                    {copiedToken ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedToken ? 'Copied' : 'Copy Token'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
