import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  FlaskConical,
  Globe,
  Image as ImageIcon,
  Layers,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  WebSearchImageItem,
  WebSearchResponse,
  WebSearchResultItem,
} from '../core/webSearch';
import editorialHeroImg from '../assets/images/sim_editorial_hero_1796471801942.jpg';

interface BuiltinMobileSitesProps {
  currentUrl: string;
  onNavigate: (url: string) => void;
  onNotify: (title: string, body: string) => void;
  onFocusSearchBar?: () => void;
}

type SearchTab = 'all' | 'images' | 'sites';

const GALLERY_CARDS = [
  {
    title: 'Grade-5 Titanium Architecture',
    tag: 'Material Study',
    summary: 'Precision chamfered edges with balanced thermal dispersion and micro-blasted matte finish.',
  },
  {
    title: 'Liquid Glass Optics',
    tag: 'UI System',
    summary: 'Adaptive refraction layers respond smoothly to scroll depth, media luminance, and hardware events.',
  },
  {
    title: '60 FPS Momentum Engine',
    tag: 'Touch Physics',
    summary: 'Natural deceleration curves let one-finger drags glide across vertical feeds and horizontal shelves.',
  },
  {
    title: 'Localhost Ready Viewport',
    tag: 'Developer Mode',
    summary: 'Preview responsive React, Vite, and Next.js builds on ports 3000 or 5173 right inside the frame.',
  },
];

function formatCleanPath(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const domain = parsed.hostname.replace(/^www\./, '');
    const segments = parsed.pathname
      .split('/')
      .filter(Boolean)
      .slice(0, 2)
      .map((seg) => decodeURIComponent(seg));
    return segments.length > 0 ? `${domain} › ${segments.join(' › ')}` : domain;
  } catch {
    return rawUrl;
  }
}

function SiteFavicon({ src, domain }: { src: string; domain: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <span className="w-5 h-5 rounded-full bg-white/10 border border-white/10 flex items-center justify-center shrink-0">
        <Globe className="w-3 h-3 text-sky-400" />
      </span>
    );
  }

  return (
    <span className="w-5 h-5 rounded-full bg-white/95 border border-white/15 overflow-hidden flex items-center justify-center shrink-0">
      <img
        src={src}
        alt={`${domain} icon`}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-3.5 h-3.5 object-contain"
      />
    </span>
  );
}

