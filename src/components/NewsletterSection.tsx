import { FormEvent, Suspense, lazy, useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  Link2,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Table2,
  Trash2,
  Webhook,
  X,
} from 'lucide-react';
import {
  appendSubscriberToSheet,
  createSubscriberSpreadsheet,
  deleteSubscriberRowFromSheet,
  extractSpreadsheetId,
  fetchSpreadsheetMetadata,
  initializeSheetHeaders,
  LinkedSheetConfig,
  loadLinkedSheetConfig,
  readSubscribersFromSheet,
  saveLinkedSheetConfig,
  SheetsAuthError,
  SubscriberRow,
} from '../utils/googleSheetsNewsletter';
import {
  APPS_SCRIPT_SNIPPET,
  diagnoseWebhookUrlError,
  getEnvWebhookUrl,
  isGoogleAppsScriptUrl,
  isGoogleFormUrl,
  LAST_SUBSCRIBED_STORAGE_KEY,
  loadSavedWebhookUrl,
  normalizeAppsScriptUrl,
  parseGoogleFormConfig,
  pingAppsScriptHealth,
  saveMemberSession,
  saveWebhookUrl,
  serializeGoogleFormConfig,
  submitToSheetsWebhook,
  validateRealEmailInput,
} from '../utils/sheetsWebhook';

const GoogleSignInButton = lazy(() =>
  import('./GoogleSignInButton').then((m) => ({ default: m.GoogleSignInButton }))
);

interface NewsletterSectionProps {
  sourceRouteLabel: string;
  embedded?: boolean;
  authorMode?: boolean;
}

type PendingMutation =
  | {
      kind: 'subscribe';
      email: string;
      name: string;
      desk: string;
      subscribedAt: string;
      source: string;
    }
  | {
      kind: 'create-sheet';
      title: string;
    }
  | {
      kind: 'init-headers';
    }
  | {
      kind: 'delete-subscriber';
      subscriber: SubscriberRow;
    };

const DESK_OPTIONS = [
  'All Desks',
  'AI Systems',
  'Engineering',
  'Linux',
  'Silicon',
  'Security',
  'Workflows',
];

