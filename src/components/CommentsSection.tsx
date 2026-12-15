import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Check, CheckCircle2, Copy, CornerDownRight, Lock, LogOut, Mail, Send, X } from 'lucide-react';
import { formatDisplayDate } from '../utils/hugoMarkdown';
import {
  APPS_SCRIPT_SNIPPET,
  ArticleComment,
  fetchArticleComments,
  isGoogleAppsScriptUrl,
  LAST_SUBSCRIBED_STORAGE_KEY,
  loadMemberSession,
  loadSavedWebhookUrl,
  MemberSession,
  memberLoginWithPasscode,
  postMemberComment,
  saveMemberSession,
  signOutMemberSession,
} from '../utils/sheetsWebhook';

interface CommentsSectionProps {
  slug: string;
  authorMode?: boolean;
  onJumpToNewsletter?: () => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_COMMENT_WORDS = 300;
const MAX_COMMENT_CHARS = 3000;

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export function CommentsSection({
  slug,
  authorMode = false,
  onJumpToNewsletter,
}: CommentsSectionProps) {
  const webhookUrl = loadSavedWebhookUrl();
  const supportsComments = isGoogleAppsScriptUrl(webhookUrl);

  const [comments, setComments] = useState<ArticleComment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [needsUpgrade, setNeedsUpgrade] = useState(false);
  const [session, setSession] = useState<MemberSession | null>(() => loadMemberSession());

  const [email, setEmail] = useState(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(LAST_SUBSCRIBED_STORAGE_KEY) || 'null');
      return saved && typeof saved.email === 'string' ? saved.email : '';
    } catch {
      return '';
    }
  });
  const [passcode, setPasscode] = useState('');

  const [authorName, setAuthorName] = useState(() => loadMemberSession()?.name || '');
  const [commentBody, setCommentBody] = useState('');
  const [replyTarget, setReplyTarget] = useState<{
    id: string;
    authorName: string;
    excerpt: string;
  } | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [showSubscribeShortcut, setShowSubscribeShortcut] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const composerRef = useRef<HTMLFormElement | null>(null);
  const bodyTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const loadComments = useCallback(async () => {
    if (!supportsComments || !slug) return;
    setIsLoading(true);
    try {
      const res = await fetchArticleComments(webhookUrl, slug);
      setNeedsUpgrade(res.mode !== 'comments-v2');
      setComments(res.comments);
    } catch {
      // Non-fatal offline state
    } finally {
      setIsLoading(false);
    }
  }, [slug, supportsComments, webhookUrl]);

  useEffect(() => {
    void loadComments();
  }, [loadComments]);

  useEffect(() => {
    const handleSubscribed = (ev: Event) => {
      const detail = (
        ev as CustomEvent<{
          email?: string;
          name?: string;
          token?: string;
          memberCode?: string;
          emailHint?: string;
          expiresAt?: string;
        }>
      ).detail;
      if (!detail) return;
      if (detail.email) setEmail(detail.email);
      setShowSubscribeShortcut(false);
      setErrorMsg(null);
      if (detail.token) {
        const nextSession: MemberSession = {
          token: detail.token,
          name: detail.name || '',
          emailHint: detail.emailHint || detail.email || '',
          expiresAt: detail.expiresAt,
          memberCode: detail.memberCode,
        };
        saveMemberSession(nextSession);
        setSession(nextSession);
        if (nextSession.name) setAuthorName(nextSession.name);
        setSuccessMsg(
          detail.memberCode
            ? `Subscribed & unlocked! Save your Member Passcode (${detail.memberCode}) for signing in on other devices.`
            : 'Subscribed & unlocked! You can post comments below.'
        );
      } else if (detail.email) {
        setSuccessMsg(
          'Already subscribed! Enter your email and Member Passcode below to unlock commenting.'
        );
      }
    };
    window.addEventListener('tj:subscribed', handleSubscribed);
    return () => window.removeEventListener('tj:subscribed', handleSubscribed);
  }, []);

  if (!supportsComments) {
    return null;
  }

  const handleMemberLogin = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setShowSubscribeShortcut(false);

    const normalized = email.trim().toLowerCase();
    const cleanPass = passcode.trim();
    if (!EMAIL_PATTERN.test(normalized)) {
      setErrorMsg('Please enter your subscribed email address.');
      return;
    }
    if (cleanPass.length < 4) {
      setErrorMsg(
        'Enter your Member Passcode (or choose a new 4+ character passcode if this is your first comment).'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await memberLoginWithPasscode(webhookUrl, normalized, cleanPass);
      if (!res.ok || !res.token) {
        setErrorMsg(res.message || 'Could not verify membership.');
        if (res.code === 'NOT_SUBSCRIBED') {
          setShowSubscribeShortcut(true);
        }
        return;
      }
      const nextSession: MemberSession = {
        token: res.token,
        name: res.name || '',
        emailHint: res.emailHint || normalized,
        expiresAt: res.expiresAt,
        memberCode: res.createdPasscode ? cleanPass : undefined,
      };
      saveMemberSession(nextSession);
      setSession(nextSession);
      if (!authorName && nextSession.name) {
        setAuthorName(nextSession.name);
      }
      setPasscode('');
      setSuccessMsg(res.message || 'Membership verified. You can now post comments.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to reach Google Apps Script right now.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePostComment = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setShowSubscribeShortcut(false);

    if (!session?.token) {
      setErrorMsg('Please sign in with your subscribed email and Member Passcode.');
      return;
    }

    const trimmedBody = commentBody.trim();
    if (trimmedBody.length < 2) {
      setErrorMsg('Write a comment before submitting.');
      return;
    }
    if (countWords(trimmedBody) > MAX_COMMENT_WORDS) {
      setErrorMsg(`Comments are limited to ${MAX_COMMENT_WORDS} words.`);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await postMemberComment(webhookUrl, {
        slug,
        token: session.token,
        name: authorName.trim(),
        body: trimmedBody,
        parentId: replyTarget?.id || '',
      });

      if (!res.ok) {
        if (res.code === 'UNAUTHORIZED' || res.code === 'NOT_SUBSCRIBED') {
          saveMemberSession(null);
          setSession(null);
          if (res.code === 'NOT_SUBSCRIBED') setShowSubscribeShortcut(true);
        }
        setErrorMsg(res.message || 'Could not publish comment.');
        return;
      }

      if (authorName.trim() && authorName.trim() !== session.name) {
        const updated = { ...session, name: authorName.trim() };
        saveMemberSession(updated);
        setSession(updated);
      }

      const wasReply = Boolean(replyTarget);
      setCommentBody('');
      setReplyTarget(null);
      if (res.approved && res.comment) {
        setComments((prev) => [...prev, res.comment!]);
        setSuccessMsg(wasReply ? 'Reply published.' : 'Comment published.');
      } else {
        setSuccessMsg(res.message || 'Comment submitted for editorial moderation.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to post comment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMemberSignOut = async () => {
    const token = session?.token || '';
    saveMemberSession(null);
    setSession(null);
    setSuccessMsg('Signed out of member session.');
    setErrorMsg(null);
    if (token) {
      await signOutMemberSession(webhookUrl, token);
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

  const jumpToNewsletterWithEmail = () => {
    const clean = email.trim().toLowerCase();
    if (EMAIL_PATTERN.test(clean)) {
      try {
        window.dispatchEvent(
          new CustomEvent('tj:prefill-newsletter', { detail: { email: clean } })
        );
      } catch {
        // Ignore custom event errors
      }
    }
    onJumpToNewsletter?.();
  };

  const handleStartReply = (item: ArticleComment) => {
    const clean = item.body.replace(/\s+/g, ' ').trim();
    const excerpt = clean.length > 60 ? `${clean.slice(0, 60)}...` : clean;
    setReplyTarget({
      id: item.id,
      authorName: item.authorName || 'Subscriber',
      excerpt,
    });
    setErrorMsg(null);
    if (session?.token) {
      setSuccessMsg(null);
      composerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      window.setTimeout(() => bodyTextareaRef.current?.focus(), 120);
    } else {
      setSuccessMsg(
        `Unlock your subscriber session above to post your reply to ${item.authorName || 'Subscriber'}.`
      );
      sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const commentById = new Map<string, ArticleComment>();
  comments.forEach((c) => {
    if (c.id) commentById.set(c.id, c);
  });
  const childrenByParent = new Map<string, ArticleComment[]>();
  const rootComments: ArticleComment[] = [];
  comments.forEach((c) => {
    const pid = (c.parentId || '').trim();
    if (pid && commentById.has(pid) && pid !== c.id) {
      const bucket = childrenByParent.get(pid) || [];
      bucket.push(c);
      childrenByParent.set(pid, bucket);
    } else {
      rootComments.push(c);
    }
  });

  const renderThreadNode = (
    item: ArticleComment,
    parentAuthor: string | null,
    indexLabel: string | null,
    depth: number
  ) => {
    const replies = childrenByParent.get(item.id) || [];
    return (
      <div
        key={item.id}
        className={
          depth === 0
            ? 'border-b border-black/[0.08] dark:border-white/[0.10] last:border-b-0'
            : 'border-t border-black/[0.08] dark:border-white/[0.10]'
        }
      >
        <article className={depth === 0 ? 'py-4' : 'py-3.5'}>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-2">
            <strong className="text-sm font-bold text-[#0A0A0C] dark:text-[#F5F5F7]">
              {item.authorName || 'Subscriber'}
            </strong>
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#047857] dark:text-[#34D399]">
              Member
            </span>
            {parentAuthor && (
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#5C5E66] dark:text-[#93A6C6]">
                <CornerDownRight className="w-3 h-3" />
                <span>@{parentAuthor}</span>
              </span>
            )}
            <time
              dateTime={item.createdAt}
              className="font-mono text-[11px] text-[#5C5E66] dark:text-[#8E9099] tabular-nums"
            >
              {item.createdAt ? formatDisplayDate(item.createdAt.slice(0, 10)) : ''}
            </time>
            <span className="ml-auto inline-flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleStartReply(item)}
                className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#0052FF] dark:text-[#60A5FA] hover:underline underline-offset-4 cursor-pointer"
              >
                Reply
              </button>
              {indexLabel && (
                <span className="font-mono text-[11px] text-[#5C5E66] dark:text-[#8E9099] tabular-nums">
                  {indexLabel}
                </span>
              )}
            </span>
          </div>
          <p className="font-serif text-[15px] leading-[1.62] text-[#2C2D33] dark:text-[#D4DFEE] whitespace-pre-wrap break-words">
            {item.body}
          </p>
        </article>

        {replies.length > 0 && (
          <div
            className={
              depth < 3
                ? 'ml-4 sm:ml-6 pl-4 sm:pl-5 border-l-2 border-black/[0.12] dark:border-white/[0.14]'
                : ''
            }
          >
            {replies.map((child) =>
              renderThreadNode(child, item.authorName || 'Subscriber', null, depth + 1)
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <section
      ref={sectionRef}
      id="comments"
      aria-labelledby="comments-heading"
      className="scroll-mt-24 mt-14 pt-8 border-t-2 border-[#0A0A0C] dark:border-white/80 print:hidden kestrel-no-print"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
        <h2
          id="comments-heading"
          className="text-xs font-mono font-semibold uppercase tracking-[0.1em] text-[#0A0A0C] dark:text-[#F5F5F7]"
        >
          Member Discussion
        </h2>
        <span className="text-xs font-mono text-[#5C5E66] dark:text-[#8E9099] tabular-nums">
          {isLoading
            ? 'Loading discussion...'
            : needsUpgrade
              ? 'Update Pending'
              : comments.length === 1
                ? '1 Member Comment'
                : `${comments.length} Member Comments`}
        </span>
      </div>

      <div className="rounded-[2px] border border-black/[0.14] dark:border-white/[0.16] border-t-2 border-t-[#0052FF] dark:border-t-[#3B82F6] bg-[#F4F6FA] dark:bg-[#0D1B33] p-5 mb-6">
        {needsUpgrade && (
          <div className="mb-4 p-3.5 rounded-[2px] border border-black/[0.12] dark:border-white/[0.14] border-l-[3px] border-l-[#0052FF] dark:border-l-[#3B82F6] bg-white dark:bg-[#071122] text-xs leading-relaxed text-[#2C2D33] dark:text-[#D4DFEE] space-y-2">
            <div>
              <strong>Apps Script update needed:</strong> Paste the zero-MailApp{' '}
              <code className="font-mono">google-apps-script/Code.gs</code> into Apps Script and
              deploy a <strong>New version</strong> to switch to instant Member Passcode
              commenting (no email sending permission required).
            </div>
            {authorMode && (
              <div>
                <button
                  type="button"
                  onClick={() => void handleCopyScript()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[2px] border border-[#0052FF]/30 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] dark:border-white/[0.16] dark:bg-[#0D1B33] dark:text-[#60A5FA] cursor-pointer"
                >
                  {copiedScript ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedScript ? 'Copied Updated Code.gs' : 'Copy Updated Code.gs'}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {!session ? (
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-[#047857] dark:text-[#34D399]">
                <Lock className="w-3 h-3" />
                <span>Subscribers Only</span>
              </span>
              <span className="text-xs sm:text-[13px] text-[#2C2D33] dark:text-[#D4DFEE]">
                Sign in with your subscribed email and Member Passcode (existing subscribers can enter a new 4+ character passcode to activate).
              </span>
            </div>

            <form
              onSubmit={(e) => void handleMemberLogin(e)}
              className="flex flex-col sm:flex-row sm:items-end gap-2.5"
              noValidate
            >
              <div className="flex-1 flex flex-col gap-1">
                <label
                  htmlFor="tj-react-member-email"
                  className="text-[11px] font-mono font-semibold uppercase tracking-[0.08em] text-[#5C5E66] dark:text-[#93A6C6]"
                >
                  Subscribed Email
                </label>
                <input
                  id="tj-react-member-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="engineer@company.com"
                  autoComplete="email"
                  className="w-full min-h-[44px] px-3 rounded-[2px] border border-black/[0.18] dark:border-white/[0.18] bg-white dark:bg-[#071122] text-sm text-[#0A0A0C] dark:text-[#F3F6FC] placeholder:text-[#8E9099] focus:outline-none focus:border-[#0052FF] dark:focus:border-[#3B82F6]"
                />
              </div>
              <div className="w-full sm:max-w-[210px] flex flex-col gap-1">
                <label
                  htmlFor="tj-react-member-passcode"
                  className="text-[11px] font-mono font-semibold uppercase tracking-[0.08em] text-[#5C5E66] dark:text-[#93A6C6]"
                >
                  Member Passcode
                </label>
                <input
                  id="tj-react-member-passcode"
                  type="text"
                  required
                  minLength={4}
                  maxLength={64}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="TJ-XXXX or pick new"
                  autoComplete="current-password"
                  className="w-full min-h-[44px] px-3 rounded-[2px] border border-black/[0.18] dark:border-white/[0.18] bg-white dark:bg-[#071122] text-sm text-[#0A0A0C] dark:text-[#F3F6FC] placeholder:text-[#8E9099] focus:outline-none focus:border-[#0052FF] dark:focus:border-[#3B82F6]"
                />
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="min-h-[44px] px-4 rounded-[2px] bg-[#047857] hover:bg-[#065F46] text-white dark:bg-[#10B981] dark:hover:bg-[#34D399] dark:text-[#052E16] text-xs sm:text-[13px] font-bold transition-colors disabled:opacity-60 cursor-pointer shrink-0"
              >
                {isSubmitting ? 'Checking...' : 'Unlock Commenting'}
              </button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C5E66] dark:text-[#93A6C6]">
              <span>New reader? Subscribe below to unlock commenting instantly.</span>
              {onJumpToNewsletter && (
                <button
                  type="button"
                  onClick={jumpToNewsletterWithEmail}
                  className="font-semibold text-[#0052FF] dark:text-[#60A5FA] underline underline-offset-4 cursor-pointer"
                >
                  Subscribe to Field Dispatch &darr;
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-black/[0.10] dark:border-white/[0.12]">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#047857] dark:text-[#34D399] border-b-2 border-[#047857] dark:border-[#34D399] pb-0.5">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Verified Member</span>
                </span>
                <span className="font-semibold text-[#0A0A0C] dark:text-[#F3F6FC]">
                  {session.name ? `${session.name} ` : ''}
                  {session.emailHint ? `(${session.emailHint})` : ''}
                </span>
                {session.memberCode && (
                  <span className="font-mono text-[11px] text-[#0052FF] dark:text-[#60A5FA] border-b border-[#0052FF] dark:border-[#60A5FA]">
                    Passcode: {session.memberCode}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => void handleMemberSignOut()}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#5C5E66] dark:text-[#93A6C6] hover:text-[#DC2626] dark:hover:text-[#F87171] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>

            {replyTarget && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-[2px] border border-black/[0.12] dark:border-white/[0.14] border-l-[3px] border-l-[#0052FF] dark:border-l-[#3B82F6] bg-white dark:bg-[#071122] text-xs text-[#0A0A0C] dark:text-[#F3F6FC]">
                <span>
                  Replying to <strong>{replyTarget.authorName}</strong>
                  {replyTarget.excerpt ? ` — "${replyTarget.excerpt}"` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => setReplyTarget(null)}
                  className="inline-flex items-center gap-1 font-semibold text-[#5C5E66] dark:text-[#93A6C6] hover:text-[#DC2626] dark:hover:text-[#F87171] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Cancel</span>
                </button>
              </div>
            )}

            <form
              ref={composerRef}
              onSubmit={(e) => void handlePostComment(e)}
              className="space-y-3"
              noValidate
            >
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="tj-react-comment-author"
                  className="text-[11px] font-mono font-semibold uppercase tracking-[0.08em] text-[#5C5E66] dark:text-[#93A6C6]"
                >
                  Display Name
                </label>
                <input
                  id="tj-react-comment-author"
                  type="text"
                  maxLength={80}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Your name or handle"
                  className="w-full min-h-[44px] px-3 rounded-[2px] border border-black/[0.18] dark:border-white/[0.18] bg-white dark:bg-[#071122] text-sm text-[#0A0A0C] dark:text-[#F3F6FC] focus:outline-none focus:border-[#0052FF] dark:focus:border-[#3B82F6]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="tj-react-comment-body"
                  className="text-[11px] font-mono font-semibold uppercase tracking-[0.08em] text-[#5C5E66] dark:text-[#93A6C6]"
                >
                  Technical Note or Comment
                </label>
                <textarea
                  ref={bodyTextareaRef}
                  id="tj-react-comment-body"
                  rows={4}
                  maxLength={MAX_COMMENT_CHARS}
                  required
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="Share reproduction notes, kernel observations, or engineering feedback..."
                  className="w-full min-h-[108px] p-3 rounded-[2px] border border-black/[0.18] dark:border-white/[0.18] bg-white dark:bg-[#071122] text-sm leading-relaxed text-[#0A0A0C] dark:text-[#F3F6FC] focus:outline-none focus:border-[#0052FF] dark:focus:border-[#3B82F6]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    countWords(commentBody) > MAX_COMMENT_WORDS
                      ? 'text-[#DC2626] dark:text-[#F87171] font-semibold'
                      : 'text-[#5C5E66] dark:text-[#93A6C6]'
                  }`}
                >
                  {countWords(commentBody)} / {MAX_COMMENT_WORDS} words · Plain text
                </span>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-[2px] bg-[#047857] hover:bg-[#065F46] text-white dark:bg-[#10B981] dark:hover:bg-[#34D399] dark:text-[#052E16] text-xs sm:text-[13px] font-bold transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {isSubmitting ? 'Posting...' : replyTarget ? 'Post Reply' : 'Post Comment'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        )}

        {(errorMsg || successMsg) && (
          <div
            role={errorMsg ? 'alert' : 'status'}
            className={`mt-3.5 px-3 py-2.5 rounded-[2px] border text-xs leading-relaxed ${
              errorMsg
                ? 'border-[#DC2626] bg-[#DC2626]/10 text-[#0A0A0C] dark:text-[#F3F6FC]'
                : 'border-[#047857] dark:border-[#10B981] bg-[#047857]/10 text-[#0A0A0C] dark:text-[#F3F6FC]'
            }`}
          >
            {errorMsg || successMsg}
          </div>
        )}

        {showSubscribeShortcut && onJumpToNewsletter && (
          <div className="mt-2.5">
            <button
              type="button"
              onClick={jumpToNewsletterWithEmail}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-[2px] border border-black/[0.18] dark:border-white/[0.18] bg-white dark:bg-[#071122] text-xs font-semibold text-[#0052FF] dark:text-[#60A5FA] hover:border-[#0052FF] cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Join Field Dispatch Below &darr;</span>
            </button>
          </div>
        )}
      </div>

      {comments.length === 0 ? (
        <p className="py-4 text-sm text-[#5C5E66] dark:text-[#8E9099]">
          No member notes yet on this monograph. Subscribers can unlock commenting above.
        </p>
      ) : (
        <div>
          {rootComments.map((rootItem, idx) =>
            renderThreadNode(rootItem, null, `#${idx + 1}`, 0)
          )}
        </div>
      )}
    </section>
  );
}