function MobileLiveSearchPage({
  query,
  onNavigate,
}: {
  query: string;
  onNavigate: (url: string) => void;
}) {
  const [results, setResults] = useState<WebSearchResultItem[]>([]);
  const [images, setImages] = useState<WebSearchImageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<SearchTab>('all');
  const [selectedImage, setSelectedImage] = useState<WebSearchImageItem | null>(null);
  const [searchDraft, setSearchDraft] = useState(query);

  useEffect(() => {
    setSearchDraft(query);
    setSelectedImage(null);
    setSearchError(null);
    setResults([]);
    setImages([]);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 5500);
    let cancelled = false;
    const cleanQuery = query.trim() || 'iphone 18 pro max';

    async function runSearch() {
      setLoading(true);
      try {
        let data: WebSearchResponse | null = null;
        if (window.electronAPI?.webSearch) {
          data = await window.electronAPI.webSearch(cleanQuery);
        } else {
          const res = await fetch(
            `/api/web-search?q=${encodeURIComponent(cleanQuery)}`,
            { signal: controller.signal }
          );
          if (!res.ok) {
            throw new Error(`Search returned HTTP ${res.status}`);
          }
          data = (await res.json()) as WebSearchResponse;
        }

        if (cancelled || !data) return;
        setResults(Array.isArray(data.results) ? data.results : []);
        setImages(Array.isArray(data.images) ? data.images : []);
      } catch (err) {
        if (cancelled) return;
        setSearchError(
          err instanceof Error && err.name !== 'AbortError'
            ? err.message
            : 'Unable to fetch live search results right now.'
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    runSearch();
    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [query]);

  if (selectedImage) {
    return (
      <div className="min-h-full bg-[#090a0e] text-zinc-100 px-4 pt-3 pb-10 space-y-4">
        <button
          type="button"
          onClick={() => setSelectedImage(null)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-400 hover:text-sky-300"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to results
        </button>
        <div className="rounded-3xl overflow-hidden bg-zinc-900/90 border border-white/10 shadow-xl">
          <img
            src={selectedImage.fullUrl}
            alt={selectedImage.title}
            referrerPolicy="no-referrer"
            onError={(e) => {
              const el = e.currentTarget;
              if (el.src !== selectedImage.thumbUrl) {
                el.src = selectedImage.thumbUrl;
              }
            }}
            className="w-full max-h-[340px] object-contain bg-black"
          />
          <div className="p-4 space-y-3">
            <div>
              <p className="text-[11px] font-medium text-sky-400">{selectedImage.domain}</p>
              <p className="text-sm font-semibold text-white leading-snug mt-0.5">
                {selectedImage.title}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(selectedImage.pageUrl)}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-400 text-xs font-semibold text-white transition-colors"
            >
              Visit Real Website
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const cleanQuery = query.trim() || 'iphone 18 pro max';
  const featuredResult = results[0] ?? null;

  return (
    <div className="min-h-full bg-[#07080c] text-zinc-100 pb-10">
      {/* Modern Glass Sticky Search Header */}
      <div className="sticky top-0 z-20 bg-[#07080c]/88 backdrop-blur-xl border-b border-white/[0.06] px-4 pt-3 pb-3 space-y-2.5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (searchDraft.trim()) {
              onNavigate(searchDraft.trim());
            }
          }}
          className="relative flex items-center"
        >
          <label htmlFor="live-search-field" className="sr-only">
            Search the live web
          </label>
          <Search className="w-4 h-4 text-sky-400 absolute left-3.5 pointer-events-none" />
          <input
            id="live-search-field"
            type="text"
            value={searchDraft}
            onChange={(e) => setSearchDraft(e.target.value)}
            placeholder="Search real websites..."
            className="w-full rounded-full bg-white/[0.07] border border-white/12 pl-10 pr-20 py-2.5 text-[13px] font-medium text-white placeholder:text-zinc-500 focus:outline-none focus:border-sky-400/70 focus:bg-white/[0.1] transition-colors"
          />
          {searchDraft && (
            <button
              type="button"
              onClick={() => setSearchDraft('')}
              aria-label="Clear search query"
              className="absolute right-[52px] p-1 rounded-full text-zinc-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="submit"
            className="absolute right-1.5 px-3 py-1 rounded-full bg-sky-500 hover:bg-sky-400 text-[11px] font-semibold text-white transition-colors"
          >
            Go
          </button>
        </form>

        {/* Sleek iOS 26 Segmented Filter Strip */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Search categories">
            {[
              { id: 'all' as const, label: 'All', icon: Sparkles },
              { id: 'images' as const, label: 'Images', icon: ImageIcon },
              { id: 'sites' as const, label: 'Websites', icon: Layers },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all ${
                    isActive
                      ? 'bg-white text-zinc-950 shadow-sm'
                      : 'bg-white/[0.06] text-zinc-300 hover:bg-white/[0.12]'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onNavigate(`https://www.bing.com/search?q=${encodeURIComponent(cleanQuery)}`)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] text-[10px] font-medium text-zinc-300 shrink-0 transition-colors"
          >
            Live Bing
            <ArrowUpRight className="w-3 h-3 text-sky-400" />
          </button>
        </div>
      </div>

      <div className="px-4 pt-3.5 space-y-4">
        {loading ? (
          <div className="space-y-3" data-testid="search-loading-skeleton">
            <div className="h-[112px] rounded-3xl bg-white/[0.05] border border-white/[0.06] animate-pulse" />
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="rounded-2xl bg-white/[0.04] border border-white/[0.06] p-3.5 space-y-2.5 animate-pulse"
              >
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full bg-white/10" />
                  <div className="h-3 w-36 rounded bg-white/10" />
                </div>
                <div className="h-4 w-4/5 rounded bg-white/12" />
                <div className="h-3 w-full rounded bg-white/[0.06]" />
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* Top Real Images Shelf in All Tab or Full 2-Column Masonry in Images Tab */}
            {activeTab === 'images' && (
              <section className="space-y-2.5" data-testid="search-images-grid">
                {images.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    {images.map((img, idx) => (
                      <button
                        key={`${img.thumbUrl}-${idx}`}
                        type="button"
                        onClick={() => setSelectedImage(img)}
                        className="rounded-2xl overflow-hidden bg-zinc-900 border border-white/10 hover:border-sky-400/60 transition-all group text-left relative aspect-[4/3]"
                      >
                        <img
                          src={img.thumbUrl}
                          alt={img.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/90 via-black/45 to-transparent">
                          <p className="text-[10px] font-medium text-white truncate">{img.title}</p>
                          <p className="text-[9px] text-zinc-300 truncate">{img.domain}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-400 text-center py-8">
                    No images returned for "{cleanQuery}". Try switching to Websites.
                  </p>
                )}
              </section>
            )}

            {activeTab === 'all' && images.length > 0 && (
              <section className="space-y-2" data-testid="search-images-strip">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold tracking-tight text-zinc-200">
                    Visual Results
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('images')}
                    className="text-[11px] font-medium text-sky-400 hover:text-sky-300"
                  >
                    See all {images.length}
                  </button>
                </div>
                <div className="flex gap-2.5 overflow-x-auto ios-scroll-hide pb-0.5">
                  {images.slice(0, 10).map((img, idx) => (
                    <button
                      key={`${img.thumbUrl}-${idx}`}
                      type="button"
                      onClick={() => setSelectedImage(img)}
                      className="shrink-0 w-[124px] h-[96px] rounded-2xl overflow-hidden bg-zinc-900 border border-white/10 hover:border-sky-400/60 transition-all group text-left relative"
                    >
                      <img
                        src={img.thumbUrl}
                        alt={img.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute inset-x-0 bottom-0 px-2 py-1 text-[10px] font-medium text-white bg-gradient-to-t from-black/90 to-transparent truncate">
                        {img.domain}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Top Official Website Card (All Tab) */}
            {activeTab === 'all' && featuredResult && (
              <button
                type="button"
                onClick={() => onNavigate(featuredResult.url)}
                data-testid="search-top-website-card"
                className="w-full text-left rounded-3xl bg-gradient-to-br from-sky-500/16 via-white/[0.06] to-white/[0.03] border border-sky-400/25 hover:border-sky-400/55 p-4 transition-all group"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <SiteFavicon src={featuredResult.faviconUrl} domain={featuredResult.domain} />
                    <span className="text-[11px] font-medium text-sky-300 truncate">
                      {formatCleanPath(featuredResult.url)}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-500/20 text-[10px] font-semibold text-sky-200 shrink-0">
                    Top Site
                    <ArrowUpRight className="w-3 h-3" />
                  </span>
                </div>
                <h2 className="text-[15px] font-display font-semibold text-white mt-2 leading-snug group-hover:text-sky-300 transition-colors">
                  {featuredResult.title}
                </h2>
                <p className="text-xs text-zinc-300 mt-1.5 leading-relaxed line-clamp-2">
                  {featuredResult.snippet}
                </p>
              </button>
            )}

            {/* Direct Real-Web Search Result Cards */}
            {activeTab !== 'images' && (
              <div className="space-y-2.5" data-testid="search-results-list">
                {(activeTab === 'all' ? results.slice(1) : results).map((item, idx) => (
                  <button
                    key={`${item.url}-${idx}`}
                    type="button"
                    onClick={() => onNavigate(item.url)}
                    className="w-full text-left rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] hover:border-white/20 p-3.5 transition-all flex items-start gap-3 group"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <SiteFavicon src={item.faviconUrl} domain={item.domain} />
                        <span className="text-[11px] font-medium text-zinc-400 truncate">
                          {formatCleanPath(item.url)}
                        </span>
                      </div>
                      <h3 className="text-[13.5px] font-semibold text-sky-300 group-hover:text-sky-200 mt-1.5 leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-xs text-zinc-400 mt-1 leading-relaxed line-clamp-2">
                        {item.snippet}
                      </p>
                    </div>

                    {item.thumbnail ? (
                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-zinc-900 border border-white/10 shrink-0 self-center">
                        <img
                          src={item.thumbnail}
                          alt={item.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <span className="w-7 h-7 rounded-full bg-white/[0.06] group-hover:bg-sky-500/20 flex items-center justify-center shrink-0 self-center transition-colors">
                        <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400 group-hover:text-sky-300" />
                      </span>
                    )}
                  </button>
                ))}

                {results.length === 0 && (
                  <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-5 text-center space-y-3">
                    <p className="text-xs text-zinc-300">
                      {searchError || `No direct results returned for "${cleanQuery}".`}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate(`https://www.bing.com/search?q=${encodeURIComponent(cleanQuery)}`)
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-sky-500 hover:bg-sky-400 text-xs font-semibold text-white transition-colors"
                    >
                      Open Directly on Bing Web
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export const BuiltinMobileSites: React.FC<BuiltinMobileSitesProps> = ({
  currentUrl,
  onNavigate,
  onNotify,
  onFocusSearchBar,
}) => {
  const [labName, setLabName] = useState('');
  const [labEmail, setLabEmail] = useState('');
  const [labComment, setLabComment] = useState('');
  const [labSubmitted, setLabSubmitted] = useState(false);
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [noteText, setNoteText] = useState(
    'Design Review Notes\n- Verify iOS keyboard typing into real inputs\n- Test Touch / Drag momentum scrolling\n- Confirm Landscape viewport reflow'
  );

  if (currentUrl.startsWith('sim://search')) {
    const qIdx = currentUrl.indexOf('?q=');
    const query = qIdx !== -1 ? decodeURIComponent(currentUrl.slice(qIdx + 3)) : '';
    return <MobileLiveSearchPage query={query} onNavigate={onNavigate} />;
  }

  if (currentUrl === 'sim://lab') {
    return (
      <div className="min-h-full bg-zinc-950 text-zinc-100 px-4 pt-4 pb-8 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-sky-400 font-medium">Interactive Test Suite</p>
            <h1 className="text-lg font-display font-semibold tracking-tight text-white">
              Touch, Keyboard &amp; Swipe Lab
            </h1>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('sim://home')}
            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-zinc-200 transition-colors"
          >
            Home
          </button>
        </div>

        {/* Horizontal Swipe Shelf */}
        <section className="space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Horizontal Swipe Shelf</span>
            <span className="font-mono-tabular">
              Card {activeCardIndex + 1} / {GALLERY_CARDS.length}
            </span>
          </div>
          <div className="flex gap-3 overflow-x-auto ios-scroll-hide snap-x snap-mandatory pb-1">
            {GALLERY_CARDS.map((card, idx) => (
              <button
                key={card.title}
                type="button"
                onClick={() => setActiveCardIndex(idx)}
                className={`snap-start shrink-0 w-[260px] text-left rounded-2xl p-4 border transition-colors ${
                  activeCardIndex === idx
                    ? 'bg-zinc-900 border-sky-400/50'
                    : 'bg-zinc-900/60 border-white/10'
                }`}
              >
                <p className="text-[11px] text-sky-400 font-medium">{card.tag}</p>
                <h2 className="text-sm font-semibold text-white mt-1">{card.title}</h2>
                <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">{card.summary}</p>
              </button>
            ))}
          </div>
        </section>

        {/* Live Form Inputs for iOS Keyboard Testing */}
        <section className="rounded-2xl bg-zinc-900/75 border border-white/10 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-sky-400" />
            <h2 className="text-sm font-semibold text-white">Live Form &amp; Keyboard Target</h2>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setLabSubmitted(true);
              onNotify('Form Submitted', `Saved entry for ${labName || 'Simulator User'}`);
            }}
            className="space-y-3"
          >
            <div>
              <label htmlFor="lab-name" className="block text-xs text-zinc-400 mb-1">
                Full Name
              </label>
              <input
                id="lab-name"
                type="text"
                value={labName}
                onChange={(e) => {
                  setLabName(e.target.value);
                  setLabSubmitted(false);
                }}
                placeholder="Tap to open iOS keyboard..."
                className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-sky-400"
              />
            </div>
            <div>
              <label htmlFor="lab-email" className="block text-xs text-zinc-400 mb-1">
                Developer Email
              </label>
              <input
                id="lab-email"
                type="email"
                value={labEmail}
                onChange={(e) => {
                  setLabEmail(e.target.value);
                  setLabSubmitted(false);
                }}
                placeholder="alex@studio.dev"
                className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-sky-400"
              />
            </div>
            <div>
              <label htmlFor="lab-notes" className="block text-xs text-zinc-400 mb-1">
                Feedback Message
              </label>
              <textarea
                id="lab-notes"
                rows={3}
                value={labComment}
                onChange={(e) => {
                  setLabComment(e.target.value);
                  setLabSubmitted(false);
                }}
                placeholder="Type with the simulated keyboard..."
                className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-sky-400"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-sm font-semibold text-white transition-colors"
            >
              Submit Test Form
            </button>
          </form>

          {labSubmitted && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-500/15 border border-emerald-400/30 px-3 py-2 text-xs text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Submitted: {labName || 'Anonymous'} ({labEmail || 'no email'})</span>
            </div>
          )}
        </section>

        {/* Scroll Depth Cards */}
        <section className="space-y-2.5">
          <h2 className="text-xs font-medium text-zinc-400">Vertical Momentum Scroll Feed</h2>
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-2xl bg-zinc-900/50 border border-white/8 p-3.5 flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-xs font-medium text-zinc-200">
                  Viewport Checkpoint {idx + 1}
                </p>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Drag vertically in Touch / Drag Mode to test smooth inertia
                </p>
              </div>
              <span className="text-xs font-mono-tabular text-zinc-400">#{idx + 1}</span>
            </div>
          ))}
        </section>
      </div>
    );
  }

  if (currentUrl === 'sim://shop') {
    return (
      <div className="min-h-full bg-[#f5f5f7] text-zinc-900 pb-8">
        <div className="px-4 pt-3 pb-4 bg-white border-b border-zinc-200 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-zinc-500">Architectural Edition</p>
            <h1 className="text-lg font-display font-semibold text-zinc-950">Titanium Studio</h1>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('sim://home')}
            className="px-3 py-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-xs font-medium text-zinc-800"
          >
            Back
          </button>
        </div>

        <div className="p-4 space-y-5">
          <div className="rounded-3xl overflow-hidden bg-white border border-zinc-200 shadow-sm">
            <img
              src={editorialHeroImg}
              alt="Sunlit glass and brushed titanium architectural pavilion"
              referrerPolicy="no-referrer"
              className="w-full h-48 object-cover"
            />
            <div className="p-4 space-y-2">
              <p className="text-xs text-zinc-500">Pavilion 04 · Kyoto &amp; Cupertino</p>
              <h2 className="text-base font-display font-semibold text-zinc-950">
                Brushed Titanium &amp; Low-Iron Glass
              </h2>
              <p className="text-xs text-zinc-600 leading-relaxed">
                Designed to showcase crisp mobile typography, hairline surface dividers, and fluid horizontal browsing.
              </p>
              <button
                type="button"
                onClick={() =>
                  onNotify('Titanium Studio', 'Added Pavilion Study to your reading list')
                }
                className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-950 text-white text-xs font-medium"
              >
                Save Monograph
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (currentUrl === 'sim://notes') {
    return (
      <div className="min-h-full bg-[#121318] text-zinc-100 p-4 pb-8 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-display font-semibold text-white">Liquid Notes</h1>
          <button
            type="button"
            onClick={() => onNavigate('sim://home')}
            className="px-3 py-1.5 rounded-xl bg-white/10 text-xs font-medium text-zinc-200"
          >
            Done
          </button>
        </div>
        <textarea
          id="notes-pad"
          rows={12}
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          className="w-full rounded-2xl bg-zinc-900/90 border border-white/10 p-3.5 text-sm leading-relaxed text-zinc-100 focus:outline-none focus:border-sky-400"
        />
      </div>
    );
  }

  // Default: Ultra-clean minimal start view ("Search on mobile" only)
  return (
    <div className="h-full min-h-full w-full bg-[#08090c] flex items-center justify-center px-6 pb-6">
      <button
        type="button"
        onClick={onFocusSearchBar}
        className="text-center group focus:outline-none"
      >
        <span className="text-base font-display font-medium tracking-tight text-zinc-400 group-hover:text-zinc-200 transition-colors">
          Search on mobile
        </span>
      </button>
    </div>
  );
};