export function NewsletterSection({
  sourceRouteLabel,
  embedded = false,
  authorMode = false,
}: NewsletterSectionProps) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [desk, setDesk] = useState('All Desks');

  // Sheets Plugin / Google Form / Apps Script Endpoint State (zero-login subscriber path)
  const envWebhookUrl = getEnvWebhookUrl();
  const [webhookUrl, setWebhookUrl] = useState<string>(() => loadSavedWebhookUrl());
  const [webhookDraft, setWebhookDraft] = useState<string>(() => loadSavedWebhookUrl());
  const [formPrefillDraft, setFormPrefillDraft] = useState<string>(() => {
    const saved = loadSavedWebhookUrl();
    return isGoogleFormUrl(saved) ? saved : '';
  });
  const [copiedScript, setCopiedScript] = useState(false);

  // Author Google Sheets Direct OAuth Ledger State
  const [user, setUser] = useState<User | null>(null);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [sheetConfig, setSheetConfig] = useState<LinkedSheetConfig | null>(() =>
    loadLinkedSheetConfig()
  );
  const [sheetInput, setSheetInput] = useState('');
  const [authorTab, setAuthorTab] = useState<'form' | 'webhook' | 'oauth'>(() => {
    const saved = loadSavedWebhookUrl();
    return isGoogleFormUrl(saved) || !saved ? 'form' : 'webhook';
  });
  const [showAuthorPanel, setShowAuthorPanel] = useState(false);

  const [subscribers, setSubscribers] = useState<SubscriberRow[]>([]);
  const [hasHeaderRow, setHasHeaderRow] = useState<boolean>(true);
  const [isLoadingSheet, setIsLoadingSheet] = useState(false);
  const [isMutating, setIsMutating] = useState(false);

  const [pendingMutation, setPendingMutation] = useState<PendingMutation | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [generatedToken, setGeneratedToken] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState(false);

  const syncSubscribers = useCallback(async (cfg: LinkedSheetConfig) => {
    const authMod = await import('../utils/googleAuth');
    const token = await authMod.getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    setIsLoadingSheet(true);
    try {
      const result = await readSubscribersFromSheet(cfg, token);
      setSubscribers(result.subscribers);
      setHasHeaderRow(result.hasHeaderRow);
    } catch (err) {
      if (err instanceof SheetsAuthError) {
        authMod.clearCachedAccessToken();
        setNeedsAuth(true);
      }
      setErrorMsg(err instanceof Error ? err.message : 'Unable to read Google Sheet.');
    } finally {
      setIsLoadingSheet(false);
    }
  }, []);

  useEffect(() => {
    if (!authorMode && !showAuthorPanel) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    void import('../utils/googleAuth').then(({ initAuth }) => {
      if (!active) return;
      unsubscribe = initAuth(
        (signedInUser) => {
          setUser(signedInUser);
          setNeedsAuth(false);
        },
        (signedInUser) => {
          setUser(signedInUser);
          setNeedsAuth(true);
        }
      );
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [authorMode, showAuthorPanel]);

  useEffect(() => {
    if (authorMode && !needsAuth && sheetConfig) {
      void syncSubscribers(sheetConfig);
    }
  }, [authorMode, needsAuth, sheetConfig, syncSubscribers]);

  useEffect(() => {
    const handlePrefill = (ev: Event) => {
      const detail = (ev as CustomEvent<{ email?: string }>).detail;
      if (detail?.email) {
        setEmail(detail.email);
      }
    };
    window.addEventListener('tj:prefill-newsletter', handlePrefill);
    return () => window.removeEventListener('tj:prefill-newsletter', handlePrefill);
  }, []);

  const handleSaveWebhook = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    const trimmed = webhookDraft.trim();
    if (!trimmed) {
      saveWebhookUrl('');
      setWebhookUrl('');
      setSuccessMsg('Cleared Sheets endpoint URL.');
      return;
    }
    const problem = diagnoseWebhookUrlError(trimmed);
    if (problem) {
      setErrorMsg(problem);
      return;
    }
    const normalized = normalizeAppsScriptUrl(trimmed);
    saveWebhookUrl(normalized);
    setWebhookUrl(normalized);
    setWebhookDraft(normalized);
    setSuccessMsg('Sheets webhook connected! Subscribers can now sign up with zero login required.');
  };

  const handleSaveGoogleForm = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    const trimmed = formPrefillDraft.trim();
    if (!trimmed) {
      saveWebhookUrl('');
      setWebhookUrl('');
      setSuccessMsg('Cleared Google Form connection.');
      return;
    }
    const problem = diagnoseWebhookUrlError(trimmed);
    if (problem) {
      setErrorMsg(problem);
      return;
    }
    const parsed = parseGoogleFormConfig(trimmed);
    if (!parsed) {
      setErrorMsg(
        'Paste the Google Form "Get pre-filled link" URL (must contain ?entry.123=...) so the Email field can be mapped.'
      );
      return;
    }
    const serialized = serializeGoogleFormConfig(parsed);
    saveWebhookUrl(serialized);
    setWebhookUrl(serialized);
    setWebhookDraft(serialized);
    setFormPrefillDraft(serialized);
    setSuccessMsg(
      `Google Form connected (Email: ${parsed.emailEntry}${parsed.nameEntry ? `, Name: ${parsed.nameEntry}` : ''}${parsed.deskEntry ? `, Track: ${parsed.deskEntry}` : ''}). Public subscribers now write straight to your linked Google Sheet with zero login.`
    );
  };

  const handleSendTestRow = async () => {
    if (!webhookUrl) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsLoadingSheet(true);
    try {
      if (isGoogleAppsScriptUrl(webhookUrl)) {
        const health = await pingAppsScriptHealth(webhookUrl);
        setSuccessMsg(
          health.mode === 'comments-v3'
            ? 'Apps Script Web App is live (comments-v3 subscriber comment token active).'
            : `Apps Script responded (${health.mode || 'legacy'}). Paste the updated Code.gs and deploy a New version to enable subscriber comment tokens.`
        );
      } else {
        await submitToSheetsWebhook(webhookUrl, {
          email: 'test-subscriber@techjournal.dev',
          name: 'Test Entry',
          desk: 'All Desks',
          subscribedAt: new Date().toISOString(),
          source: `${sourceRouteLabel} (test)`,
        });
        setSuccessMsg(
          'Sent a test row ("test-subscriber@techjournal.dev") to your Google Sheet. Open your Sheet to verify it arrived!'
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Endpoint test failed.');
    } finally {
      setIsLoadingSheet(false);
    }
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_SNIPPET);
      setCopiedScript(true);
      window.setTimeout(() => setCopiedScript(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsLoggingIn(true);
    try {
      const { googleSignIn } = await import('../utils/googleAuth');
      const result = await googleSignIn();
      setUser(result.user);
      setNeedsAuth(false);
      if (sheetConfig) {
        const refreshed = await fetchSpreadsheetMetadata(
          sheetConfig.spreadsheetId,
          result.accessToken,
          sheetConfig.sheetTitle
        );
        setSheetConfig(refreshed);
        saveLinkedSheetConfig(refreshed);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google sign-in was cancelled or failed.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    const { logout } = await import('../utils/googleAuth');
    await logout();
    setUser(null);
    setNeedsAuth(true);
    setSubscribers([]);
    setPendingMutation(null);
    setSuccessMsg(null);
    setErrorMsg(null);
  };

  const handleLinkExistingSheet = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    const id = extractSpreadsheetId(sheetInput);
    if (!id) {
      setErrorMsg('Enter a valid Google Sheets URL or Spreadsheet ID.');
      return;
    }
    const authMod = await import('../utils/googleAuth');
    const token = await authMod.getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      setErrorMsg('Sign in with Google Sheets first to verify and connect a spreadsheet.');
      return;
    }

    setIsLoadingSheet(true);
    try {
      const meta = await fetchSpreadsheetMetadata(id, token);
      setSheetConfig(meta);
      saveLinkedSheetConfig(meta);
      setSheetInput('');
      setSuccessMsg(`Connected to "${meta.spreadsheetTitle}" (${meta.sheetTitle}).`);
    } catch (err) {
      if (err instanceof SheetsAuthError) {
        authMod.clearCachedAccessToken();
        setNeedsAuth(true);
      }
      setErrorMsg(err instanceof Error ? err.message : 'Could not access that spreadsheet.');
    } finally {
      setIsLoadingSheet(false);
    }
  };

  const handleSwitchTab = async (newTabTitle: string) => {
    if (!sheetConfig) return;
    const found = sheetConfig.availableTabs.find((t) => t.title === newTabTitle);
    if (!found) return;
    const nextConfig: LinkedSheetConfig = {
      ...sheetConfig,
      sheetId: found.sheetId,
      sheetTitle: found.title,
    };
    setSheetConfig(nextConfig);
    saveLinkedSheetConfig(nextConfig);
    await syncSubscribers(nextConfig);
  };

  const handleUnlinkSheet = () => {
    setSheetConfig(null);
    saveLinkedSheetConfig(null);
    setSubscribers([]);
    setSuccessMsg(null);
    setErrorMsg(null);
  };

  const handleCopyGeneratedToken = async () => {
    if (!generatedToken) return;
    try {
      await navigator.clipboard.writeText(generatedToken);
      setCopiedToken(true);
      window.setTimeout(() => setCopiedToken(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSubscribeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setGeneratedToken(null);
    setCopiedToken(false);

    const normalizedEmail = email.trim().toLowerCase();
    const emailErr = validateRealEmailInput(normalizedEmail);
    if (emailErr) {
      setErrorMsg(emailErr);
      return;
    }

    const cleanPass = passcode.trim();
    if (cleanPass && cleanPass.length < 4) {
      setErrorMsg('Passcode / comment token must be at least 4 characters (or leave blank to generate one).');
      return;
    }

    const trimmedName = name.trim();
    const payload = {
      email: normalizedEmail,
      name: trimmedName,
      desk,
      subscribedAt: new Date().toISOString(),
      source: sourceRouteLabel,
      passcode: cleanPass || undefined,
    };

    if (webhookUrl) {
      setIsLoadingSheet(true);
      try {
        const res = await submitToSheetsWebhook(webhookUrl, payload);
        try {
          sessionStorage.setItem(
            LAST_SUBSCRIBED_STORAGE_KEY,
            JSON.stringify({ email: normalizedEmail, name: res.name || trimmedName })
          );
          if (res.token) {
            saveMemberSession({
              token: res.token,
              name: res.name || trimmedName,
              emailHint: res.emailHint || normalizedEmail,
              expiresAt: res.expiresAt,
            });
          }
          window.dispatchEvent(
            new CustomEvent('tj:subscribed', {
              detail: {
                email: normalizedEmail,
                name: res.name || trimmedName,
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
            `Subscribed ${normalizedEmail}! Your subscriber comment token is active.`
        );
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Could not submit subscription right now.'
        );
      } finally {
        setIsLoadingSheet(false);
      }
      return;
    }

    // Fallback for signed-in Author testing via direct Google Sheets OAuth
    if (authorMode && sheetConfig) {
      const authMod = await import('../utils/googleAuth');
      const token = await authMod.getAccessToken();
      if (token) {
        setIsLoadingSheet(true);
        try {
          const current = await readSubscribersFromSheet(sheetConfig, token);
          setSubscribers(current.subscribers);
          setHasHeaderRow(current.hasHeaderRow);

          const alreadyExists = current.subscribers.some(
            (sub) => sub.email.trim().toLowerCase() === normalizedEmail
          );
          if (alreadyExists) {
            setSuccessMsg(`${normalizedEmail} is already subscribed.`);
            return;
          }

          setPendingMutation({
            kind: 'subscribe',
            ...payload,
          });
        } catch (err) {
          if (err instanceof SheetsAuthError) {
            authMod.clearCachedAccessToken();
            setNeedsAuth(true);
          }
          setErrorMsg(err instanceof Error ? err.message : 'Unable to save subscription.');
        } finally {
          setIsLoadingSheet(false);
        }
        return;
      }
    }

    if (authorMode) {
      setShowAuthorPanel(true);
      setErrorMsg(
        'Connect your Google Sheets Apps Script / Plugin URL below (or sign in with Google) to start collecting emails.'
      );
    } else {
      setErrorMsg(
        'Newsletter subscriptions are not active yet. Site owners can connect Google Sheets in Author Mode.'
      );
    }
  };


  const executeConfirmedMutation = async () => {
    if (!pendingMutation) return;
    const authMod = await import('../utils/googleAuth');
    const token = await authMod.getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      setPendingMutation(null);
      setErrorMsg('Your Google session expired. Sign in again to continue.');
      return;
    }

    setIsMutating(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      if (pendingMutation.kind === 'create-sheet') {
        const created = await createSubscriberSpreadsheet(token, pendingMutation.title);
        setSheetConfig(created);
        saveLinkedSheetConfig(created);
        setHasHeaderRow(true);
        setSubscribers([]);
        setSuccessMsg(
          `Created Google Sheet "${created.spreadsheetTitle}" and linked tab "${created.sheetTitle}".`
        );
      } else if (pendingMutation.kind === 'init-headers' && sheetConfig) {
        await initializeSheetHeaders(sheetConfig, token);
        await syncSubscribers(sheetConfig);
        setSuccessMsg(`Added subscriber header columns to "${sheetConfig.sheetTitle}".`);
      } else if (pendingMutation.kind === 'subscribe' && sheetConfig) {
        await appendSubscriberToSheet(sheetConfig, token, {
          email: pendingMutation.email,
          name: pendingMutation.name,
          desk: pendingMutation.desk,
          subscribedAt: pendingMutation.subscribedAt,
          source: pendingMutation.source,
        });
        setEmail('');
        setName('');
        setSuccessMsg(
          `Subscribed ${pendingMutation.email} and saved to "${sheetConfig.spreadsheetTitle}".`
        );
        await syncSubscribers(sheetConfig);
      } else if (pendingMutation.kind === 'delete-subscriber' && sheetConfig) {
        await deleteSubscriberRowFromSheet(
          sheetConfig,
          token,
          pendingMutation.subscriber.rowIndex
        );
        setSuccessMsg(
          `Removed ${pendingMutation.subscriber.email} from "${sheetConfig.sheetTitle}".`
        );
        await syncSubscribers(sheetConfig);
      }
      setPendingMutation(null);
    } catch (err) {
      if (err instanceof SheetsAuthError) {
        authMod.clearCachedAccessToken();
        setNeedsAuth(true);
        setPendingMutation(null);
      }
      setErrorMsg(err instanceof Error ? err.message : 'Google Sheets update failed.');
    } finally {
      setIsMutating(false);
    }
  };

  return (
    <section
      id="newsletter-signup"
      aria-labelledby="newsletter-heading"
      className={
        embedded
          ? 'cv-auto scroll-mt-20 print:hidden kestrel-no-print'
          : 'cv-auto max-w-[1160px] mx-auto px-5 sm:px-8 pt-6 pb-2 scroll-mt-20 print:hidden kestrel-no-print'
      }
    >
      <div className="rounded-xl border border-[#0052FF]/35 dark:border-[#3B82F6]/40 border-t-[3px] border-t-[#0052FF] dark:border-t-[#3B82F6] bg-[#F2F5FC] dark:bg-[#0C1930] overflow-hidden">
        <div className="p-6 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Editorial Pitch — Public Facing, Zero Config Exposed */}
          <div className="lg:col-span-5 space-y-3.5">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#0052FF] dark:text-[#60A5FA]">
              <Mail className="w-3.5 h-3.5" />
              <span>Field Dispatch Newsletter</span>
            </div>
            <h2
              id="newsletter-heading"
              className="font-display text-2xl sm:text-[28px] font-extrabold leading-[1.1] tracking-[-0.03em] text-[#0A0A0C] dark:text-[#F5F7FB]"
            >
              Get new systems monographs &amp; hardware benchmarks.
            </h2>
            <p className="font-serif text-[15px] leading-[1.6] text-[#232429] dark:text-[#D8DAE0]">
              Independent research dispatches sent only when new studies or major benchmark revisions ship. Zero trackers, zero third-party ad networks.
            </p>

            {/* Author-Only Controls Toggle (Invisible to public readers) */}
            {authorMode && (
              <div className="pt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAuthorPanel((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#0052FF]/30 bg-white text-[#0041CC] hover:bg-[#E6EEFF] dark:border-white/[0.16] dark:bg-[#071122] dark:text-[#60A5FA] dark:hover:bg-[#132645] dark:hover:text-white text-xs font-mono font-medium transition-colors cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>
                    {showAuthorPanel ? 'Hide Author Sheets Setup' : 'Configure Sheets Backend'}
                  </span>
                </button>
                {webhookUrl && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#00875A]/35 bg-[#ECFDF5] text-[#006B47] dark:border-[#30D158]/35 dark:bg-[#30D158]/10 dark:text-[#30D158] text-[11px] font-mono">
                    Webhook Active
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Right Public Subscriber Form */}
          <div className="lg:col-span-7 space-y-4">
            <form onSubmit={(e) => void handleSubscribeSubmit(e)} className="space-y-3" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-6">
                  <label
                    htmlFor="newsletter-email"
                    className="block text-[11px] font-mono font-semibold uppercase tracking-[0.08em] text-[#4B4D56] dark:text-[#989AA4] mb-1.5"
                  >
                    Real Email Address *
                  </label>
                  <input
                    id="newsletter-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    autoComplete="email"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#0A0A0C]/22 dark:border-white/[0.20] bg-white dark:bg-[#071122] text-[#0A0A0C] dark:text-[#F7F7F9] placeholder:text-[#8E9099] focus:outline-none focus:ring-2 focus:ring-[#047857] dark:focus:ring-[#10B981]"
                  />
                </div>

                <div className="sm:col-span-6">
                  <label
                    htmlFor="newsletter-name"
                    className="block text-[11px] font-mono font-semibold uppercase tracking-[0.08em] text-[#4B4D56] dark:text-[#989AA4] mb-1.5"
                  >
                    Name (Optional)
                  </label>
                  <input
                    id="newsletter-name"
                    type="text"
                    maxLength={80}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Chen"
                    autoComplete="name"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#0A0A0C]/22 dark:border-white/[0.20] bg-white dark:bg-[#071122] text-[#0A0A0C] dark:text-[#F7F7F9] placeholder:text-[#8E9099] focus:outline-none focus:ring-2 focus:ring-[#047857] dark:focus:ring-[#10B981]"
                  />
                </div>

                <div className="sm:col-span-6">
                  <label
                    htmlFor="newsletter-passcode"
                    className="block text-[11px] font-mono font-semibold uppercase tracking-[0.08em] text-[#4B4D56] dark:text-[#989AA4] mb-1.5"
                  >
                    Passcode / Token (Optional)
                  </label>
                  <div className="relative">
                    <input
                      id="newsletter-passcode"
                      type={showPasscode ? 'text' : 'password'}
                      maxLength={128}
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value)}
                      placeholder="Min 4 chars, or auto token"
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

                <div className="sm:col-span-6">
                  <label
                    htmlFor="newsletter-desk"
                    className="block text-[11px] font-mono font-semibold uppercase tracking-[0.08em] text-[#4B4D56] dark:text-[#989AA4] mb-1.5"
                  >
                    Focus Track
                  </label>
                  <select
                    id="newsletter-desk"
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
                  <span>Instant passcode or token &middot; Unsubscribe anytime</span>
                </span>

                <button
                  type="submit"
                  disabled={isLoadingSheet || isMutating}
                  className="group inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold rounded-xl bg-[#047857] hover:bg-[#065F46] text-white dark:bg-[#10B981] dark:hover:bg-[#34D399] dark:text-[#052E16] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{isLoadingSheet ? 'Subscribing...' : 'Subscribe & Get Token'}</span>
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
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{successMsg}</span>
                </div>
                {generatedToken && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#047857]/20 dark:border-[#10B981]/25">
                    <span className="font-mono font-bold tracking-wide text-[#0A0A0C] dark:text-white">
                      {generatedToken}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyGeneratedToken()}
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

        {/* Author-Only Backend Configuration Panel (Never shown to regular subscribers) */}
        {authorMode && (showAuthorPanel || (!webhookUrl && !sheetConfig)) && (
          <div className="border-t border-black/[0.12] dark:border-white/[0.14] bg-white dark:bg-[#071122] p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-[#0052FF] dark:text-[#60A5FA] mb-1">
                  Author-Only Newsletter Database Setup (Hidden from Readers)
                </div>
                <p className="text-xs text-[#5C5E66] dark:text-[#8E9099]">
                  Regular subscribers never see this panel, your Sheet URL, or your subscriber list.
                </p>
              </div>

              <div className="inline-flex flex-wrap p-1 rounded-xl border border-black/[0.12] dark:border-white/[0.14] bg-[#F4F4F6] dark:bg-[#0D1B33]">
                <button
                  type="button"
                  onClick={() => setAuthorTab('form')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                    authorTab === 'form'
                      ? 'bg-[#0052FF] text-white dark:bg-[#3B82F6] dark:text-white'
                      : 'text-[#5C5E66] hover:text-[#0A0A0C] dark:text-[#93A6C6] dark:hover:text-white'
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Google Form &rarr; Sheet</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAuthorTab('webhook')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                    authorTab === 'webhook'
                      ? 'bg-[#0052FF] text-white dark:bg-[#3B82F6] dark:text-white'
                      : 'text-[#5C5E66] hover:text-[#0A0A0C] dark:text-[#93A6C6] dark:hover:text-white'
                  }`}
                >
                  <Webhook className="w-3.5 h-3.5" />
                  <span>Apps Script / Plugin</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAuthorTab('oauth')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                    authorTab === 'oauth'
                      ? 'bg-[#0052FF] text-white dark:bg-[#3B82F6] dark:text-white'
                      : 'text-[#5C5E66] hover:text-[#0A0A0C] dark:text-[#93A6C6] dark:hover:text-white'
                  }`}
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>Google Account Ledger</span>
                </button>
              </div>
            </div>

            {authorTab === 'form' ? (
              <div className="space-y-4">
                <form onSubmit={handleSaveGoogleForm} className="space-y-2.5">
                  <label
                    htmlFor="google-form-prefill-url"
                    className="block text-[11px] font-mono font-semibold uppercase tracking-[0.08em] text-[#5C5E66] dark:text-[#8E9099]"
                  >
                    Google Form Pre-Filled Link (Zero Code · Zero Apps Script)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      id="google-form-prefill-url"
                      type="url"
                      value={formPrefillDraft}
                      onChange={(e) => setFormPrefillDraft(e.target.value)}
                      disabled={Boolean(envWebhookUrl)}
                      placeholder="https://docs.google.com/forms/d/e/.../viewform?usp=pp_url&entry.111=sub@test.com&entry.222=Name&entry.333=All+Desks"
                      className="flex-1 px-3.5 py-2 text-xs font-mono rounded-xl border border-black/[0.14] dark:border-white/[0.16] bg-[#F4F4F6] dark:bg-[#0D1B33] text-[#0A0A0C] dark:text-[#F5F5F7] placeholder:text-[#8E9099] focus:outline-none focus:ring-2 focus:ring-[#0052FF]"
                    />
                    {!envWebhookUrl && (
                      <button
                        type="submit"
                        className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#0052FF] hover:bg-[#0041CC] text-white dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] dark:text-white transition-colors cursor-pointer shrink-0"
                      >
                        Connect Form
                      </button>
                    )}
                    {webhookUrl && (
                      <button
                        type="button"
                        disabled={isLoadingSheet}
                        onClick={() => void handleSendTestRow()}
                        className="px-3.5 py-2 text-xs font-medium rounded-xl border border-[#0052FF]/25 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] dark:border-white/[0.14] dark:bg-[#0D1B33] dark:text-[#60A5FA] dark:hover:bg-[#132645] dark:hover:text-white transition-colors cursor-pointer shrink-0"
                      >
                        Send Test Row
                      </button>
                    )}
                  </div>
                </form>

                <div className="p-4 rounded-2xl border border-black/[0.12] dark:border-white/[0.14] bg-[#F4F4F6] dark:bg-[#0D1B33] space-y-2.5">
                  <div className="text-xs font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]">
                    Easiest Method (Avoids Apps Script Errors Completely): Google Form &rarr; Google Sheet
                  </div>
                  <ol className="text-xs text-[#2C2D33] dark:text-[#D4D4D8] space-y-1.5 list-decimal list-outside pl-6">
                    <li>Open your private Google Sheet and click <strong>Tools &rarr; Create a new form</strong> (Google automatically links form responses to a new tab in your Sheet).</li>
                    <li>Add 3 <strong>Short answer</strong> questions: <strong>Email</strong>, <strong>Name</strong>, and <strong>Focus Track</strong>. In <strong>Settings &rarr; Responses</strong>, set <em>Collect email addresses</em> to <strong>Do not collect</strong>, turn <strong>Limit to 1 response</strong> <em>OFF</em>, and click <strong>Publish</strong> with Responders set to <strong>Anyone with the link</strong>.</li>
                    <li>In the Form editor, click <strong>⋮ &rarr; Get pre-filled link</strong>, enter <code className="font-mono">sub@example.com</code>, <code className="font-mono">Alex</code>, <code className="font-mono">All Desks</code>, click <strong>Get link</strong>, and paste that URL above (or send it in chat / set <code className="font-mono">VITE_NEWSLETTER_WEBHOOK_URL</code>).</li>
                  </ol>
                </div>
              </div>
            ) : authorTab === 'webhook' ? (
              <div className="space-y-5">
                <form onSubmit={handleSaveWebhook} className="space-y-2.5">
                  <label
                    htmlFor="sheets-webhook-url"
                    className="block text-[11px] font-mono font-semibold uppercase tracking-[0.08em] text-[#5C5E66] dark:text-[#8E9099]"
                  >
                    Apps Script Web App (/exec) or Sheets Plugin URL (SheetDB / SheetMonkey)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      id="sheets-webhook-url"
                      type="url"
                      value={webhookDraft}
                      onChange={(e) => setWebhookDraft(e.target.value)}
                      disabled={Boolean(envWebhookUrl)}
                      placeholder="https://script.google.com/macros/s/.../exec or https://api.sheetmonkey.io/form/..."
                      className="flex-1 px-3.5 py-2 text-xs font-mono rounded-xl border border-black/[0.14] dark:border-white/[0.16] bg-[#F4F4F6] dark:bg-[#0D1B33] text-[#0A0A0C] dark:text-[#F5F5F7] placeholder:text-[#8E9099] focus:outline-none focus:ring-2 focus:ring-[#0052FF]"
                    />
                    {!envWebhookUrl && (
                      <button
                        type="submit"
                        className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#0052FF] hover:bg-[#0041CC] text-white dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] dark:text-white transition-colors cursor-pointer shrink-0"
                      >
                        Save Endpoint
                      </button>
                    )}
                    {webhookUrl && (
                      <button
                        type="button"
                        disabled={isLoadingSheet}
                        onClick={() => void handleSendTestRow()}
                        className="px-3.5 py-2 text-xs font-medium rounded-xl border border-[#0052FF]/25 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] dark:border-white/[0.14] dark:bg-[#0D1B33] dark:text-[#60A5FA] dark:hover:bg-[#132645] dark:hover:text-white transition-colors cursor-pointer shrink-0"
                      >
                        Send Test Row
                      </button>
                    )}
                  </div>
                  {envWebhookUrl && (
                    <p className="text-[11px] font-mono text-[#00875A] dark:text-[#30D158]">
                      Configured via VITE_NEWSLETTER_WEBHOOK_URL environment variable.
                    </p>
                  )}
                </form>

                <div className="p-4 rounded-2xl border border-[#0052FF]/25 bg-[#F4F7FF] dark:border-[#3B82F6]/30 dark:bg-[#132645] space-y-2">
                  <div className="text-xs font-semibold text-[#0041CC] dark:text-[#60A5FA]">
                    Fastest Plugin Method (No Apps Script, No Google Forms): SheetDB or SheetMonkey
                  </div>
                  <ol className="text-xs text-[#2C2D33] dark:text-[#D4D4D8] space-y-1.5 list-decimal list-outside pl-6">
                    <li>Create a Google Sheet with row 1 column headers: <code className="font-mono">Email</code>, <code className="font-mono">Name</code>, <code className="font-mono">Focus Track</code>, <code className="font-mono">Subscribed At</code>, <code className="font-mono">Source</code>.</li>
                    <li>Connect that Sheet at <a href="https://sheetdb.io" target="_blank" rel="noopener noreferrer" className="underline font-medium">sheetdb.io</a> (or <a href="https://sheetmonkey.io" target="_blank" rel="noopener noreferrer" className="underline font-medium">sheetmonkey.io</a>) and copy the API / Form endpoint URL it gives you.</li>
                    <li>Paste that URL into the box above, click <strong>Save Endpoint</strong>, and click <strong>Send Test Row</strong>.</li>
                  </ol>
                </div>

                <div className="p-3.5 rounded-2xl border border-[#C2410C]/30 bg-[#FFF7ED] dark:border-[#F97316]/35 dark:bg-[#F97316]/10 text-xs text-[#7C2D12] dark:text-[#FED7AA] space-y-1">
                  <div className="font-semibold">
                    Seeing “Sorry, unable to open the file at present” in Apps Script?
                  </div>
                  <p>
                    That happens when 2+ Google accounts are signed into the same browser. Either open your Sheet in an <strong>Incognito/Private window</strong> signed into one account, OR go straight to <a href="https://script.google.com/home/start" target="_blank" rel="noopener noreferrer" className="underline font-medium">script.google.com</a>, create a standalone project, and paste your Sheet ID into <code className="font-mono">SHEET_ID</code> below.
                  </p>
                </div>

                <div className="p-4 rounded-2xl border border-black/[0.12] dark:border-white/[0.14] bg-[#F4F4F6] dark:bg-[#0D1B33] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#0A0A0C] dark:text-[#F5F5F7]">
                      Google Apps Script Snippet (Newsletter &amp; Subscriber Comment Tokens)
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyScript()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl border border-[#0052FF]/25 bg-white text-[#0041CC] hover:bg-[#E6EEFF] dark:border-white/[0.14] dark:bg-[#071122] dark:text-[#60A5FA] dark:hover:bg-[#132645] dark:hover:text-white transition-colors cursor-pointer"
                    >
                      {copiedScript ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedScript ? 'Copied Script' : 'Copy Apps Script'}</span>
                    </button>
                  </div>
                  <ol className="text-xs text-[#2C2D33] dark:text-[#D4D4D8] space-y-1.5 list-decimal list-outside pl-6">
                    <li>Open <a href="https://script.google.com/home/start" target="_blank" rel="noopener noreferrer" className="underline">script.google.com</a> (or <strong>Extensions &rarr; Apps Script</strong> in an Incognito window with 1 Google account).</li>
                    <li>Paste the script below (if using standalone script.google.com, put your Sheet ID inside <code className="font-mono">SHEET_ID</code>).</li>
                    <li>Click <strong>Deploy &rarr; Manage deployments &rarr; Edit &rarr; New version &rarr; Deploy</strong> (keep <strong>Execute as: Me</strong> and <strong>Who has access: Anyone</strong>) and accept the Google Sheets permission (no MailApp permission needed).</li>
                  </ol>
                  <pre className="p-3 rounded-xl border border-black/[0.10] dark:border-white/[0.12] bg-white dark:bg-[#071122] font-mono text-[11px] leading-relaxed overflow-x-auto text-[#0A0A0C] dark:text-[#D4D4D8]">
                    {APPS_SCRIPT_SNIPPET}
                  </pre>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {needsAuth ? (
                    <Suspense fallback={<div className="h-10 w-44 rounded border border-black/15 animate-pulse" />}>
                      <GoogleSignInButton
                        onClick={() => void handleGoogleLogin()}
                        disabled={isLoggingIn}
                        label={isLoggingIn ? 'Connecting...' : 'Sign in with Google'}
                      />
                    </Suspense>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#00875A]/30 bg-[#ECFDF5] text-[#006B47] dark:border-[#30D158]/35 dark:bg-[#30D158]/10 dark:text-[#30D158] text-xs font-mono font-medium">
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        <span>
                          {sheetConfig
                            ? `${sheetConfig.spreadsheetTitle} (${subscribers.length})`
                            : `Signed in as ${user?.email || 'Google User'}`}
                        </span>
                      </span>
                      {sheetConfig && (
                        <>
                          <a
                            href={sheetConfig.spreadsheetUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#0052FF]/25 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] dark:border-white/[0.14] dark:bg-[#0D1B33] dark:text-[#D4D4D8] dark:hover:bg-[#132645] dark:hover:text-white transition-colors text-xs font-medium"
                          >
                            <span>Open Sheet</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                          <button
                            type="button"
                            onClick={() => void syncSubscribers(sheetConfig)}
                            disabled={isLoadingSheet}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#0052FF]/25 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] dark:border-white/[0.14] dark:bg-[#0D1B33] dark:text-[#D4D4D8] dark:hover:bg-[#132645] dark:hover:text-white transition-colors text-xs font-medium cursor-pointer"
                          >
                            <RefreshCw className={`w-3 h-3 ${isLoadingSheet ? 'animate-spin' : ''}`} />
                            <span>Refresh</span>
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setPendingMutation({
                            kind: 'create-sheet',
                            title: 'techjournal Newsletter Subscribers',
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0052FF] hover:bg-[#0041CC] text-white dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] dark:text-white transition-colors text-xs font-semibold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Create New Sheet</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSignOut()}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-black/[0.12] dark:border-white/[0.14] text-xs text-[#5C5E66] dark:text-[#8E9099] hover:text-[#E12D1B] hover:bg-[#FFF5F4] dark:hover:bg-[#E12D1B]/15 dark:hover:text-[#FF8A7A] transition-colors cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign out</span>
                      </button>
                    </div>
                  )}
                </div>

                {!needsAuth && (
                  <>
                    <form
                      onSubmit={(e) => void handleLinkExistingSheet(e)}
                      className="flex flex-col sm:flex-row gap-2.5"
                    >
                      <input
                        type="text"
                        value={sheetInput}
                        onChange={(e) => setSheetInput(e.target.value)}
                        placeholder="Paste existing Google Sheet URL or Spreadsheet ID..."
                        className="flex-1 px-3.5 py-2 text-xs font-mono rounded-xl border border-black/[0.14] dark:border-white/[0.16] bg-[#F4F4F6] dark:bg-[#0D1B33] text-[#0A0A0C] dark:text-[#F5F5F7] placeholder:text-[#8E9099]"
                      />
                      <button
                        type="submit"
                        disabled={isLoadingSheet}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl border border-[#0052FF]/25 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] dark:border-white/[0.14] dark:bg-[#0D1B33] dark:text-[#F5F5F7] dark:hover:bg-[#132645] dark:hover:text-white transition-colors cursor-pointer shrink-0"
                      >
                        <Link2 className="w-3.5 h-3.5" />
                        <span>Link Existing Sheet</span>
                      </button>
                    </form>

                    {sheetConfig && (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-black/[0.08] dark:border-white/[0.10]">
                          <div className="flex flex-wrap items-center gap-3 text-xs">
                            <span className="inline-flex items-center gap-1.5 font-mono text-[#5C5E66] dark:text-[#8E9099]">
                              <Table2 className="w-3.5 h-3.5 text-[#0052FF] dark:text-[#60A5FA]" />
                              <span>Worksheet Tab:</span>
                            </span>
                            <select
                              aria-label="Select worksheet tab"
                              value={sheetConfig.sheetTitle}
                              onChange={(e) => void handleSwitchTab(e.target.value)}
                              className="px-2.5 py-1 text-xs font-mono rounded-xl border border-black/[0.14] dark:border-white/[0.16] bg-[#F4F4F6] dark:bg-[#0D1B33] text-[#0A0A0C] dark:text-[#F5F5F7]"
                            >
                              {sheetConfig.availableTabs.map((t) => (
                                <option key={t.sheetId} value={t.title}>
                                  {t.title}
                                </option>
                              ))}
                            </select>

                            {!hasHeaderRow && (
                              <button
                                type="button"
                                onClick={() => setPendingMutation({ kind: 'init-headers' })}
                                className="px-2.5 py-1 text-xs font-medium rounded-xl border border-[#0052FF]/25 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] dark:border-white/[0.14] dark:bg-[#0D1B33] dark:text-[#60A5FA] dark:hover:bg-[#132645] dark:hover:text-white transition-colors cursor-pointer"
                              >
                                Add Column Headers (A1:E1)
                              </button>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={handleUnlinkSheet}
                            className="text-xs font-mono text-[#5C5E66] dark:text-[#8E9099] hover:text-[#E12D1B] dark:hover:text-[#FF8A7A] cursor-pointer"
                          >
                            Disconnect Sheet
                          </button>
                        </div>

                        {subscribers.length > 0 ? (
                          <div className="border border-black/[0.10] dark:border-white/[0.12] rounded-2xl overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead className="bg-[#F4F4F6] dark:bg-[#0D1B33] font-mono text-[11px] uppercase tracking-[0.06em] text-[#5C5E66] dark:text-[#8E9099] border-b border-black/[0.10] dark:border-white/[0.12]">
                                <tr>
                                  <th className="py-2.5 px-3.5">Email</th>
                                  <th className="py-2.5 px-3.5">Name</th>
                                  <th className="py-2.5 px-3.5">Focus Track</th>
                                  <th className="py-2.5 px-3.5">Subscribed At</th>
                                  <th className="py-2.5 px-3.5 text-right">Action</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-black/[0.08] dark:divide-white/[0.10]">
                                {subscribers
                                  .slice()
                                  .reverse()
                                  .slice(0, 10)
                                  .map((sub) => (
                                    <tr key={`${sub.rowIndex}-${sub.email}`}>
                                      <td className="py-2.5 px-3.5 font-mono font-medium text-[#0A0A0C] dark:text-[#F5F5F7]">
                                        {sub.email}
                                      </td>
                                      <td className="py-2.5 px-3.5 text-[#2C2D33] dark:text-[#D4D4D8]">
                                        {sub.name || '—'}
                                      </td>
                                      <td className="py-2.5 px-3.5 text-[#2C2D33] dark:text-[#D4D4D8]">
                                        {sub.desk || 'All Desks'}
                                      </td>
                                      <td className="py-2.5 px-3.5 font-mono text-[#5C5E66] dark:text-[#8E9099] tabular-nums">
                                        {sub.subscribedAt ? sub.subscribedAt.slice(0, 10) : '—'}
                                      </td>
                                      <td className="py-2.5 px-3.5 text-right">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setPendingMutation({
                                              kind: 'delete-subscriber',
                                              subscriber: sub,
                                            })
                                          }
                                          aria-label={`Remove ${sub.email}`}
                                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E12D1B]/25 bg-[#FFF5F4] text-[#C82313] hover:bg-[#FFE8E6] dark:border-[#FF8A7A]/30 dark:bg-[#E12D1B]/15 dark:text-[#FF8A7A] dark:hover:bg-[#E12D1B]/25 transition-colors cursor-pointer"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                          <span>Remove</span>
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <p className="text-xs font-mono text-[#5C5E66] dark:text-[#8E9099] py-2">
                            No subscribers recorded in “{sheetConfig.sheetTitle}” yet.
                          </p>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Explicit Confirmation Modal for Author Google Sheets Data Mutations */}
      {pendingMutation && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sheet-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030914]/65 backdrop-blur-sm"
          onClick={() => !isMutating && setPendingMutation(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-black/[0.16] dark:border-white/[0.18] bg-white dark:bg-[#0D1B33] shadow-[0_24px_70px_rgba(0,0,0,0.28)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-black/[0.10] dark:border-white/[0.12] bg-[#F4F4F6] dark:bg-[#071122]">
              <h3
                id="sheet-confirm-title"
                className="font-display text-sm font-bold text-[#0A0A0C] dark:text-[#F5F5F7]"
              >
                {pendingMutation.kind === 'delete-subscriber'
                  ? 'Confirm Row Removal'
                  : pendingMutation.kind === 'create-sheet'
                    ? 'Create Google Spreadsheet'
                    : pendingMutation.kind === 'init-headers'
                      ? 'Confirm Header Update'
                      : 'Confirm Sheet Entry'}
              </h3>
              <button
                type="button"
                disabled={isMutating}
                onClick={() => setPendingMutation(null)}
                aria-label="Cancel confirmation"
                className="p-1.5 rounded-lg text-[#5C5E66] dark:text-[#8E9099] hover:text-[#0A0A0C] hover:bg-black/[0.06] dark:hover:text-[#F5F5F7] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm text-[#2C2D33] dark:text-[#D4D4D8]">
              {pendingMutation.kind === 'subscribe' && sheetConfig && (
                <p>
                  Append <strong className="font-mono">{pendingMutation.email}</strong> to{' '}
                  <strong>{sheetConfig.spreadsheetTitle}</strong> (
                  <code className="font-mono text-xs">{sheetConfig.sheetTitle}</code>)?
                </p>
              )}

              {pendingMutation.kind === 'create-sheet' && (
                <p>
                  Create a new Google Sheet titled{' '}
                  <strong className="text-[#0A0A0C] dark:text-[#F5F5F7]">
                    {pendingMutation.title}
                  </strong>{' '}
                  in your Google account?
                </p>
              )}

              {pendingMutation.kind === 'init-headers' && sheetConfig && (
                <p>
                  Write column headers (<code className="font-mono text-xs">Email, Name, Focus Track, Subscribed At, Source</code>) into{' '}
                  <code className="font-mono text-xs">{sheetConfig.sheetTitle}!A1:E1</code> of{' '}
                  <strong>{sheetConfig.spreadsheetTitle}</strong>?
                </p>
              )}

              {pendingMutation.kind === 'delete-subscriber' && sheetConfig && (
                <p>
                  Delete row {pendingMutation.subscriber.rowIndex + 1} (
                  <strong className="font-mono">{pendingMutation.subscriber.email}</strong>) from{' '}
                  <strong>{sheetConfig.spreadsheetTitle}</strong>? This cannot be undone.
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => setPendingMutation(null)}
                  className="px-4 py-2 text-xs font-medium rounded-xl border border-black/[0.14] dark:border-white/[0.16] bg-white hover:bg-[#F4F4F6] dark:bg-[#071122] dark:hover:bg-[#132645] text-[#2C2D33] dark:text-[#D4D4D8] dark:hover:text-white transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => void executeConfirmedMutation()}
                  className={`px-4 py-2 text-xs font-semibold rounded-xl text-white cursor-pointer disabled:opacity-60 transition-colors ${
                    pendingMutation.kind === 'delete-subscriber'
                      ? 'bg-[#E12D1B] hover:bg-[#B42318]'
                      : 'bg-[#0052FF] hover:bg-[#0041CC] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]'
                  }`}
                >
                  {isMutating
                    ? 'Updating...'
                    : pendingMutation.kind === 'delete-subscriber'
                      ? 'Delete Row'
                      : 'Confirm & Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
