import { FormEvent, useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, Mail, X } from 'lucide-react';
import {
  LAST_SUBSCRIBED_STORAGE_KEY,
  loadSavedWebhookUrl,
  saveMemberSession,
  submitToSheetsWebhook,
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

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
    window.scrollTo(sx, sy);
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
  const [desk, setDesk] = useState('All Desks');
  const [passcode, setPasscode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setSuccessMsg(null);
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

    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setErrorMsg('Please enter a valid email address.');
      focusNoScroll(emailInputRef.current);
      return;
    }

    const customPasscode = passcode.trim();
    if (customPasscode && customPasscode.length < 4) {
      setErrorMsg(
        'Custom unlock token must be at least 4 characters (or leave blank to auto-generate one).'
      );
      return;
    }

    const webhookUrl = loadSavedWebhookUrl();
    if (!webhookUrl) {
      setErrorMsg(
        'Newsletter webhook is not configured yet. Site owners can configure Google Sheets in Author Mode.'
      );
      return;
    }

    const payload = {
      email: normalizedEmail,
      name: name.trim(),
      desk,
      passcode: customPasscode,
      subscribedAt: new Date().toISOString(),
      source: sourceRouteLabel,
    };

    setIsSubmitting(true);
    try {
      const res = await submitToSheetsWebhook(webhookUrl, payload);
      try {
        sessionStorage.setItem(
          LAST_SUBSCRIBED_STORAGE_KEY,
          JSON.stringify({ email: normalizedEmail, name: payload.name })
        );
        if (res.token) {
          saveMemberSession({
            token: res.token,
            name: res.name || payload.name || '',
            emailHint: res.emailHint || normalizedEmail,
            expiresAt: res.expiresAt,
            memberCode: res.memberCode,
          });
        }
        window.dispatchEvent(
          new CustomEvent('tj:subscribed', {
            detail: {
              email: normalizedEmail,
              name: res.name || payload.name,
              token: res.token,
              memberCode: res.memberCode,
              emailHint: res.emailHint,
              expiresAt: res.expiresAt,
            },
          })
        );
      } catch {
        // Ignore storage/event failures
      }
      setEmail('');
      setName('');
      setPasscode('');
      setSuccessMsg(
        res.message ||
          `Subscribed ${normalizedEmail}. Thank you for joining the Field Dispatch.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not submit subscription right now.'
      );
    } finally {
      setIsSubmitting(false);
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
              <span>Field Dispatch</span>
            </div>
            <h2
              id="subscribe-modal-title"
              className="font-display text-lg sm:text-xl font-extrabold tracking-[-0.025em] text-[#0A0A0C] dark:text-[#F7F7F9]"
            >
              Subscribe for monographs &amp; member discussion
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
                  placeholder="engineer@company.com"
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
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Chen"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#0A0A0C]/22 dark:border-white/[0.20] bg-white dark:bg-[#071122] text-[#0A0A0C] dark:text-[#F7F7F9] placeholder:text-[#8E9099] focus:outline-none focus:ring-2 focus:ring-[#047857] dark:focus:ring-[#10B981]"
                />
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

              <div>
                <label
                  htmlFor="modal-newsletter-passcode"
                  className="block text-[11px] font-mono font-semibold uppercase tracking-[0.08em] text-[#4B4D56] dark:text-[#989AA4] mb-1.5"
                >
                  Custom Unlock Token
                </label>
                <input
                  id="modal-newsletter-passcode"
                  type="text"
                  maxLength={64}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="4+ chars (or auto)"
                  autoComplete="new-password"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#0A0A0C]/22 dark:border-white/[0.20] bg-white dark:bg-[#071122] text-[#0A0A0C] dark:text-[#F7F7F9] placeholder:text-[#8E9099] focus:outline-none focus:ring-2 focus:ring-[#047857] dark:focus:ring-[#10B981]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-xs font-mono text-[#4B4D56] dark:text-[#989AA4]">
                Unsubscribe anytime · Instant unlock
              </span>
              <button
                type="submit"
                disabled={isSubmitting}
                className="group inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold rounded-xl bg-[#047857] hover:bg-[#065F46] text-white dark:bg-[#10B981] dark:hover:bg-[#34D399] dark:text-[#052E16] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{isSubmitting ? 'Subscribing...' : 'Subscribe to Dispatch'}</span>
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
              className="p-3.5 rounded-xl border border-[#00875A]/30 bg-[#ECFDF5] dark:bg-[#30D158]/10 text-xs text-[#006B47] dark:text-[#30D158] flex items-start justify-between gap-3"
            >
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
          )}
        </div>
      </div>
    </div>
  );
}
