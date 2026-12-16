import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  CornerDownRight,
  CornerUpLeft,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Send,
  Trash2,
} from 'lucide-react';
import { formatDisplayDate } from '../utils/hugoMarkdown';
import {
  APPS_SCRIPT_SNIPPET,
  ArticleComment,
  changeMemberPasscode,
  EXTRA_COMMENT_EMOJIS,
  fetchArticleComments,
  isGoogleAppsScriptUrl,
  LAST_SUBSCRIBED_STORAGE_KEY,
  loadMemberSession,
  loadSavedWebhookUrl,
  MemberSession,
  memberLoginWithPasscode,
  postMemberComment,
  reactToComment,
  removeMemberAccount,
  resetMemberAccount,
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
const AVATAR_PALETTE = [
  '#0052FF',
  '#4338CA',
  '#0F766E',
  '#047857',
  '#6D28D9',
  '#1D4ED8',
  '#334155',
];

function getAuthorInitials(name: string): string {
  const clean = (name || 'Subscriber').trim();
  if (!clean) return 'S';
  const parts = clean.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

function getAvatarColor(name: string): string {
  const str = name || 'Subscriber';
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
}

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

  // Account management & reset state
  const [showResetPanel, setShowResetPanel] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetPasscode, setResetPasscode] = useState('');
  const [showChangeTokenPanel, setShowChangeTokenPanel] = useState(false);
  const [newTokenDraft, setNewTokenDraft] = useState('');
  const [showRemovePanel, setShowRemovePanel] = useState(false);

  const [authorName, setAuthorName] = useState(() => loadMemberSession()?.name || '');
  const [commentBody, setCommentBody] = useState('');
  const [activeInlineReplyId, setActiveInlineReplyId] = useState<string | null>(null);
  const [inlineDrafts, setInlineDrafts] = useState<Record<string, string>>({});
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [inlineSubmitting, setInlineSubmitting] = useState(false);
  const [inlineUnlockEmail, setInlineUnlockEmail] = useState(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(LAST_SUBSCRIBED_STORAGE_KEY) || 'null');
      return saved && typeof saved.email === 'string' ? saved.email : '';
    } catch {
      return '';
    }
  });
  const [inlineUnlockCode, setInlineUnlockCode] = useState('');
  const [openEmojiTrayId, setOpenEmojiTrayId] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [showSubscribeShortcut, setShowSubscribeShortcut] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  const inlineTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const inlineEmailRef = useRef<HTMLInputElement | null>(null);

  const loadComments = useCallback(async () => {
    if (!supportsComments || !slug) return;
    setIsLoading(true);
    try {
      const res = await fetchArticleComments(webhookUrl, slug);
      setNeedsUpgrade(res.mode !== 'comments-v3');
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
            ? `Subscribed & unlocked! Save your Unlock Token (${detail.memberCode}) for signing in on other devices.`
            : 'Subscribed & unlocked! You can post comments below.'
        );
      } else if (detail.email) {
        setSuccessMsg(
          'Already subscribed! Enter your email and Unlock Token below to unlock commenting.'
        );
      }
    };
    window.addEventListener('tj:subscribed', handleSubscribed);
    return () => window.removeEventListener('tj:subscribed', handleSubscribed);
  }, []);

  const isSignedIn = Boolean(session?.token);
  useEffect(() => {
    if (!activeInlineReplyId) return;
    const target = isSignedIn ? inlineTextareaRef.current : inlineEmailRef.current;
    if (target) {
      const sx = window.scrollX;
      const sy = window.scrollY;
      try {
        target.focus({ preventScroll: true });
      } catch {
        target.focus();
      }
      if (Math.abs(window.scrollY - sy) > 1 || Math.abs(window.scrollX - sx) > 1) {
        window.scrollTo(sx, sy);
      }
    }
  }, [activeInlineReplyId, isSignedIn]);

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
        'Enter your Unlock Token (or choose a new 4+ character token if this is your first comment).'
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
      setShowResetPanel(false);
      setSuccessMsg(res.message || 'Membership verified. You can now post comments.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to reach Google Apps Script right now.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetAccount = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setShowSubscribeShortcut(false);

    const normalized = resetEmail.trim().toLowerCase();
    const cleanNew = resetPasscode.trim();
    if (!EMAIL_PATTERN.test(normalized)) {
      setErrorMsg('Enter your subscribed email address to reset your account.');
      return;
    }
    if (cleanNew.length < 4) {
      setErrorMsg('Choose a new unlock token of at least 4 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await resetMemberAccount(webhookUrl, normalized, cleanNew);
      if (!res.ok || !res.token) {
        setErrorMsg(res.message || 'Could not reset comment account.');
        if (res.code === 'NOT_SUBSCRIBED') setShowSubscribeShortcut(true);
        return;
      }
      const nextSession: MemberSession = {
        token: res.token,
        name: res.name || '',
        emailHint: res.emailHint || normalized,
        expiresAt: res.expiresAt,
        memberCode: res.memberCode || cleanNew,
      };
      saveMemberSession(nextSession);
      setSession(nextSession);
      if (nextSession.name) setAuthorName(nextSession.name);
      setResetPasscode('');
      setShowResetPanel(false);
      setSuccessMsg(res.message || 'Comment account reset & unlocked.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reset comment account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChangeToken = async (e: FormEvent) => {
    e.preventDefault();
    if (!session?.token) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanNew = newTokenDraft.trim();
    if (cleanNew.length < 4) {
      setErrorMsg('New unlock token must be at least 4 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await changeMemberPasscode(webhookUrl, session.token, cleanNew);
      if (!res.ok) {
        if (res.code === 'UNAUTHORIZED') {
          saveMemberSession(null);
          setSession(null);
        }
        setErrorMsg(res.message || 'Could not update unlock token.');
        return;
      }
      const updatedSession: MemberSession = {
        ...session,
        memberCode: res.memberCode || cleanNew,
      };
      saveMemberSession(updatedSession);
      setSession(updatedSession);
      setNewTokenDraft('');
      setShowChangeTokenPanel(false);
      setSuccessMsg(res.message || 'Unlock token updated.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update unlock token.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmRemoveAccount = async () => {
    if (!session?.token) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSubmitting(true);
    try {
      const res = await removeMemberAccount(webhookUrl, session.token);
      if (!res.ok) {
        setErrorMsg(res.message || 'Could not remove email account.');
        return;
      }
      saveMemberSession(null);
      try {
        sessionStorage.removeItem(LAST_SUBSCRIBED_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      setSession(null);
      setEmail('');
      setAuthorName('');
      setActiveInlineReplyId(null);
      setInlineError(null);
      setShowRemovePanel(false);
      setShowChangeTokenPanel(false);
      setSuccessMsg(res.message || 'Your email account has been removed.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to remove email account.');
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
      setErrorMsg('Please sign in with your subscribed email and Unlock Token.');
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
        parentId: '',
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

      setCommentBody('');
      if (res.approved && res.comment) {
        setComments((prev) => [...prev, res.comment!]);
        setSuccessMsg('Comment published.');
      } else {
        setSuccessMsg(res.message || 'Comment submitted for editorial moderation.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to post comment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReact = async (item: ArticleComment, emoji: string) => {
    setOpenEmojiTrayId(null);
    // Optimistic update
    setComments((prev) =>
      prev.map((c) => {
        if (c.id !== item.id) return c;
        const nextCounts = { ...(c.reactions || {}) };
        const nextMine = [...(c.myReactions || [])];
        const idx = nextMine.indexOf(emoji);
        const opposite = emoji === '👍' ? '👎' : emoji === '👎' ? '👍' : '';
        if (idx !== -1) {
          nextMine.splice(idx, 1);
          nextCounts[emoji] = Math.max(0, (nextCounts[emoji] || 1) - 1);
        } else {
          nextMine.push(emoji);
          nextCounts[emoji] = (nextCounts[emoji] || 0) + 1;
          if (opposite) {
            const oppIdx = nextMine.indexOf(opposite);
            if (oppIdx !== -1) {
              nextMine.splice(oppIdx, 1);
              nextCounts[opposite] = Math.max(0, (nextCounts[opposite] || 1) - 1);
            }
          }
        }
        return { ...c, reactions: nextCounts, myReactions: nextMine };
      })
    );

    try {
      const res = await reactToComment(webhookUrl, {
        slug,
        commentId: item.id,
        emoji,
        token: session?.token,
      });
      if (res.ok) {
        setComments((prev) =>
          prev.map((c) =>
            c.id === item.id
              ? {
                  ...c,
                  reactions: res.reactions || {},
                  myReactions: res.myReactions || [],
                }
              : c
          )
        );
      }
    } catch {
      // Keep optimistic state on transient network errors
    }
  };

  const handleMemberSignOut = async () => {
    const token = session?.token || '';
    saveMemberSession(null);
    setSession(null);
    setShowChangeTokenPanel(false);
    setShowRemovePanel(false);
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

  const jumpToNewsletterWithEmail = (explicitEmail?: string) => {
    const clean = (explicitEmail || email).trim().toLowerCase();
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
    setInlineError(null);
    setActiveInlineReplyId((prev) => {
      const next = prev === item.id ? null : item.id;
      if (next && !inlineUnlockEmail && email) {
        setInlineUnlockEmail(email);
      }
      return next;
    });
  };

  const handleInlineUnlock = async (e: FormEvent) => {
    e.preventDefault();
    setInlineError(null);
    const normalized = (inlineUnlockEmail || email).trim().toLowerCase();
    const cleanPass = inlineUnlockCode.trim();
    if (!EMAIL_PATTERN.test(normalized)) {
      setInlineError('Please enter your subscribed email address.');
      return;
    }
    if (cleanPass.length < 4) {
      setInlineError('Enter your 4+ character Unlock Token.');
      return;
    }

    setInlineSubmitting(true);
    try {
      const res = await memberLoginWithPasscode(webhookUrl, normalized, cleanPass);
      if (!res.ok || !res.token) {
        setInlineError(res.message || 'Could not verify membership.');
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
      setEmail(normalized);
      if (!authorName && nextSession.name) {
        setAuthorName(nextSession.name);
      }
      setInlineUnlockCode('');
      setPasscode('');
    } catch (err) {
      setInlineError(
        err instanceof Error ? err.message : 'Unable to verify membership right now.'
      );
    } finally {
      setInlineSubmitting(false);
    }
  };

  const handlePostInlineReply = async (e: FormEvent, parentItem: ArticleComment) => {
    e.preventDefault();
    setInlineError(null);
    if (!session?.token) return;

    const draft = (inlineDrafts[parentItem.id] || '').trim();
    if (draft.length < 2) {
      setInlineError('Write a reply before submitting.');
      return;
    }
    if (countWords(draft) > MAX_COMMENT_WORDS) {
      setInlineError(`Replies are limited to ${MAX_COMMENT_WORDS} words.`);
      return;
    }

    setInlineSubmitting(true);
    try {
      const res = await postMemberComment(webhookUrl, {
        slug,
        token: session.token,
        name: authorName.trim(),
        body: draft,
        parentId: parentItem.id,
      });

      if (!res.ok) {
        if (res.code === 'UNAUTHORIZED' || res.code === 'NOT_SUBSCRIBED') {
          saveMemberSession(null);
          setSession(null);
        }
        setInlineError(res.message || 'Could not publish reply.');
        return;
      }

      if (authorName.trim() && authorName.trim() !== session.name) {
        const updated = { ...session, name: authorName.trim() };
        saveMemberSession(updated);
        setSession(updated);
      }

      setInlineDrafts((prev) => {
        const next = { ...prev };
        delete next[parentItem.id];
        return next;
      });
      setActiveInlineReplyId(null);

      if (res.approved && res.comment) {
        const nextComment: ArticleComment = !res.comment.parentId
          ? { ...res.comment, parentId: parentItem.id }
          : res.comment;
        setComments((prev) => [...prev, nextComment]);
      }
    } catch (err) {
      setInlineError(err instanceof Error ? err.message : 'Failed to submit reply.');
    } finally {
      setInlineSubmitting(false);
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

  const renderReactionsBar = (item: ArticleComment) => {
    const counts = item.reactions || {};
    const mine = item.myReactions || [];
    const activeExtras = EXTRA_COMMENT_EMOJIS.filter(
      (em) => (counts[em] || 0) > 0 || mine.includes(em)
    );

    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {(['👍', '👎'] as const).map((emoji) => {
          const active = mine.includes(emoji);
          const count = counts[emoji] || 0;
          const isDislike = emoji === '👎';
          return (
            <button
              key={emoji}
              type="button"
              onClick={() => void handleReact(item, emoji)}
              aria-pressed={active}
              aria-label={isDislike ? 'Dislike comment' : 'Like comment'}
              className={`inline-flex items-center gap-1.5 min-h-[30px] px-2.5 py-0.5 rounded-full border text-xs font-medium tabular-nums cursor-pointer transition-all active:scale-95 ${
                active
                  ? isDislike
                    ? 'border-[#DC2626]/45 bg-[#DC2626]/10 text-[#DC2626] dark:border-[#F87171]/55 dark:bg-[#F87171]/15 dark:text-[#FCA5A5] font-bold'
                    : 'border-[#0052FF]/45 bg-[#0052FF]/10 text-[#0052FF] dark:border-[#60A5FA]/55 dark:bg-[#3B82F6]/20 dark:text-[#93C5FD] font-bold'
                  : 'border-slate-900/[0.10] dark:border-slate-400/[0.18] bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400 hover:border-[#0052FF] hover:text-[#0A0A0C] dark:hover:text-[#F3F6FC] hover:bg-[#0052FF]/[0.06]'
              }`}
            >
              <span>{emoji}</span>
              <span>{count}</span>
            </button>
          );
        })}

        {activeExtras.map((emoji) => {
          const active = mine.includes(emoji);
          const count = counts[emoji] || 0;
          return (
            <button
              key={emoji}
              type="button"
              onClick={() => void handleReact(item, emoji)}
              aria-pressed={active}
              className={`inline-flex items-center gap-1.5 min-h-[30px] px-2.5 py-0.5 rounded-full border text-xs font-medium tabular-nums cursor-pointer transition-all active:scale-95 ${
                active
                  ? 'border-[#0052FF]/45 bg-[#0052FF]/10 text-[#0052FF] dark:border-[#60A5FA]/55 dark:bg-[#3B82F6]/20 dark:text-[#93C5FD] font-bold'
                  : 'border-slate-900/[0.10] dark:border-slate-400/[0.18] bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400 hover:border-[#0052FF] hover:text-[#0A0A0C] dark:hover:text-[#F3F6FC] hover:bg-[#0052FF]/[0.06]'
              }`}
            >
              <span>{emoji}</span>
              <span>{count}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() =>
            setOpenEmojiTrayId((prev) => (prev === item.id ? null : item.id))
          }
          className="inline-flex items-center min-h-[30px] px-2.5 py-0.5 rounded-full border border-dashed border-slate-900/[0.18] dark:border-slate-400/[0.24] text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:border-[#0052FF] hover:text-[#0A0A0C] dark:hover:text-[#F3F6FC] hover:bg-[#0052FF]/[0.05] cursor-pointer transition-colors"
        >
          {openEmojiTrayId === item.id ? '×' : '+ Emoji'}
        </button>

        {openEmojiTrayId === item.id && (
          <div className="inline-flex flex-wrap items-center gap-1 px-1.5 py-0.5 rounded-full border border-slate-900/[0.10] dark:border-slate-400/[0.20] bg-white dark:bg-[#071122] shadow-sm">
            {EXTRA_COMMENT_EMOJIS.map((emoji) => {
              const active = mine.includes(emoji);
              return (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => void handleReact(item, emoji)}
                  className={`inline-flex items-center justify-center min-h-[28px] px-2 rounded-full border text-xs cursor-pointer transition-colors ${
                    active
                      ? 'border-[#0052FF] bg-[#0052FF]/10'
                      : 'border-transparent hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {emoji}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderThreadNode = (
    item: ArticleComment,
    parentAuthor: string | null,
    indexLabel: string | null,
    depth: number
  ) => {
    const replies = childrenByParent.get(item.id) || [];
    const isReply = depth > 0 || Boolean(parentAuthor);
    const authorLabel = item.authorName || 'Subscriber';
    const isInlineOpen = activeInlineReplyId === item.id;
    const inlineDraft = inlineDrafts[item.id] || '';
    const inlineWc = countWords(inlineDraft);

    return (
      <div key={item.id} className="flex flex-col gap-3">
        <article
          className={`flex items-start gap-3.5 transition-all duration-150 border ${
            isReply
              ? 'p-4 sm:px-4.5 rounded-[10px] border-indigo-600/[0.16] dark:border-indigo-400/[0.22] bg-[#F4F6FC] hover:bg-[#EEF2FB] hover:border-indigo-600/[0.28] dark:bg-[#12213D] dark:hover:bg-[#162747] dark:hover:border-indigo-400/[0.34]'
              : 'p-4.5 sm:px-5 rounded-[12px] border-slate-900/[0.10] dark:border-slate-400/[0.15] bg-white dark:bg-[#0B1528] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-slate-900/[0.18] hover:shadow-[0_4px_12px_rgba(15,23,42,0.05)] dark:hover:border-slate-400/[0.28]'
          }`}
        >
          <div
            aria-hidden="true"
            className={`rounded-full flex items-center justify-center shrink-0 font-display font-bold text-white select-none mt-0.5 ${
              isReply ? 'w-[30px] h-[30px] text-[11px]' : 'w-9 h-9 text-xs'
            }`}
            style={{ backgroundColor: getAvatarColor(authorLabel) }}
          >
            {getAuthorInitials(authorLabel)}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mb-1.5">
              <strong className="text-[14.5px] font-bold tracking-[-0.01em] text-[#0A0A0C] dark:text-[#F5F5F7]">
                {authorLabel}
              </strong>
              <span
                title="Verified Subscriber"
                className={`inline-flex items-center shrink-0 ${
                  isReply
                    ? 'text-[#4F46E5] dark:text-[#818CF8]'
                    : 'text-[#0052FF] dark:text-[#60A5FA]'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
              </span>
              <span aria-hidden="true" className="text-xs text-[#8E9099] opacity-60">
                ·
              </span>
              <time
                dateTime={item.createdAt}
                className="text-xs text-[#5C5E66] dark:text-[#94A3B8] tabular-nums"
              >
                {item.createdAt ? formatDisplayDate(item.createdAt.slice(0, 10)) : ''}
              </time>
              {indexLabel && (
                <span className="ml-auto font-mono text-[11px] text-[#5C5E66] dark:text-[#8E9099] opacity-75 tabular-nums">
                  {indexLabel}
                </span>
              )}
            </div>

            {parentAuthor && (
              <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#4338CA] dark:text-[#A5B4FC] mb-1.5">
                <CornerDownRight className="w-3 h-3" />
                <span>Replying to @{parentAuthor}</span>
              </div>
            )}

            <p className="font-sans text-[15px] leading-[1.62] text-[#2C2D33] dark:text-[#D4DFEE] whitespace-pre-wrap break-words">
              {item.body}
            </p>

            <div className="mt-3 pt-2.5 border-t border-slate-900/[0.06] dark:border-slate-400/[0.12] flex flex-wrap items-center justify-between gap-2">
              {renderReactionsBar(item)}
              <button
                type="button"
                aria-expanded={isInlineOpen}
                onClick={() => handleStartReply(item)}
                className={`inline-flex items-center gap-1.5 min-h-[30px] px-3 rounded-full border text-xs font-semibold transition-colors cursor-pointer ${
                  isInlineOpen
                    ? 'bg-[#4F46E5]/10 border-[#4F46E5]/30 text-[#4338CA] dark:bg-[#818CF8]/18 dark:border-[#818CF8]/40 dark:text-[#A5B4FC]'
                    : isReply
                      ? 'border-transparent text-[#5C5E66] dark:text-[#94A3B8] hover:bg-indigo-600/10 hover:border-indigo-600/20 hover:text-[#4338CA] dark:hover:text-[#A5B4FC]'
                      : 'border-transparent text-[#5C5E66] dark:text-[#94A3B8] hover:bg-[#0052FF]/10 hover:border-[#0052FF]/20 hover:text-[#0052FF] dark:hover:text-[#60A5FA]'
                }`}
              >
                <CornerUpLeft className="w-3.5 h-3.5" />
                <span>{isInlineOpen ? 'Close' : 'Reply'}</span>
              </button>
            </div>
          </div>
        </article>

        {isInlineOpen && (
          <div
            id={`inline-reply-${item.id}`}
            className={`rounded-[12px] border-[1.5px] border-indigo-600/35 dark:border-indigo-400/40 bg-white dark:bg-[#0B1528] shadow-[0_6px_20px_rgba(79,70,229,0.08)] dark:shadow-[0_8px_24px_rgba(2,6,23,0.45)] p-4 sm:px-4.5 flex flex-col gap-3 ${
              depth === 0 ? 'ml-4 sm:ml-8' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4338CA] dark:text-[#A5B4FC]">
                <CornerUpLeft className="w-3.5 h-3.5" />
                <span>Replying to @{authorLabel}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveInlineReplyId(null);
                  setInlineError(null);
                }}
                className="text-xs font-semibold text-[#5C5E66] dark:text-[#94A3B8] hover:text-[#DC2626] dark:hover:text-[#F87171] cursor-pointer"
              >
                Cancel
              </button>
            </div>

            {!session?.token ? (
              <div className="space-y-2.5">
                <p className="text-xs text-[#5C5E66] dark:text-[#94A3B8]">
                  Unlock with your subscribed email and Unlock Token to reply right here.
                </p>
                <form
                  onSubmit={(e) => void handleInlineUnlock(e)}
                  className="flex flex-col sm:flex-row sm:items-end gap-2.5"
                  noValidate
                >
                  <div className="flex-1 flex flex-col gap-1">
                    <label className="text-[11px] font-semibold text-[#2C2D33] dark:text-[#D4DFEE]">
                      Subscribed Email
                    </label>
                    <input
                      ref={inlineEmailRef}
                      type="email"
                      required
                      value={inlineUnlockEmail}
                      onChange={(e) => setInlineUnlockEmail(e.target.value)}
                      placeholder="engineer@company.com"
                      className="w-full min-h-[40px] px-3 rounded-[8px] border border-slate-900/[0.14] dark:border-slate-400/[0.22] bg-white dark:bg-[#071122] text-sm text-[#0A0A0C] dark:text-[#F3F6FC] placeholder:text-[#8E9099] focus:outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15"
                    />
                  </div>
                  <div className="w-full sm:max-w-[195px] flex flex-col gap-1">
                    <label className="text-[11px] font-semibold text-[#2C2D33] dark:text-[#D4DFEE]">
                      Unlock Token
                    </label>
                    <input
                      type="text"
                      required
                      minLength={4}
                      maxLength={64}
                      value={inlineUnlockCode}
                      onChange={(e) => setInlineUnlockCode(e.target.value)}
                      placeholder="TJ-XXXX or custom"
                      className="w-full min-h-[40px] px-3 rounded-[8px] border border-slate-900/[0.14] dark:border-slate-400/[0.22] bg-white dark:bg-[#071122] text-sm text-[#0A0A0C] dark:text-[#F3F6FC] placeholder:text-[#8E9099] focus:outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={inlineSubmitting}
                    className="min-h-[40px] px-4 rounded-[8px] bg-[#0052FF] hover:bg-[#0041CC] text-white dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] dark:text-white text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer shrink-0"
                  >
                    {inlineSubmitting ? 'Checking...' : 'Unlock & Reply'}
                  </button>
                </form>

                {inlineError && (
                  <div
                    role="alert"
                    className="px-3 py-2 rounded-[8px] border border-[#DC2626]/35 bg-[#DC2626]/10 text-xs text-[#0A0A0C] dark:text-[#F3F6FC]"
                  >
                    {inlineError}
                  </div>
                )}

                {onJumpToNewsletter && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C5E66] dark:text-[#93A6C6]">
                    <span>New reader or forgot token?</span>
                    <button
                      type="button"
                      onClick={() => jumpToNewsletterWithEmail(inlineUnlockEmail)}
                      className="font-semibold text-[#0052FF] dark:text-[#60A5FA] underline underline-offset-4 cursor-pointer"
                    >
                      Subscribe to Field Dispatch
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <form
                onSubmit={(e) => void handlePostInlineReply(e, item)}
                className="flex flex-col gap-2.5"
                noValidate
              >
                <div className="max-w-[280px]">
                  <input
                    type="text"
                    maxLength={80}
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="Your display name"
                    className="w-full min-h-[38px] px-3 rounded-[8px] border border-slate-900/[0.14] dark:border-slate-400/[0.22] bg-white dark:bg-[#071122] text-[13px] text-[#0A0A0C] dark:text-[#F3F6FC] placeholder:text-[#8E9099] focus:outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15"
                  />
                </div>
                <textarea
                  ref={inlineTextareaRef}
                  rows={3}
                  maxLength={MAX_COMMENT_CHARS}
                  required
                  value={inlineDraft}
                  onChange={(e) =>
                    setInlineDrafts((prev) => ({
                      ...prev,
                      [item.id]: e.target.value,
                    }))
                  }
                  placeholder={`Write your reply to @${authorLabel}...`}
                  className="w-full min-h-[82px] p-3 rounded-[8px] border border-slate-900/[0.14] dark:border-slate-400/[0.22] bg-white dark:bg-[#071122] text-sm leading-relaxed text-[#0A0A0C] dark:text-[#F3F6FC] placeholder:text-[#8E9099] focus:outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15"
                />
                {inlineError && (
                  <div
                    role="alert"
                    className="px-3 py-2 rounded-[8px] border border-[#DC2626]/35 bg-[#DC2626]/10 text-xs text-[#0A0A0C] dark:text-[#F3F6FC]"
                  >
                    {inlineError}
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      inlineWc > MAX_COMMENT_WORDS
                        ? 'text-[#DC2626] dark:text-[#F87171] font-semibold'
                        : 'text-[#5C5E66] dark:text-[#94A3B8]'
                    }`}
                  >
                    {inlineWc} / {MAX_COMMENT_WORDS} words
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveInlineReplyId(null);
                        setInlineError(null);
                      }}
                      className="min-h-[38px] px-3.5 rounded-[8px] border border-slate-900/[0.16] dark:border-slate-400/[0.22] bg-white hover:bg-[#F4F4F6] dark:bg-[#071122] dark:hover:bg-[#132645] text-xs font-semibold text-[#5C5E66] dark:text-[#94A3B8] hover:text-[#0A0A0C] dark:hover:text-[#F3F6FC] transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={inlineSubmitting}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-[8px] bg-[#0052FF] hover:bg-[#0041CC] text-white dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] dark:text-white text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{inlineSubmitting ? 'Posting...' : 'Post Reply'}</span>
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        )}

        {replies.length > 0 && (
          <div
            className={
              depth < 3
                ? 'ml-4 sm:ml-8 pl-4 sm:pl-5 border-l-2 border-indigo-600/25 dark:border-indigo-400/30 flex flex-col gap-2.5'
                : 'flex flex-col gap-2.5'
            }
          >
            {replies.map((child) =>
              renderThreadNode(child, authorLabel, null, depth + 1)
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <section
      id="comments"
      aria-labelledby="comments-heading"
      className="scroll-mt-24 mt-14 pt-8 border-t border-black/[0.14] dark:border-white/[0.14] print:hidden kestrel-no-print"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
        <h2
          id="comments-heading"
          className="font-display text-xl font-extrabold tracking-[-0.025em] text-[#0A0A0C] dark:text-[#F5F5F7]"
        >
          Member Discussion
        </h2>
        <span className="text-xs font-mono font-semibold text-[#5C5E66] dark:text-[#8E9099] tabular-nums">
          {isLoading
            ? 'Loading discussion...'
            : needsUpgrade
              ? 'Update Pending'
              : comments.length === 1
                ? '1 Member Comment'
                : `${comments.length} Member Comments`}
        </span>
      </div>

      <div className="rounded-[12px] border border-slate-900/[0.11] dark:border-slate-400/[0.16] bg-[#F8FAFC] dark:bg-[#0C182E] shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-5 sm:p-6 mb-7">
        {needsUpgrade && (
          <div className="mb-4 p-3.5 rounded-[8px] border border-[#0052FF]/22 dark:border-[#60A5FA]/24 bg-[#0052FF]/[0.05] dark:bg-[#3B82F6]/[0.08] text-xs leading-relaxed text-[#2C2D33] dark:text-[#D4DFEE] space-y-2">
            <div>
              <strong>Apps Script update needed:</strong> Paste the zero-MailApp{' '}
              <code className="font-mono">google-apps-script/Code.gs</code> into Apps Script and
              deploy a <strong>New version</strong> to enable instant Unlock Token commenting,
              reactions, and account controls.
            </div>
            {authorMode && (
              <div>
                <button
                  type="button"
                  onClick={() => void handleCopyScript()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl border border-[#0052FF]/30 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] dark:border-white/[0.16] dark:bg-[#0D1B33] dark:text-[#60A5FA] dark:hover:bg-[#132645] dark:hover:text-white transition-colors cursor-pointer"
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
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#0052FF] dark:text-[#60A5FA]">
                <Lock className="w-3 h-3" />
                <span>Subscribers Only</span>
              </span>
              <span className="text-xs sm:text-[13px] text-[#5C5E66] dark:text-[#94A3B8]">
                Sign in with your subscribed email and Unlock Token (existing subscribers can enter a new 4+ character token to activate).
              </span>
            </div>

            <form
              onSubmit={(e) => void handleMemberLogin(e)}
              className="flex flex-col sm:flex-row sm:items-end gap-2.5"
              noValidate
            >
              <div className="flex-1 flex flex-col gap-1.5">
                <label
                  htmlFor="tj-react-member-email"
                  className="text-xs font-semibold text-[#2C2D33] dark:text-[#D4DFEE]"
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
                  className="w-full min-h-[42px] px-3 rounded-[8px] border border-slate-900/[0.14] dark:border-slate-400/[0.22] bg-white dark:bg-[#071122] text-sm text-[#0A0A0C] dark:text-[#F3F6FC] placeholder:text-[#8E9099] focus:outline-none focus:border-[#0052FF] focus:ring-2 focus:ring-[#0052FF]/15 dark:focus:border-[#3B82F6]"
                />
              </div>
              <div className="w-full sm:max-w-[210px] flex flex-col gap-1.5">
                <label
                  htmlFor="tj-react-member-passcode"
                  className="text-xs font-semibold text-[#2C2D33] dark:text-[#D4DFEE]"
                >
                  Unlock Token
                </label>
                <input
                  id="tj-react-member-passcode"
                  type="text"
                  required
                  minLength={4}
                  maxLength={64}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="TJ-XXXX or custom"
                  autoComplete="current-password"
                  className="w-full min-h-[42px] px-3 rounded-[8px] border border-slate-900/[0.14] dark:border-slate-400/[0.22] bg-white dark:bg-[#071122] text-sm text-[#0A0A0C] dark:text-[#F3F6FC] placeholder:text-[#8E9099] focus:outline-none focus:border-[#0052FF] focus:ring-2 focus:ring-[#0052FF]/15 dark:focus:border-[#3B82F6]"
                />
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="min-h-[42px] px-4.5 rounded-[8px] bg-[#0052FF] hover:bg-[#0041CC] text-white dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] dark:text-white text-xs sm:text-[13px] font-semibold transition-colors disabled:opacity-60 cursor-pointer shrink-0"
              >
                {isSubmitting ? 'Checking...' : 'Unlock Commenting'}
              </button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C5E66] dark:text-[#93A6C6]">
              <span>Forgot token or new reader?</span>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    if (!resetEmail && email) setResetEmail(email);
                    setShowResetPanel((p) => !p);
                  }}
                  className="font-semibold text-[#0052FF] dark:text-[#60A5FA] underline underline-offset-4 cursor-pointer"
                >
                  Reset Forgot Token
                </button>
                {onJumpToNewsletter && (
                  <button
                    type="button"
                    onClick={() => jumpToNewsletterWithEmail()}
                    className="font-semibold text-[#0052FF] dark:text-[#60A5FA] underline underline-offset-4 cursor-pointer"
                  >
                    Subscribe to Field Dispatch
                  </button>
                )}
              </div>
            </div>

            {showResetPanel && (
              <div className="p-4 rounded-[10px] border border-slate-900/[0.12] dark:border-slate-400/[0.18] bg-white dark:bg-[#071122] space-y-2.5">
                <div className="text-xs font-bold text-[#0A0A0C] dark:text-[#F5F5F7]">
                  Reset Comment Account &amp; Unlock Token
                </div>
                <p className="text-xs text-[#5C5E66] dark:text-[#94A3B8]">
                  Enter your subscribed email and pick a new 4+ character unlock token. Old sessions will be invalidated and you will be unlocked right away.
                </p>
                <form
                  onSubmit={(e) => void handleResetAccount(e)}
                  className="flex flex-col sm:flex-row sm:items-end gap-2.5"
                  noValidate
                >
                  <div className="flex-1 flex flex-col gap-1.5">
                    <label
                      htmlFor="tj-react-reset-email"
                      className="text-xs font-semibold text-[#2C2D33] dark:text-[#D4DFEE]"
                    >
                      Subscribed Email
                    </label>
                    <input
                      id="tj-react-reset-email"
                      type="email"
                      required
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="engineer@company.com"
                      className="w-full min-h-[42px] px-3 rounded-[8px] border border-slate-900/[0.14] dark:border-slate-400/[0.22] bg-white dark:bg-[#0D1B33] text-sm text-[#0A0A0C] dark:text-[#F3F6FC]"
                    />
                  </div>
                  <div className="w-full sm:max-w-[210px] flex flex-col gap-1.5">
                    <label
                      htmlFor="tj-react-reset-passcode"
                      className="text-xs font-semibold text-[#2C2D33] dark:text-[#D4DFEE]"
                    >
                      New Unlock Token
                    </label>
                    <input
                      id="tj-react-reset-passcode"
                      type="text"
                      required
                      minLength={4}
                      maxLength={64}
                      value={resetPasscode}
                      onChange={(e) => setResetPasscode(e.target.value)}
                      placeholder="New 4+ char token"
                      className="w-full min-h-[42px] px-3 rounded-[8px] border border-slate-900/[0.14] dark:border-slate-400/[0.22] bg-white dark:bg-[#0D1B33] text-sm text-[#0A0A0C] dark:text-[#F3F6FC]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="min-h-[42px] px-4 rounded-[8px] bg-[#0052FF] hover:bg-[#0041CC] text-white dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] dark:text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
                  >
                    {isSubmitting ? 'Resetting...' : 'Reset & Unlock'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowResetPanel(false)}
                    className="min-h-[42px] px-2 text-xs font-semibold text-[#5C5E66] dark:text-[#94A3B8] hover:text-[#0A0A0C] dark:hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                </form>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3.5 border-b border-black/[0.08] dark:border-white/[0.10]">
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span
                  aria-hidden="true"
                  className="w-7 h-7 rounded-full flex items-center justify-center font-display text-[11px] font-bold text-white shrink-0"
                  style={{
                    backgroundColor: getAvatarColor(session.name || session.emailHint || 'Member'),
                  }}
                >
                  {getAuthorInitials(session.name || session.emailHint || 'Member')}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#047857] dark:text-[#34D399]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Verified Member</span>
                </span>
                <span className="font-semibold text-[#0A0A0C] dark:text-[#F3F6FC]">
                  {session.name ? `${session.name} ` : ''}
                  {session.emailHint ? `(${session.emailHint})` : ''}
                </span>
                {session.memberCode && (
                  <span className="font-mono text-[11px] font-semibold text-[#0052FF] dark:text-[#60A5FA]">
                    Token: {session.memberCode}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowRemovePanel(false);
                    setShowChangeTokenPanel((p) => !p);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0052FF] dark:text-[#60A5FA] hover:underline underline-offset-4 cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Change Token</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowChangeTokenPanel(false);
                    setShowRemovePanel((p) => !p);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#DC2626] dark:text-[#F87171] hover:underline underline-offset-4 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Email</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleMemberSignOut()}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#5C5E66] dark:text-[#94A3B8] hover:text-[#0A0A0C] dark:hover:text-[#F3F6FC] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>

            {showChangeTokenPanel && (
              <div className="p-4 rounded-[10px] border border-slate-900/[0.12] dark:border-slate-400/[0.18] bg-white dark:bg-[#071122] space-y-2.5">
                <div className="text-xs font-bold text-[#0A0A0C] dark:text-[#F5F5F7]">
                  Change Comment Unlock Token
                </div>
                <form
                  onSubmit={(e) => void handleChangeToken(e)}
                  className="flex flex-col sm:flex-row sm:items-end gap-2.5"
                  noValidate
                >
                  <div className="flex-1 flex flex-col gap-1.5">
                    <label
                      htmlFor="tj-react-new-token"
                      className="text-xs font-semibold text-[#2C2D33] dark:text-[#D4DFEE]"
                    >
                      New Unlock Token (4+ characters)
                    </label>
                    <input
                      id="tj-react-new-token"
                      type="text"
                      required
                      minLength={4}
                      maxLength={64}
                      value={newTokenDraft}
                      onChange={(e) => setNewTokenDraft(e.target.value)}
                      placeholder="Enter new 4+ char token"
                      className="w-full min-h-[42px] px-3 rounded-[8px] border border-slate-900/[0.14] dark:border-slate-400/[0.22] bg-white dark:bg-[#0D1B33] text-sm text-[#0A0A0C] dark:text-[#F3F6FC]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="min-h-[42px] px-4 rounded-[8px] bg-[#0052FF] hover:bg-[#0041CC] text-white dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] dark:text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
                  >
                    {isSubmitting ? 'Saving...' : 'Save New Token'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowChangeTokenPanel(false)}
                    className="min-h-[42px] px-2 text-xs font-semibold text-[#5C5E66] dark:text-[#94A3B8] hover:text-[#0A0A0C] dark:hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                </form>
              </div>
            )}

            {showRemovePanel && (
              <div className="p-4 rounded-[10px] border border-[#DC2626]/30 bg-[#DC2626]/[0.03] dark:bg-[#071122] space-y-2.5">
                <div className="text-xs font-bold text-[#DC2626] dark:text-[#F87171]">
                  Remove Email Account
                </div>
                <p className="text-xs leading-relaxed text-[#5C5E66] dark:text-[#94A3B8]">
                  This permanently removes your email address from the Field Dispatch subscriber list
                  and deletes your comment unlock credentials (existing published comments remain
                  anonymized).
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => void handleConfirmRemoveAccount()}
                    className="min-h-[40px] px-4 rounded-[8px] bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
                  >
                    {isSubmitting ? 'Removing...' : 'Confirm Remove Email'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRemovePanel(false)}
                    className="min-h-[40px] px-2 text-xs font-semibold text-[#5C5E66] dark:text-[#94A3B8] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <form
              onSubmit={(e) => void handlePostComment(e)}
              className="space-y-3"
              noValidate
            >
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="tj-react-comment-author"
                  className="text-xs font-semibold text-[#2C2D33] dark:text-[#D4DFEE]"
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
                  className="w-full min-h-[42px] px-3 rounded-[8px] border border-slate-900/[0.14] dark:border-slate-400/[0.22] bg-white dark:bg-[#071122] text-sm text-[#0A0A0C] dark:text-[#F3F6FC] focus:outline-none focus:border-[#0052FF] focus:ring-2 focus:ring-[#0052FF]/15 dark:focus:border-[#3B82F6]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="tj-react-comment-body"
                  className="text-xs font-semibold text-[#2C2D33] dark:text-[#D4DFEE]"
                >
                  Technical Note or Comment
                </label>
                <textarea
                  id="tj-react-comment-body"
                  rows={4}
                  maxLength={MAX_COMMENT_CHARS}
                  required
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="Share reproduction notes, kernel observations, or engineering feedback..."
                  className="w-full min-h-[104px] p-3 rounded-[8px] border border-slate-900/[0.14] dark:border-slate-400/[0.22] bg-white dark:bg-[#071122] text-sm leading-relaxed text-[#0A0A0C] dark:text-[#F3F6FC] focus:outline-none focus:border-[#0052FF] focus:ring-2 focus:ring-[#0052FF]/15 dark:focus:border-[#3B82F6]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    countWords(commentBody) > MAX_COMMENT_WORDS
                      ? 'text-[#DC2626] dark:text-[#F87171] font-semibold'
                      : 'text-[#5C5E66] dark:text-[#94A3B8]'
                  }`}
                >
                  {countWords(commentBody)} / {MAX_COMMENT_WORDS} words · Plain text
                </span>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-4.5 rounded-[8px] bg-[#0052FF] hover:bg-[#0041CC] text-white dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] dark:text-white text-xs sm:text-[13px] font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? 'Posting...' : 'Post Comment'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {(errorMsg || successMsg) && (
          <div
            role={errorMsg ? 'alert' : 'status'}
            className={`mt-3.5 px-3.5 py-2.5 rounded-[8px] border text-xs leading-relaxed ${
              errorMsg
                ? 'border-[#DC2626]/35 bg-[#DC2626]/10 text-[#0A0A0C] dark:text-[#F3F6FC]'
                : 'border-[#047857]/35 dark:border-[#10B981]/35 bg-[#047857]/10 text-[#0A0A0C] dark:text-[#F3F6FC]'
            }`}
          >
            {errorMsg || successMsg}
          </div>
        )}

        {showSubscribeShortcut && onJumpToNewsletter && (
          <div className="mt-2.5">
            <button
              type="button"
              onClick={() => jumpToNewsletterWithEmail()}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-[8px] border border-slate-900/[0.16] dark:border-slate-400/[0.20] bg-white dark:bg-[#071122] text-xs font-semibold text-[#0052FF] dark:text-[#60A5FA] hover:border-[#0052FF] cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Join Field Dispatch</span>
            </button>
          </div>
        )}
      </div>

      {comments.length === 0 ? (
        <p className="py-6 px-4 text-center rounded-[12px] border border-dashed border-black/[0.16] dark:border-white/[0.16] text-sm text-[#5C5E66] dark:text-[#8E9099]">
          No member notes yet on this monograph. Subscribers can unlock commenting above.
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {rootComments.map((rootItem, idx) =>
            renderThreadNode(rootItem, null, `#${idx + 1}`, 0)
          )}
        </div>
      )}
    </section>
  );
}
