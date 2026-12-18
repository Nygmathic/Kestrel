import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { INITIAL_POSTS } from './data/posts';
import { Post, RouteView, TopicFilter } from './types/blog';
import { applyAppearanceCssVars, loadAppearancePrefs } from './utils/appearance';

const AboutView = lazy(() => import('./components/AboutView').then((m) => ({ default: m.AboutView })));
const ArchiveView = lazy(() => import('./components/ArchiveView').then((m) => ({ default: m.ArchiveView })));
const ArticleView = lazy(() => import('./components/ArticleView').then((m) => ({ default: m.ArticleView })));
const BookmarksView = lazy(() => import('./components/BookmarksView').then((m) => ({ default: m.BookmarksView })));
const ComposerView = lazy(() => import('./components/ComposerView').then((m) => ({ default: m.ComposerView })));
const LabGearView = lazy(() => import('./components/LabGearView').then((m) => ({ default: m.LabGearView })));
const LegalView = lazy(() => import('./components/LegalView').then((m) => ({ default: m.LegalView })));
const NewsletterSection = lazy(() =>
  import('./components/NewsletterSection').then((m) => ({ default: m.NewsletterSection }))
);
const SearchModal = lazy(() => import('./components/SearchModal').then((m) => ({ default: m.SearchModal })));
const SeriesView = lazy(() => import('./components/SeriesView').then((m) => ({ default: m.SeriesView })));
const SiteConfigModal = lazy(() => import('./components/SiteConfigModal').then((m) => ({ default: m.SiteConfigModal })));
const SitemapView = lazy(() => import('./components/SitemapView').then((m) => ({ default: m.SitemapView })));
const SubscribeModal = lazy(() => import('./components/SubscribeModal').then((m) => ({ default: m.SubscribeModal })));

const CUSTOM_POSTS_KEY = 'techjournal_custom_posts_v2';
const BOOKMARKS_KEY = 'techjournal_bookmarks_v1';
const THEME_STORAGE_KEY = 'kestrel_theme_v1';
const AUTHOR_MODE_KEY = 'kestrel_author_mode_v1';

