import { useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Bold,
  Code2,
  Download,
  FileEdit,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  MessageSquareQuote,
  Plus,
  Save,
  SlidersHorizontal,
  Table2,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import { GrowthStage, HardwareSpec, Post, RevisionEntry, TopicCategory } from '../types/blog';
import {
  CODE_FONT_OPTIONS,
  LINK_COLOR_OPTIONS,
  SiteAppearancePrefs,
  loadAppearancePrefs,
  saveAndApplyAppearancePrefs,
} from '../utils/appearance';
import {
  computeReadingTimeMinutes,
  computeWordCount,
  generateHugoBundleMarkdown,
  slugify,
} from '../utils/hugoMarkdown';
import { compressImageFileToWebP, resolveMediaFallback } from '../utils/mediaAssets';
import { getSectionTheme } from '../utils/sectionTheme';
import { MarkdownRenderer } from './MarkdownRenderer';

interface ComposerViewProps {
  existingPost?: Post;
  drafts?: Post[];
  allPosts?: Post[];
  onSelectDraft?: (slug: string) => void;
  onSave: (post: Post) => void;
  onCancel: () => void;
}

type PopoverKind = 'link' | 'image' | 'code' | 'benchmark' | 'callout' | 'style' | null;
type ComposerViewMode = 'split' | 'write' | 'preview' | 'yaml';

const SECTIONS: TopicCategory[] = [
  'AI Systems',
  'Engineering',
  'Linux',
  'Silicon',
  'Security',
  'Workflows',
];

const DEFAULT_STARTER_BODY = `Open with a crisp engineering summary—what problem this solves in practice, what bottlenecks shifted, and what reproducible benchmarks prove.

## 01. Architecture & Empirical Measurements

Share reproducible benchmarks, memory telemetry, or configuration diffs without marketing filler.

{{< benchmark title="Measured Latency Comparison" unit="ms" direction="lower" >}}
Tuned Reference Release | 2.6 | Sub-frame responsive
Previous Baseline | 14.8 | Standard defaults
{{< /benchmark >}}

\`\`\`bash file=verify-release.sh
uname -r && ./bench --iterations=5
\`\`\`

{{< tip title="Production Takeaway" >}}
Keep examples verifiable offline with deterministic inputs so readers can reproduce every claim independently.
{{< /tip >}}`;

export function ComposerView({
  existingPost,
  drafts = [],
  allPosts = [],
  onSelectDraft,
  onSave,
  onCancel,
}: ComposerViewProps) {
  const [title, setTitle] = useState(existingPost?.title || '');
  const [slug, setSlug] = useState(existingPost?.slug || '');
  const [slugEdited, setSlugEdited] = useState(Boolean(existingPost));
  const [section, setSection] = useState<TopicCategory>(existingPost?.section || 'AI Systems');
  const [desk, setDesk] = useState(existingPost?.desk || 'Software Reliability & AI Systems');
  const [kind, setKind] = useState(existingPost?.kind || 'Field Guide');
  const [tagsInput, setTagsInput] = useState(
    existingPost?.tags.join(', ') || 'release, engineering, benchmark'
  );
  const [series, setSeries] = useState(existingPost?.series || '');
  const [growthStage, setGrowthStage] = useState<GrowthStage>(
    existingPost?.growthStage || 'Seedling'
  );
  const [corePrinciple, setCorePrinciple] = useState(existingPost?.corePrinciple || '');
  const [revisionNote, setRevisionNote] = useState('');
  const [summary, setSummary] = useState(existingPost?.summary || '');
  const [coverImage, setCoverImage] = useState(existingPost?.coverImage || '');
  const [specs, setSpecs] = useState<HardwareSpec[]>(
    existingPost?.specs || [{ label: 'Platform', value: '' }]
  );
  const [body, setBody] = useState(existingPost?.body || DEFAULT_STARTER_BODY);
  const [viewMode, setViewMode] = useState<ComposerViewMode>('split');
  const [showDetails, setShowDetails] = useState(Boolean(existingPost));
  const [activePopover, setActivePopover] = useState<PopoverKind>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [appearance, setAppearance] = useState<SiteAppearancePrefs>(() => loadAppearancePrefs());

  // Popover builder states
  const [linkLabel, setLinkLabel] = useState('Reference specification');
  const [linkUrl, setLinkUrl] = useState('https://');
  const [inlineImgUrl, setInlineImgUrl] = useState('');
  const [inlineImgAlt, setInlineImgAlt] = useState('');
  const [codeLang, setCodeLang] = useState('bash');
  const [codeFile, setCodeFile] = useState('');
  const [benchTitle, setBenchTitle] = useState('Throughput Comparison');
  const [benchUnit, setBenchUnit] = useState('GB/s');
  const [benchDir, setBenchDir] = useState<'higher' | 'lower'>('higher');
  const [benchRows, setBenchRows] = useState([
    { label: 'NVMe RAID0', value: '11.4', note: 'Sustained sequential' },
    { label: 'Single Gen4 SSD', value: '5.8', note: 'Baseline drive' },
  ]);
  const [calloutKind, setCalloutKind] = useState<'tip' | 'note' | 'warning'>('tip');
  const [calloutTitle, setCalloutTitle] = useState('Hardware Tip');
  const [calloutBody, setCalloutBody] = useState('Key engineering takeaway.');

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const updateAppearance = (patch: Partial<SiteAppearancePrefs>) => {
    setAppearance((prev) => {
      const next = { ...prev, ...patch };
      saveAndApplyAppearancePrefs(next);
      return next;
    });
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugEdited) {
      setSlug(slugify(val));
    }
  };

  const handleLocalImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const optimizedDataUrl = await compressImageFileToWebP(file);
      setCoverImage(optimizedDataUrl);
    } catch {
      // Ignore invalid image read
    }
  };

  const insertImageFileIntoBody = async (file: File) => {
    if (!file.type.startsWith('image/')) return;
    try {
      const optimizedDataUrl = await compressImageFileToWebP(file);
      const alt = file.name ? file.name.replace(/\.[^.]+$/, '') : 'Hardware figure';
      insertAtCursor(`![${alt}](${optimizedDataUrl})`);
    } catch {
      // Ignore invalid image read
    }
  };

  const handlePopoverImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const optimizedDataUrl = await compressImageFileToWebP(file);
      setInlineImgUrl(optimizedDataUrl);
      if (!inlineImgAlt.trim()) {
        setInlineImgAlt(file.name.replace(/\.[^.]+$/, ''));
      }
    } catch {
      // Ignore invalid image read
    }
  };

  const handleEditorPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = Array.from(e.clipboardData?.items || []);
    const imgItem = items.find((item) => item.type.startsWith('image/'));
    if (!imgItem) return;
    const file = imgItem.getAsFile();
    if (!file) return;
    e.preventDefault();
    insertImageFileIntoBody(file);
  };

  const handleEditorDrop = (e: React.DragEvent<HTMLTextAreaElement>) => {
    setIsDraggingImage(false);
    const files = Array.from(e.dataTransfer?.files || []).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) return;
    e.preventDefault();
    files.forEach((f) => insertImageFileIntoBody(f));
  };

  const cleanSpecs = useMemo(
    () => specs.filter((s) => s.label.trim() && s.value.trim()),
    [specs]
  );

  const buildPostObject = (isDraft: boolean): Post => {
    const cleanSlug = slugify(slug || title || 'untitled-story') || 'untitled-story';
    const tags = tagsInput
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    const today = new Date().toISOString().slice(0, 10);
    const existingRevisions: RevisionEntry[] = existingPost?.revisions || [];
    const nextRevisions: RevisionEntry[] | undefined = revisionNote.trim()
      ? [{ date: today, note: revisionNote.trim() }, ...existingRevisions]
      : existingRevisions.length > 0
        ? existingRevisions
        : undefined;

    return {
      id: existingPost?.id || `post-custom-${Date.now()}`,
      title: title.trim() || 'Untitled Hardware Story',
      slug: cleanSlug,
      date: existingPost?.date || today,
      lastmod: existingPost || revisionNote.trim() ? today : undefined,
      growthStage,
      corePrinciple: corePrinciple.trim() || undefined,
      revisions: nextRevisions,
      section,
      desk: desk.trim() || 'Software Reliability & AI Systems',
      kind: kind.trim() || 'Field Guide',
      tags: tags.length > 0 ? tags : ['engineering'],
      series: series.trim() || undefined,
      summary: summary.trim() || 'Draft field guide composed in techjournal.',
      coverImage: coverImage.trim() || undefined,
      specs: cleanSpecs.length > 0 ? cleanSpecs : undefined,
      draft: isDraft,
      body,
      isUserCreated: true,
    };
  };

  const draftPreviewPost = useMemo(
    () => buildPostObject(false),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      existingPost,
      title,
      slug,
      section,
      desk,
      kind,
      tagsInput,
      series,
      growthStage,
      corePrinciple,
      revisionNote,
      summary,
      coverImage,
      cleanSpecs,
      body,
    ]
  );

  const bundleMarkdown = useMemo(
    () => generateHugoBundleMarkdown(draftPreviewPost),
    [draftPreviewPost]
  );
  const wordCount = useMemo(() => computeWordCount(body), [body]);
  const readTime = useMemo(() => computeReadingTimeMinutes(body), [body]);

  const wrapSelection = (token: string, fallbackText: string) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = body.slice(start, end) || fallbackText;
    const nextBody = `${body.slice(0, start)}${token}${selected}${token}${body.slice(end)}`;
    setBody(nextBody);
    requestAnimationFrame(() => {
      el.focus({ preventScroll: true });
      el.setSelectionRange(start + token.length, start + token.length + selected.length);
    });
  };

  const toggleLinePrefix = (prefix: string) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const lineStart = body.lastIndexOf('\n', start - 1) + 1;
    const rawEnd = body.indexOf('\n', start);
    const lineEnd = rawEnd === -1 ? body.length : rawEnd;
    const lineText = body.slice(lineStart, lineEnd);
    const replacement = lineText.startsWith(prefix) ? lineText.slice(prefix.length) : `${prefix}${lineText}`;
    const nextBody = `${body.slice(0, lineStart)}${replacement}${body.slice(lineEnd)}`;
    setBody(nextBody);
    requestAnimationFrame(() => {
      el.focus({ preventScroll: true });
      el.setSelectionRange(lineStart + replacement.length, lineStart + replacement.length);
    });
  };

  const insertAtCursor = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      setBody((prev) => `${prev.trimEnd()}\n\n${snippet}\n`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const needsLeadingGap = start > 0 && body[start - 1] !== '\n' ? '\n\n' : '';
    const insertion = `${needsLeadingGap}${snippet}\n`;
    const nextBody = `${body.slice(0, start)}${insertion}${body.slice(end)}`;
    setBody(nextBody);
    requestAnimationFrame(() => {
      el.focus({ preventScroll: true });
      const cursorPos = start + insertion.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(e.metaKey || e.ctrlKey)) return;
    const k = e.key.toLowerCase();
    if (k === 'b') {
      e.preventDefault();
      wrapSelection('**', 'bold text');
    } else if (k === 'i') {
      e.preventDefault();
      wrapSelection('*', 'italic text');
    } else if (k === 'k') {
      e.preventDefault();
      setActivePopover((prev) => (prev === 'link' ? null : 'link'));
    }
  };

  const submitWithDraftFlag = (isDraft: boolean) => {
    if (!title.trim()) {
      setErrorMsg('Please enter a story title before saving.');
      return;
    }
    if (!isDraft && !summary.trim()) {
      setErrorMsg('Please provide a concise one-sentence summary before publishing.');
      return;
    }
    if (!body.trim()) {
      setErrorMsg('Story body cannot be empty.');
      return;
    }
    setErrorMsg(null);
    onSave(buildPostObject(isDraft));
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    submitWithDraftFlag(false);
  };

  const handleDownload = () => {
    const blob = new Blob([bundleMarkdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${draftPreviewPost.slug}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const sectionColor = getSectionTheme(section);

  return (
    <form onSubmit={handlePublish} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-black/[0.08] dark:border-white/[0.08]">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] font-semibold text-[#0071E3] dark:text-[#2997FF] mb-1">
            techjournal · Author Studio
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#1D1D1F] dark:text-[#F5F5F7]">
            {existingPost ? 'Edit Study' : 'Write New Study'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl border border-[#0052FF]/25 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] hover:border-[#0052FF]/50 dark:border-white/[0.14] dark:bg-[#0D1B33] dark:text-[#F5F5F7] dark:hover:bg-[#132645] dark:hover:text-white transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export .md</span>
          </button>

          <button
            type="button"
            onClick={() => submitWithDraftFlag(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl border border-[#0052FF]/25 bg-[#F4F7FF] text-[#0041CC] hover:bg-[#E6EEFF] hover:border-[#0052FF]/50 dark:border-white/[0.14] dark:bg-[#0D1B33] dark:text-[#D4D4D8] dark:hover:bg-[#132645] dark:hover:border-[#3B82F6] dark:hover:text-white transition-colors cursor-pointer"
          >
            <FileEdit className="w-3.5 h-3.5" />
            <span>Save Draft</span>
          </button>

          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl text-[#5C5E66] dark:text-[#8E9099] hover:bg-black/[0.05] hover:text-[#0A0A0C] dark:hover:bg-white/[0.08] dark:hover:text-[#F5F5F7] transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Cancel</span>
          </button>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold rounded-xl bg-[#0052FF] hover:bg-[#0041CC] text-white dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] dark:text-white transition-colors cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{existingPost && !existingPost.draft ? 'Save Changes' : 'Publish Study'}</span>
          </button>
        </div>
      </div>

      {drafts.length > 0 && !existingPost && onSelectDraft && (
        <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#0D1B33] flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-mono text-[#0071E3] dark:text-[#2997FF]">
            Resume saved draft ({drafts.length}):
          </span>
          <div className="flex flex-wrap gap-2">
            {drafts.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => onSelectDraft(d.slug)}
                className="px-3.5 py-1 text-xs font-medium rounded-full bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7] hover:text-[#0071E3] dark:hover:text-[#2997FF] cursor-pointer"
              >
                {d.title}
              </button>
            ))}
          </div>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-2xl bg-[#0071E3]/[0.08] dark:bg-[#2997FF]/[0.12] text-xs font-medium text-[#0071E3] dark:text-[#2997FF]"
        >
          {errorMsg}
        </div>
      )}

      <div className="p-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#0D1B33] space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-8">
            <label htmlFor="post-title" className="block text-xs font-medium text-[#6E6E73] dark:text-[#86868B] mb-1.5">
              Title
            </label>
            <input
              id="post-title"
              type="text"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g. Tuning PipeWire and Wayland on Studio Linux Workstations"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#0071E3] dark:focus:ring-[#2997FF]"
            />
          </div>

          <div className="md:col-span-4">
            <label htmlFor="post-section" className="block text-xs font-medium text-[#6E6E73] dark:text-[#86868B] mb-1.5">
              Section
            </label>
            <select
              id="post-section"
              value={section}
              onChange={(e) => setSection(e.target.value as TopicCategory)}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#0071E3] dark:focus:ring-[#2997FF]"
            >
              {SECTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-12">
            <label htmlFor="post-summary" className="block text-xs font-medium text-[#6E6E73] dark:text-[#86868B] mb-1.5">
              Summary
            </label>
            <input
              id="post-summary"
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="One-sentence summary shown on the front page and RSS feed."
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#0071E3] dark:focus:ring-[#2997FF]"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowDetails((prev) => !prev)}
          className="text-xs font-medium text-[#0071E3] dark:text-[#2997FF] hover:underline cursor-pointer"
        >
          {showDetails ? 'Hide post details, cover image & specs ↑' : 'Show post details, cover image & specs ↓'}
        </button>

        {showDetails && (
          <div className="pt-4 border-t border-black/[0.06] dark:border-white/[0.08] grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-4">
              <label htmlFor="post-desk" className="block text-xs font-medium text-[#6E6E73] dark:text-[#86868B] mb-1.5">
                Editorial Desk / Byline
              </label>
              <input
                id="post-desk"
                type="text"
                value={desk}
                onChange={(e) => setDesk(e.target.value)}
                placeholder="Linux Systems Team"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#0071E3] dark:focus:ring-[#2997FF]"
              />
            </div>

            <div className="md:col-span-4">
              <label htmlFor="post-kind" className="block text-xs font-medium text-[#6E6E73] dark:text-[#86868B] mb-1.5">
                Article Kind
              </label>
              <input
                id="post-kind"
                type="text"
                value={kind}
                onChange={(e) => setKind(e.target.value)}
                placeholder="Lab Review / Tuning Guide"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#0071E3] dark:focus:ring-[#2997FF]"
              />
            </div>

            <div className="md:col-span-4">
              <label htmlFor="post-slug" className="block text-xs font-medium text-[#6E6E73] dark:text-[#86868B] mb-1.5">
                Slug
              </label>
              <input
                id="post-slug"
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlugEdited(true);
                  setSlug(e.target.value);
                }}
                placeholder="pipewire-wayland-studio-linux"
                className="w-full px-3.5 py-2 text-xs font-mono rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#0071E3] dark:focus:ring-[#2997FF]"
              />
            </div>

            <div className="md:col-span-4">
              <label htmlFor="post-tags" className="block text-xs font-medium text-[#6E6E73] dark:text-[#86868B] mb-1.5">
                Tags (comma-separated)
              </label>
              <input
                id="post-tags"
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="linux, pipewire, benchmark"
                className="w-full px-3.5 py-2 text-xs font-mono rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#0071E3] dark:focus:ring-[#2997FF]"
              />
            </div>

            <div className="md:col-span-4">
              <label htmlFor="post-series" className="block text-xs font-medium text-[#6E6E73] dark:text-[#86868B] mb-1.5">
                Series (optional)
              </label>
              <input
                id="post-series"
                type="text"
                value={series}
                onChange={(e) => setSeries(e.target.value)}
                placeholder="Daily Desk Hardware"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#0071E3] dark:focus:ring-[#2997FF]"
              />
            </div>

            <div className="md:col-span-4">
              <label htmlFor="post-growth-stage" className="block text-xs font-medium text-[#5C5E66] dark:text-[#8E9099] mb-1.5">
                Verification Depth
              </label>
              <select
                id="post-growth-stage"
                value={growthStage}
                onChange={(e) => setGrowthStage(e.target.value as GrowthStage)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-black/[0.12] dark:border-white/[0.14] bg-white dark:bg-[#071122] text-[#0A0A0C] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#0052FF] dark:focus:ring-[#3B82F6]"
              >
                <option value="Seedling">Working Note (Initial Dispatch)</option>
                <option value="Budding">Active Playbook (Updated Bench)</option>
                <option value="Evergreen">Reference Monograph (Multi-Revision)</option>
              </select>
            </div>

            <div className="md:col-span-8">
              <label htmlFor="post-core-principle" className="block text-xs font-medium text-[#6E6E73] dark:text-[#86868B] mb-1.5">
                Timeless Core Principle (optional)
              </label>
              <input
                id="post-core-principle"
                type="text"
                value={corePrinciple}
                onChange={(e) => setCorePrinciple(e.target.value)}
                placeholder="Enduring mental model that holds across future kernel/model releases"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#0071E3] dark:focus:ring-[#2997FF]"
              />
            </div>

            <div className="md:col-span-12">
              <label htmlFor="post-revision-note" className="block text-xs font-medium text-[#6E6E73] dark:text-[#86868B] mb-1.5">
                Revision Ledger Note (appended with today&apos;s date when saved)
              </label>
              <input
                id="post-revision-note"
                type="text"
                value={revisionNote}
                onChange={(e) => setRevisionNote(e.target.value)}
                placeholder="e.g. Retested against Linux 6.18 and refreshed baseline numbers."
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#0071E3] dark:focus:ring-[#2997FF]"
              />
            </div>

            <div className="md:col-span-4">
              <label htmlFor="post-cover" className="block text-xs font-medium text-[#6E6E73] dark:text-[#86868B] mb-1.5">
                Cover Image URL or Upload
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="post-cover"
                  type="text"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder="/images/..."
                  className="flex-1 min-w-0 px-3 py-2 text-xs font-mono rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#0071E3] dark:focus:ring-[#2997FF]"
                />
                <label className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-full bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#E8E8ED] dark:hover:bg-[#132645] cursor-pointer shrink-0">
                  <ImagePlus className="w-3.5 h-3.5 text-[#0071E3] dark:text-[#2997FF]" />
                  <span>Upload</span>
                  <input type="file" accept="image/*" onChange={handleLocalImageSelect} className="sr-only" />
                </label>
                {coverImage && (
                  <button
                    type="button"
                    onClick={() => setCoverImage('')}
                    aria-label="Remove cover image"
                    className="p-2 text-xs rounded-full bg-white dark:bg-[#071122] text-[#6E6E73] hover:text-red-500 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              {coverImage && (
                <div className="mt-2 aspect-[16/9] w-40 overflow-hidden rounded-xl bg-white dark:bg-[#071122]">
                  <img src={resolveMediaFallback(coverImage) || coverImage} alt="Cover preview" className="w-full h-full object-cover" />
                </div>
              )}
            </div>

            <div className="md:col-span-12 pt-3 border-t border-black/[0.06] dark:border-white/[0.08] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-medium text-[#6E6E73] dark:text-[#86868B]">
                  Tested Hardware Specs (optional)
                </span>
                <button
                  type="button"
                  onClick={() => setSpecs((prev) => [...prev, { label: '', value: '' }])}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#0071E3] dark:text-[#2997FF] hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Spec Row</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {specs.map((spec, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={spec.label}
                      onChange={(e) =>
                        setSpecs((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item))
                        )
                      }
                      placeholder="Label (e.g. Kernel)"
                      className="w-1/3 px-3 py-1.5 text-xs font-mono rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7]"
                    />
                    <input
                      type="text"
                      value={spec.value}
                      onChange={(e) =>
                        setSpecs((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, value: e.target.value } : item))
                        )
                      }
                      placeholder="Value (e.g. Linux 6.12)"
                      className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7]"
                    />
                    <button
                      type="button"
                      onClick={() => setSpecs((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove spec row"
                      className="p-1.5 text-[#6E6E73] hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Graphical Formatting Toolbar */}
      <div className="p-2.5 rounded-2xl bg-[#F5F5F7] dark:bg-[#0D1B33] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            title="Bold (Ctrl/Cmd+B)"
            onClick={() => wrapSelection('**', 'bold text')}
            className="p-2 rounded-lg text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-white dark:hover:bg-[#132645] cursor-pointer"
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Italic (Ctrl/Cmd+I)"
            onClick={() => wrapSelection('*', 'italic text')}
            className="p-2 rounded-lg text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-white dark:hover:bg-[#132645] cursor-pointer"
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Heading 2"
            onClick={() => toggleLinePrefix('## ')}
            className="p-2 rounded-lg text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-white dark:hover:bg-[#132645] cursor-pointer"
          >
            <Heading2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Heading 3"
            onClick={() => toggleLinePrefix('### ')}
            className="p-2 rounded-lg text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-white dark:hover:bg-[#132645] cursor-pointer"
          >
            <Heading3 className="w-3.5 h-3.5" />
          </button>

          <span aria-hidden="true" className="w-px h-4 bg-black/[0.10] dark:bg-white/[0.12] mx-1" />

          <button
            type="button"
            title="Bullet List"
            onClick={() => toggleLinePrefix('- ')}
            className="p-2 rounded-lg text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-white dark:hover:bg-[#132645] cursor-pointer"
          >
            <List className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Numbered List"
            onClick={() => toggleLinePrefix('1. ')}
            className="p-2 rounded-lg text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-white dark:hover:bg-[#132645] cursor-pointer"
          >
            <ListOrdered className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Blockquote"
            onClick={() => toggleLinePrefix('> ')}
            className="p-2 rounded-lg text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-white dark:hover:bg-[#132645] cursor-pointer"
          >
            <MessageSquareQuote className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Inline Code"
            onClick={() => wrapSelection('`', 'code')}
            className="p-2 rounded-lg text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-white dark:hover:bg-[#132645] cursor-pointer"
          >
            <Code2 className="w-3.5 h-3.5" />
          </button>

          <span aria-hidden="true" className="w-px h-4 bg-black/[0.10] dark:bg-white/[0.12] mx-1" />

          <button
            type="button"
            onClick={() => {
              const el = textareaRef.current;
              if (el) {
                const selected = body.slice(el.selectionStart, el.selectionEnd).trim();
                if (selected) setLinkLabel(selected);
              }
              setActivePopover((p) => (p === 'link' ? null : 'link'));
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
              activePopover === 'link'
                ? 'bg-white dark:bg-[#132645] text-[#0071E3] dark:text-[#2997FF]'
                : 'text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-white dark:hover:bg-[#132645]'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Link</span>
          </button>

          <button
            type="button"
            onClick={() => setActivePopover((p) => (p === 'image' ? null : 'image'))}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
              activePopover === 'image'
                ? 'bg-white dark:bg-[#132645] text-[#0071E3] dark:text-[#2997FF]'
                : 'text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-white dark:hover:bg-[#132645]'
            }`}
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <span>Image</span>
          </button>

          <button
            type="button"
            onClick={() => setActivePopover((p) => (p === 'code' ? null : 'code'))}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-white dark:hover:bg-[#132645] cursor-pointer"
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Code Block</span>
          </button>

          <button
            type="button"
            onClick={() => setActivePopover((p) => (p === 'benchmark' ? null : 'benchmark'))}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg text-[#0B6E4F] dark:text-[#30D158] hover:bg-white dark:hover:bg-[#132645] cursor-pointer"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Benchmark</span>
          </button>

          <button
            type="button"
            onClick={() => setActivePopover((p) => (p === 'callout' ? null : 'callout'))}
            className="px-2.5 py-1.5 text-xs font-medium rounded-lg text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-white dark:hover:bg-[#132645] cursor-pointer"
          >
            Tip Box
          </button>

          <button
            type="button"
            onClick={() =>
              insertAtCursor(
                '| Metric | System A | System B |\n| :--- | :--- | :--- |\n| Refresh Rate | 60 Hz | 120 Hz LTPO |'
              )
            }
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-white dark:hover:bg-[#132645] cursor-pointer"
          >
            <Table2 className="w-3.5 h-3.5" />
            <span>Table</span>
          </button>

          <span aria-hidden="true" className="w-px h-4 bg-black/[0.10] dark:bg-white/[0.12] mx-1" />

          <button
            type="button"
            onClick={() => setActivePopover((p) => (p === 'style' ? null : 'style'))}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
              activePopover === 'style'
                ? 'bg-white dark:bg-[#132645] text-[#0071E3] dark:text-[#2997FF]'
                : 'text-[#6E6E73] dark:text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] hover:bg-white dark:hover:bg-[#132645]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Code Fonts &amp; Links</span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-[#6E6E73] dark:text-[#86868B] tabular-nums">
            {wordCount} words · {readTime} min
          </span>
          <div className="inline-flex p-1 rounded-xl border border-black/[0.12] dark:border-white/[0.14] bg-white dark:bg-[#071122]">
            {(['split', 'write', 'preview', 'yaml'] as ComposerViewMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`px-3 py-1 text-xs font-medium rounded-lg capitalize transition-colors cursor-pointer ${
                  viewMode === mode
                    ? 'bg-[#0052FF] text-white dark:bg-[#3B82F6] dark:text-white'
                    : 'text-[#5C5E66] hover:text-[#0041CC] dark:text-[#8E9099] dark:hover:text-[#F5F5F7]'
                }`}
              >
                {mode === 'yaml' ? 'YAML' : mode}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Graphical Popovers */}
      {activePopover === 'link' && (
        <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#0D1B33] space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={linkLabel}
              onChange={(e) => setLinkLabel(e.target.value)}
              placeholder="Link text"
              className="flex-1 min-w-[160px] px-3.5 py-2 text-xs rounded-xl bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7]"
            />
            <input
              type="text"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://... or #/posts/..."
              className="flex-1 min-w-[200px] px-3.5 py-2 text-xs font-mono rounded-xl bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7]"
            />
            {allPosts.length > 0 && (
              <select
                value=""
                onChange={(e) => {
                  const chosen = allPosts.find((p) => p.slug === e.target.value);
                  if (chosen) {
                    setLinkLabel(chosen.title);
                    setLinkUrl(`#/posts/${chosen.slug}`);
                  }
                }}
                aria-label="Pick an existing techjournal story"
                className="px-3.5 py-2 text-xs rounded-xl bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7] max-w-[240px]"
              >
                <option value="">Link to existing story...</option>
                {allPosts.map((p) => (
                  <option key={p.id} value={p.slug}>
                    {p.title}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => {
                insertAtCursor(`[${linkLabel.trim() || 'link'}](${linkUrl.trim() || 'https://'})`);
                setActivePopover(null);
              }}
              className="px-4 py-2 text-xs font-medium rounded-full bg-[#0071E3] dark:bg-[#2997FF] text-white dark:text-black cursor-pointer"
            >
              Insert Link
            </button>
            <button
              type="button"
              onClick={() => setActivePopover(null)}
              className="px-3 py-2 text-xs text-[#6E6E73] dark:text-[#86868B] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {activePopover === 'image' && (
        <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#0D1B33] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
              Insert Image — upload a file, paste a URL, or drag &amp; paste images directly into the editor
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-full bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7] hover:text-[#0071E3] dark:hover:text-[#2997FF] cursor-pointer">
              <ImagePlus className="w-3.5 h-3.5 text-[#0071E3] dark:text-[#2997FF]" />
              <span>Choose Image File</span>
              <input type="file" accept="image/*" onChange={handlePopoverImageSelect} className="sr-only" />
            </label>
            <input
              type="text"
              value={inlineImgUrl}
              onChange={(e) => setInlineImgUrl(e.target.value)}
              placeholder="Or paste image URL (/images/photo.jpg or https://...)"
              className="flex-1 min-w-[220px] px-3.5 py-2 text-xs font-mono rounded-xl bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7]"
            />
            <input
              type="text"
              value={inlineImgAlt}
              onChange={(e) => setInlineImgAlt(e.target.value)}
              placeholder="Alt caption (shown below image)"
              className="flex-1 min-w-[180px] px-3.5 py-2 text-xs rounded-xl bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7]"
            />
            <button
              type="button"
              onClick={() => {
                if (!inlineImgUrl.trim()) return;
                insertAtCursor(`![${inlineImgAlt.trim() || 'Hardware figure'}](${inlineImgUrl.trim()})`);
                setInlineImgUrl('');
                setInlineImgAlt('');
                setActivePopover(null);
              }}
              className="px-4 py-2 text-xs font-medium rounded-full bg-[#0071E3] dark:bg-[#2997FF] text-white dark:text-black cursor-pointer"
            >
              Insert Image
            </button>
            <button
              type="button"
              onClick={() => setActivePopover(null)}
              className="px-3 py-2 text-xs text-[#6E6E73] dark:text-[#86868B] cursor-pointer"
            >
              Cancel
            </button>
          </div>
          {inlineImgUrl && (
            <div className="pt-2">
              <img
                src={resolveMediaFallback(inlineImgUrl) || inlineImgUrl}
                alt={inlineImgAlt || 'Preview'}
                className="max-h-36 rounded-xl object-contain"
              />
            </div>
          )}
        </div>
      )}

      {activePopover === 'style' && (
        <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#0D1B33] space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              Customize Code Fonts &amp; Link Appearance
            </span>
            <button
              type="button"
              onClick={() => setActivePopover(null)}
              className="text-xs text-[#6E6E73] dark:text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] cursor-pointer"
            >
              Done
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
            <div className="md:col-span-4">
              <label className="block text-[#6E6E73] dark:text-[#86868B] mb-1.5">Code Font Family</label>
              <select
                value={appearance.codeFont}
                onChange={(e) => updateAppearance({ codeFont: e.target.value as SiteAppearancePrefs['codeFont'] })}
                className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7]"
              >
                {CODE_FONT_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-[#6E6E73] dark:text-[#86868B] mb-1.5">Code Size</label>
              <select
                value={appearance.codeSizePx}
                onChange={(e) => updateAppearance({ codeSizePx: Number(e.target.value) as 12 | 13 | 14 | 15 })}
                className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7]"
              >
                <option value={12}>12px</option>
                <option value={13}>13px</option>
                <option value={14}>14px (Default)</option>
                <option value={15}>15px</option>
              </select>
            </div>

            <div className="md:col-span-2 flex flex-col justify-end">
              <button
                type="button"
                onClick={() => updateAppearance({ showLineNumbers: !appearance.showLineNumbers })}
                className={`px-3.5 py-2 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                  appearance.showLineNumbers
                    ? 'bg-[#0071E3] dark:bg-[#2997FF] text-white dark:text-black'
                    : 'bg-white dark:bg-[#071122] text-[#6E6E73] dark:text-[#86868B]'
                }`}
              >
                Line Nos: {appearance.showLineNumbers ? 'On' : 'Off'}
              </button>
            </div>

            <div className="md:col-span-4">
              <label className="block text-[#6E6E73] dark:text-[#86868B] mb-1.5">Link Color &amp; Underline</label>
              <div className="flex flex-wrap items-center gap-2">
                {LINK_COLOR_OPTIONS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    title={c.label}
                    onClick={() => updateAppearance({ linkColor: c.id })}
                    className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                      appearance.linkColor === c.id
                        ? 'scale-110 border-[#1D1D1F] dark:border-[#F5F5F7]'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c.light }}
                  />
                ))}
                <button
                  type="button"
                  onClick={() =>
                    updateAppearance({
                      linkUnderline: appearance.linkUnderline === 'always' ? 'hover' : 'always',
                    })
                  }
                  className="ml-auto px-3 py-1.5 rounded-full bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7] text-xs cursor-pointer"
                >
                  Underline: {appearance.linkUnderline === 'always' ? 'Always' : 'Hover'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activePopover === 'code' && (
        <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#0D1B33] flex flex-wrap items-center gap-3">
          <select
            value={codeLang}
            onChange={(e) => setCodeLang(e.target.value)}
            className="px-3.5 py-2 text-xs font-mono rounded-xl bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7]"
          >
            {['bash', 'c', 'rust', 'go', 'python', 'nix', 'yaml', 'toml', 'swift', 'diff'].map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={codeFile}
            onChange={(e) => setCodeFile(e.target.value)}
            placeholder="Optional filename (e.g. sysctl.conf)"
            className="flex-1 min-w-[200px] px-3.5 py-2 text-xs font-mono rounded-xl bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7]"
          />
          <button
            type="button"
            onClick={() => {
              const info = codeFile.trim() ? `${codeLang} file=${codeFile.trim()}` : codeLang;
              insertAtCursor(`\`\`\`${info}\n# command or source code\n\`\`\``);
              setActivePopover(null);
            }}
            className="px-4 py-2 text-xs font-medium rounded-full bg-[#0071E3] dark:bg-[#2997FF] text-white dark:text-black cursor-pointer"
          >
            Insert Code Block
          </button>
          <button
            type="button"
            onClick={() => setActivePopover(null)}
            className="px-3 py-2 text-xs text-[#6E6E73] dark:text-[#86868B] cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {activePopover === 'benchmark' && (
        <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#0D1B33] space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={benchTitle}
              onChange={(e) => setBenchTitle(e.target.value)}
              placeholder="Chart title"
              className="px-3.5 py-2 text-xs rounded-xl bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7]"
            />
            <input
              type="text"
              value={benchUnit}
              onChange={(e) => setBenchUnit(e.target.value)}
              placeholder="Unit (ms, GB/s, W)"
              className="px-3.5 py-2 text-xs font-mono rounded-xl bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7]"
            />
            <select
              value={benchDir}
              onChange={(e) => setBenchDir(e.target.value as 'higher' | 'lower')}
              className="px-3.5 py-2 text-xs rounded-xl bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7]"
            >
              <option value="higher">Higher is better</option>
              <option value="lower">Lower is better</option>
            </select>
          </div>
          <div className="space-y-2">
            {benchRows.map((row, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  value={row.label}
                  onChange={(e) =>
                    setBenchRows((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, label: e.target.value } : r))
                    )
                  }
                  placeholder="System / Device"
                  className="sm:col-span-5 px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7]"
                />
                <input
                  type="text"
                  value={row.value}
                  onChange={(e) =>
                    setBenchRows((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, value: e.target.value } : r))
                    )
                  }
                  placeholder="Numeric score"
                  className="sm:col-span-2 px-3 py-1.5 text-xs font-mono rounded-xl bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7]"
                />
                <input
                  type="text"
                  value={row.note}
                  onChange={(e) =>
                    setBenchRows((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, note: e.target.value } : r))
                    )
                  }
                  placeholder="Short note"
                  className="sm:col-span-4 px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7]"
                />
                <button
                  type="button"
                  onClick={() => setBenchRows((prev) => prev.filter((_, i) => i !== idx))}
                  className="sm:col-span-1 text-xs text-[#6E6E73] dark:text-[#86868B] hover:text-red-500 cursor-pointer"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBenchRows((prev) => [...prev, { label: '', value: '', note: '' }])}
              className="px-3.5 py-2 text-xs font-medium rounded-full bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7] cursor-pointer"
            >
              + Add Row
            </button>
            <button
              type="button"
              onClick={() => {
                const bodyLines = benchRows
                  .filter((r) => r.label.trim() && r.value.trim())
                  .map((r) => (r.note.trim() ? `${r.label} | ${r.value} | ${r.note}` : `${r.label} | ${r.value}`));
                insertAtCursor(
                  `{{< benchmark title="${benchTitle}" unit="${benchUnit}" direction="${benchDir}" >}}\n${bodyLines.join('\n')}\n{{< /benchmark >}}`
                );
                setActivePopover(null);
              }}
              className="px-4 py-2 text-xs font-medium rounded-full bg-[#0B6E4F] dark:bg-[#30D158] text-white dark:text-black cursor-pointer"
            >
              Insert Benchmark
            </button>
            <button
              type="button"
              onClick={() => setActivePopover(null)}
              className="px-3 py-2 text-xs text-[#6E6E73] dark:text-[#86868B] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {activePopover === 'callout' && (
        <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#0D1B33] flex flex-wrap items-center gap-3">
          <select
            value={calloutKind}
            onChange={(e) => setCalloutKind(e.target.value as 'tip' | 'note' | 'warning')}
            className="px-3.5 py-2 text-xs rounded-xl bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7]"
          >
            <option value="tip">Tip</option>
            <option value="note">Note</option>
            <option value="warning">Warning</option>
          </select>
          <input
            type="text"
            value={calloutTitle}
            onChange={(e) => setCalloutTitle(e.target.value)}
            placeholder="Title"
            className="w-44 px-3.5 py-2 text-xs rounded-xl bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7]"
          />
          <input
            type="text"
            value={calloutBody}
            onChange={(e) => setCalloutBody(e.target.value)}
            placeholder="Observation text"
            className="flex-1 min-w-[200px] px-3.5 py-2 text-xs rounded-xl bg-white dark:bg-[#071122] text-[#1D1D1F] dark:text-[#F5F5F7]"
          />
          <button
            type="button"
            onClick={() => {
              insertAtCursor(
                `{{< ${calloutKind} title="${calloutTitle}" >}}\n${calloutBody}\n{{< /${calloutKind} >}}`
              );
              setActivePopover(null);
            }}
            className="px-4 py-2 text-xs font-medium rounded-full bg-[#0071E3] dark:bg-[#2997FF] text-white dark:text-black cursor-pointer"
          >
            Insert Callout
          </button>
          <button
            type="button"
            onClick={() => setActivePopover(null)}
            className="px-3 py-2 text-xs text-[#6E6E73] dark:text-[#86868B] cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Editor & Preview Workspace */}
      <div
        className={
          viewMode === 'split'
            ? 'grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch'
            : 'max-w-[700px] mx-auto'
        }
      >
        {(viewMode === 'split' || viewMode === 'write') && (
          <div className="flex flex-col">
            <label htmlFor="post-body" className="sr-only">
              Markdown body
            </label>
            <textarea
              ref={textareaRef}
              id="post-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              onKeyDown={handleEditorKeyDown}
              onPaste={handleEditorPaste}
              onDragOver={(e) => {
                if (e.dataTransfer?.types?.includes('Files')) {
                  e.preventDefault();
                  setIsDraggingImage(true);
                }
              }}
              onDragLeave={() => setIsDraggingImage(false)}
              onDrop={handleEditorDrop}
              rows={22}
              style={{
                fontFamily: 'var(--kestrel-code-font)',
                fontSize: 'var(--kestrel-code-size)',
              }}
              className={`w-full h-full min-h-[520px] p-6 font-mono leading-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#0D1B33] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#0071E3] dark:focus:ring-[#2997FF] resize-y transition-colors ${
                isDraggingImage
                  ? 'ring-2 ring-[#0071E3] dark:ring-[#2997FF]'
                  : ''
              }`}
            />
          </div>
        )}

        {(viewMode === 'split' || viewMode === 'preview' || viewMode === 'yaml') && (
          <div className="p-6 sm:p-8 rounded-2xl border border-[#D2D2D7]/60 dark:border-white/[0.16] bg-white dark:bg-[#071122] max-h-[680px] overflow-y-auto">
            {viewMode === 'yaml' ? (
              <pre className="font-mono text-xs leading-6 text-[#1D1D1F] dark:text-[#D2D2D7] whitespace-pre-wrap">
                {bundleMarkdown}
              </pre>
            ) : (
              <div>
                <div className={`text-[11px] font-mono uppercase tracking-[0.12em] font-semibold ${sectionColor.text} mb-2`}>
                  {draftPreviewPost.section} · {draftPreviewPost.desk} · {draftPreviewPost.date}
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#1D1D1F] dark:text-[#F5F5F7] mb-4">
                  {draftPreviewPost.title}
                </h2>
                {coverImage && (
                  <img
                    src={coverImage}
                    alt={draftPreviewPost.title}
                    className="w-full aspect-[16/9] object-cover rounded-2xl mb-6 bg-[#F5F5F7] dark:bg-[#0D1B33]"
                  />
                )}
                <MarkdownRenderer markdown={body} />
                {cleanSpecs.length > 0 && (
                  <div className="mt-8 pt-6 border-t border-[#D2D2D7]/70 dark:border-white/[0.16]">
                    <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#6E6E73] dark:text-[#86868B] mb-3">
                      Tested Configuration
                    </div>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      {cleanSpecs.map((s) => (
                        <div key={s.label}>
                          <dt className="text-[#6E6E73] dark:text-[#86868B]">{s.label}</dt>
                          <dd className="font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">{s.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </form>
  );
}