function parseHashToRoute(): RouteView {
  const hashPath = window.location.hash.replace(/^#/, '');
  const rawPath = hashPath || window.location.pathname;
  const clean = rawPath !== '/' ? rawPath.replace(/\/+$/, '') : '/';

  if (clean === '/ai-systems' || clean === '/categories/ai-systems') {
    return { type: 'section', section: 'AI Systems' };
  }
  if (clean === '/engineering' || clean === '/categories/engineering') {
    return { type: 'section', section: 'Engineering' };
  }
  if (clean === '/linux' || clean === '/categories/linux') {
    return { type: 'section', section: 'Linux' };
  }
  if (clean === '/silicon' || clean === '/categories/silicon') {
    return { type: 'section', section: 'Silicon' };
  }
  if (clean === '/security' || clean === '/categories/security') {
    return { type: 'section', section: 'Security' };
  }
  if (clean === '/workflows' || clean === '/categories/workflows') {
    return { type: 'section', section: 'Workflows' };
  }
  if (clean === '/bookmarks' || clean === '/reading-list') return { type: 'bookmarks' };
  if (clean === '/lab-gear') return { type: 'lab-gear' };
  if (clean === '/series') return { type: 'series' };
  if (clean === '/archive' || clean === '/posts') return { type: 'archive' };
  if (clean === '/about') return { type: 'about' };
  if (clean === '/privacy') return { type: 'privacy' };
  if (clean === '/terms') return { type: 'terms' };
  if (clean === '/sitemap') return { type: 'sitemap' };
  if (clean === '/compose' || clean === '/write' || clean === '/studio') {
    return { type: 'compose' };
  }
  if (clean.startsWith('/compose/')) {
    return { type: 'compose', editSlug: clean.replace('/compose/', '') };
  }
  if (clean.startsWith('/posts/')) {
    const slugPart = clean.replace('/posts/', '').replace(/^\d{4}\//, '');
    return { type: 'article', slug: slugPart };
  }
  return { type: 'home' };
}

function routeToHash(route: RouteView): string {
  switch (route.type) {
    case 'section':
      if (route.section === 'AI Systems') return '#/ai-systems';
      if (route.section === 'Engineering') return '#/engineering';
      if (route.section === 'Linux') return '#/linux';
      if (route.section === 'Silicon') return '#/silicon';
      if (route.section === 'Workflows') return '#/workflows';
      return '#/security';
    case 'bookmarks':
      return '#/bookmarks';
    case 'lab-gear':
      return '#/lab-gear';
    case 'series':
      return '#/series';
    case 'archive':
      return '#/archive';
    case 'about':
      return '#/about';
    case 'privacy':
      return '#/privacy';
    case 'terms':
      return '#/terms';
    case 'sitemap':
      return '#/sitemap';
    case 'compose':
      return route.editSlug ? `#/compose/${route.editSlug}` : '#/compose';
    case 'article':
      return `#/posts/${route.slug}`;
    default:
      return '#/';
  }
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [customPosts, setCustomPosts] = useState<Post[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_POSTS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [bookmarkedSlugs, setBookmarkedSlugs] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(BOOKMARKS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });

  const [route, setRoute] = useState<RouteView>(() => parseHashToRoute());
  const [selectedTopic, setSelectedTopic] = useState<TopicFilter>('All');
  const [focusMode, setFocusMode] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);
  const [subscribeOpen, setSubscribeOpen] = useState(false);
  const [subscribeInitialEmail, setSubscribeInitialEmail] = useState('');
  const [authorMode, setAuthorMode] = useState<boolean>(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('author') === '1') {
        sessionStorage.setItem(AUTHOR_MODE_KEY, '1');
        return true;
      }
      if (parseHashToRoute().type === 'compose') return true;
      return sessionStorage.getItem(AUTHOR_MODE_KEY) === '1';
    } catch {
      return false;
    }
  });

  const allPosts = useMemo(() => {
    const merged = [...customPosts, ...INITIAL_POSTS];
    return merged.sort((a, b) => b.date.localeCompare(a.date));
  }, [customPosts]);

  const publishedPosts = useMemo(() => allPosts.filter((p) => !p.draft), [allPosts]);
  const draftPosts = useMemo(() => customPosts.filter((p) => p.draft), [customPosts]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_POSTS_KEY, JSON.stringify(customPosts));
    } catch {
      // Ignore storage errors
    }
  }, [customPosts]);

  useEffect(() => {
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarkedSlugs));
    } catch {
      // Ignore storage errors
    }
  }, [bookmarkedSlugs]);

  useEffect(() => {
    applyAppearanceCssVars(loadAppearancePrefs());
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setFocusMode(false);
      const next = parseHashToRoute();
      if (next.type === 'compose') {
        setAuthorMode(true);
        try {
          sessionStorage.setItem(AUTHOR_MODE_KEY, '1');
        } catch {
          // ignore
        }
      }
      setRoute(next);
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setAuthorMode((prev) => {
          const next = !prev;
          try {
            if (next) sessionStorage.setItem(AUTHOR_MODE_KEY, '1');
            else sessionStorage.removeItem(AUTHOR_MODE_KEY);
          } catch {
            // ignore
          }
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navigate = (nextRoute: RouteView) => {
    setFocusMode(false);
    setRoute(nextRoute);
    const nextHash = routeToHash(nextRoute);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  };

  const openSubscribeModal = () => {
    setSubscribeOpen(true);
  };

  useEffect(() => {
    const onPrefill = (ev: Event) => {
      const detail = (ev as CustomEvent<{ email?: string }>).detail;
      if (detail?.email) {
        setSubscribeInitialEmail(detail.email);
      }
    };
    window.addEventListener('tj:prefill-newsletter', onPrefill);
    return () => window.removeEventListener('tj:prefill-newsletter', onPrefill);
  }, []);

  const handleOpenArticle = (slug: string) => {
    navigate({ type: 'article', slug });
  };

  const handleToggleBookmark = (slug: string) => {
    setBookmarkedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [slug, ...prev]
    );
  };

  const handleSaveCustomPost = (saved: Post) => {
    setCustomPosts((prev) => {
      const existsIdx = prev.findIndex((p) => p.id === saved.id);
      if (existsIdx >= 0) {
        const updated = [...prev];
        updated[existsIdx] = saved;
        return updated;
      }
      return [saved, ...prev];
    });
    if (saved.draft) {
      navigate({ type: 'archive' });
    } else {
      navigate({ type: 'article', slug: saved.slug });
    }
  };

  const handleDeleteCustomPost = (id: string) => {
    setCustomPosts((prev) => prev.filter((p) => p.id !== id));
    navigate({ type: 'home' });
  };

  const activeArticle =
    route.type === 'article' ? allPosts.find((p) => p.slug === route.slug) : undefined;
  const editingPost =
    route.type === 'compose' && route.editSlug
      ? customPosts.find((p) => p.slug === route.editSlug)
      : undefined;

  const isFocusReading = route.type === 'article' && focusMode;

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#1D1D1F] dark:bg-[#071122] dark:text-[#F3F6FC] print:bg-white print:text-[#1D1D1F]">
      {!isFocusReading && (
        <Header
          route={route}
          bookmarkCount={bookmarkedSlugs.length}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onNavigate={(r) => {
            if (r.type === 'home') setSelectedTopic('All');
            navigate(r);
          }}
          onOpenSearch={() => setSearchOpen(true)}
          onSubscribeClick={openSubscribeModal}
        />
      )}

      {route.type === 'home' || route.type === 'section' ? (
        <>
          <main className="flex-1 w-full max-w-[1160px] mx-auto px-5 sm:px-8 py-12 sm:py-16">
            <div key={routeToHash(route)} className="kestrel-page-enter">
              {route.type === 'home' ? (
                <HomeView
                  posts={publishedPosts}
                  selectedTopic={selectedTopic}
                  bookmarkedSlugs={bookmarkedSlugs}
                  onToggleBookmark={handleToggleBookmark}
                  onResetTopic={() => setSelectedTopic('All')}
                  onOpenArticle={handleOpenArticle}
                  onSelectTopic={(topic) => setSelectedTopic(topic)}
                  onNavigate={navigate}
                  onJumpToNewsletter={openSubscribeModal}
                  newsletterSlot={
                    <Suspense
                      fallback={
                        <div
                          aria-hidden="true"
                          className="min-h-[260px] rounded-xl border border-[#0052FF]/20 border-t-[3px] border-t-[#0052FF]/40 bg-[#F2F5FC] dark:bg-[#0C1930] animate-pulse"
                        />
                      }
                    >
                      <NewsletterSection embedded sourceRouteLabel="#/" authorMode={authorMode} />
                    </Suspense>
                  }
                />
              ) : (
                <HomeView
                  posts={publishedPosts}
                  selectedTopic="All"
                  sectionOverride={route.section}
                  bookmarkedSlugs={bookmarkedSlugs}
                  onToggleBookmark={handleToggleBookmark}
                  onResetTopic={() => navigate({ type: 'home' })}
                  onOpenArticle={handleOpenArticle}
                  onSelectTopic={(topic) => {
                    setSelectedTopic(topic);
                    navigate({ type: 'home' });
                  }}
                  onNavigate={navigate}
                />
              )}
            </div>
          </main>
          {route.type === 'section' && (
            <Suspense fallback={null}>
              <NewsletterSection sourceRouteLabel={routeToHash(route)} authorMode={authorMode} />
            </Suspense>
          )}
        </>
      ) : (
        <Suspense
          fallback={
            <main className="flex-1 w-full max-w-[1160px] mx-auto px-5 sm:px-8 py-12 sm:py-16">
              <div
                aria-busy="true"
                aria-label="Loading page content"
                className="min-h-[68vh] space-y-8 animate-pulse"
              >
                <div className="space-y-4 max-w-3xl pb-8 border-b border-black/[0.08] dark:border-white/[0.10]">
                  <div className="h-3 w-36 rounded bg-black/[0.08] dark:bg-white/[0.10]" />
                  <div className="h-10 sm:h-12 w-full rounded-lg bg-black/[0.08] dark:bg-white/[0.10]" />
                  <div className="h-10 sm:h-12 w-3/4 rounded-lg bg-black/[0.07] dark:bg-white/[0.09]" />
                  <div className="h-5 w-5/6 rounded bg-black/[0.06] dark:bg-white/[0.08] mt-2" />
                </div>
                <div className="aspect-[16/9] max-w-4xl rounded-lg bg-black/[0.06] dark:bg-white/[0.08]" />
                <div className="space-y-3 max-w-2xl">
                  <div className="h-4 w-full rounded bg-black/[0.06] dark:bg-white/[0.08]" />
                  <div className="h-4 w-11/12 rounded bg-black/[0.06] dark:bg-white/[0.08]" />
                  <div className="h-4 w-4/5 rounded bg-black/[0.06] dark:bg-white/[0.08]" />
                </div>
              </div>
            </main>
          }
        >
          <main className="flex-1 w-full max-w-[1160px] mx-auto px-5 sm:px-8 py-12 sm:py-16">
            <div key={routeToHash(route)} className="kestrel-page-enter">
              {route.type === 'bookmarks' && (
                <BookmarksView
                  posts={publishedPosts}
                  bookmarkedSlugs={bookmarkedSlugs}
                  onToggleBookmark={handleToggleBookmark}
                  onClearBookmarks={() => setBookmarkedSlugs([])}
                  onOpenArticle={handleOpenArticle}
                  onBrowseAll={() => navigate({ type: 'home' })}
                />
              )}

              {route.type === 'article' &&
                (activeArticle ? (
                  <ArticleView
                    post={activeArticle}
                    allPosts={publishedPosts}
                    focusMode={focusMode}
                    authorMode={authorMode}
                    isBookmarked={bookmarkedSlugs.includes(activeArticle.slug)}
                    onToggleBookmark={handleToggleBookmark}
                    onToggleFocusMode={() => setFocusMode((f) => !f)}
                    onBack={() => navigate({ type: 'home' })}
                    onOpenArticle={handleOpenArticle}
                    onOpenBench={() => navigate({ type: 'lab-gear' })}
                    onEditPost={(slug) => navigate({ type: 'compose', editSlug: slug })}
                    onDeletePost={handleDeleteCustomPost}
                    onJumpToNewsletter={openSubscribeModal}
                  />
                ) : (
                  <div className="py-24 text-center rounded-2xl border border-black/[0.12] dark:border-white/[0.16] bg-[#F4F4F6] dark:bg-[#0D1B33]">
                    <h1 className="font-display text-2xl font-semibold mb-2 text-[#0A0A0C] dark:text-[#F5F5F7]">
                      Study not found
                    </h1>
                    <p className="text-sm text-[#5C5E66] dark:text-[#8E9099] mb-6">
                      No published study exists at that address.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate({ type: 'home' })}
                      className="px-5 py-2.5 text-xs font-semibold rounded-xl bg-[#0052FF] hover:bg-[#0041CC] text-white dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] dark:text-white transition-colors cursor-pointer"
                    >
                      Return to Index
                    </button>
                  </div>
                ))}

              {route.type === 'series' && (
                <SeriesView posts={publishedPosts} onOpenArticle={handleOpenArticle} />
              )}

              {route.type === 'lab-gear' && (
                <LabGearView posts={publishedPosts} onOpenArticle={handleOpenArticle} />
              )}

              {route.type === 'archive' && (
                <ArchiveView
                  posts={allPosts}
                  bookmarkedSlugs={bookmarkedSlugs}
                  onToggleBookmark={handleToggleBookmark}
                  onOpenArticle={handleOpenArticle}
                  onEditDraft={(slug) => navigate({ type: 'compose', editSlug: slug })}
                />
              )}

              {route.type === 'about' && <AboutView />}

              {route.type === 'privacy' && (
                <LegalView mode="privacy" onSwitchMode={(m) => navigate({ type: m })} />
              )}

              {route.type === 'terms' && (
                <LegalView mode="terms" onSwitchMode={(m) => navigate({ type: m })} />
              )}

              {route.type === 'sitemap' && (
                <SitemapView
                  posts={publishedPosts}
                  onNavigate={navigate}
                  onOpenArticle={handleOpenArticle}
                />
              )}

              {route.type === 'compose' && (
                <ComposerView
                  existingPost={editingPost}
                  drafts={draftPosts}
                  allPosts={allPosts}
                  onSelectDraft={(slug) => navigate({ type: 'compose', editSlug: slug })}
                  onSave={handleSaveCustomPost}
                  onCancel={() =>
                    editingPost && !editingPost.draft
                      ? navigate({ type: 'article', slug: editingPost.slug })
                      : navigate({ type: 'home' })
                  }
                />
              )}
            </div>
          </main>

          {!isFocusReading && route.type !== 'compose' && (
            <NewsletterSection sourceRouteLabel={routeToHash(route)} authorMode={authorMode} />
          )}
        </Suspense>
      )}

      {!isFocusReading && (
        <Footer
          onNavigate={navigate}
          onOpenConfig={() => setConfigOpen(true)}
          onSubscribeClick={openSubscribeModal}
          showAuthorTools={authorMode || route.type === 'compose'}
          onExitAuthorMode={() => {
            setAuthorMode(false);
            try {
              sessionStorage.removeItem(AUTHOR_MODE_KEY);
            } catch {
              // ignore
            }
            if (route.type === 'compose') {
              navigate({ type: 'home' });
            }
          }}
        />
      )}

      <Suspense fallback={null}>
        {searchOpen && (
          <SearchModal
            isOpen={searchOpen}
            onClose={() => setSearchOpen(false)}
            posts={publishedPosts}
            onSelectArticle={handleOpenArticle}
          />
        )}

        {configOpen && (
          <SiteConfigModal
            isOpen={configOpen}
            onClose={() => setConfigOpen(false)}
            posts={publishedPosts}
            onOpenComposer={() => {
              setConfigOpen(false);
              navigate({ type: 'compose' });
            }}
          />
        )}

        {subscribeOpen && (
          <SubscribeModal
            isOpen={subscribeOpen}
            onClose={() => setSubscribeOpen(false)}
            sourceRouteLabel={routeToHash(route)}
            initialEmail={subscribeInitialEmail}
          />
        )}
      </Suspense>
    </div>
  );
}
