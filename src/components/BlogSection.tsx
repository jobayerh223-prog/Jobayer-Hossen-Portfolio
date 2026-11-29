import React, { useState, useEffect, useRef, useLayoutEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowUpRight,
  Clock,
  ChevronDown,
  Search,
  RefreshCw,
  ExternalLink,
  Play,
} from 'lucide-react';
import {
  DEFAULT_FACEBOOK_PAGE_URL,
  buildSociableKitIframeUrl,
  fetchFacebookFeed,
  resolveSociableKitWidgetId,
  type FacebookFeedResponse,
  type FacebookPostItem,
} from '../../lib/facebookFeed.ts';

interface BlogSectionProps {
  onSelectPost: (post: FacebookPostItem) => void;
}

function deterministicJitter(index: number, factor: number, seed: number) {
  const r = 43758.5453 * Math.sin((index + 1) * 12.9898 + 78.233 * seed);
  return (2 * (r - Math.floor(r)) - 1) * factor;
}

function getCollapsedX(index: number) {
  const step = Math.floor(index / 2) + 1;
  const dir = index % 2 === 0 ? 1 : -1;
  const jitter = deterministicJitter(index, 0.15, 1);
  return `${dir * step * 0.4 + jitter}rem`;
}

const SPREAD_X = [0, -11.5, 11.5, -21, 21];
const SPREAD_Y = [-2.8, -1.4, -1.4, 2, 2];
const SPREAD_ROTATE = [0, -7, 7, -18, 18];

const FacebookIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M22 12.06C22 6.504 17.523 2 12 2S2 6.504 2 12.06c0 5.022 3.657 9.184 8.438 9.94v-7.03H7.898v-2.91h2.54V9.845c0-2.522 1.492-3.915 3.777-3.915 1.094 0 2.238.197 2.238.197v2.476h-1.26c-1.243 0-1.63.775-1.63 1.57v1.887h2.773l-.443 2.91h-2.33V22C18.343 21.244 22 17.082 22 12.06Z" />
  </svg>
);

interface StackCardProps {
  post: FacebookPostItem;
  index: number;
  total: number;
  isExpanded: boolean;
  isMobile: boolean;
  isActive: boolean;
  onActivate: (idx: number | null) => void;
  onExpand: () => void;
  onSelectPost: (post: FacebookPostItem) => void;
}

const StackCard: React.FC<StackCardProps> = ({
  post,
  index,
  total,
  isExpanded,
  isMobile,
  isActive,
  onActivate,
  onExpand,
  onSelectPost,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [pillHovered, setPillHovered] = useState(false);
  const [coverSrc, setCoverSrc] = useState<string | null>(post.image);
  const [avatarSrc, setAvatarSrc] = useState<string>(
    post.authorAvatar || '/assets/aistudio/image_5c88b4ea.png'
  );
  const pillLabelRef = useRef<HTMLSpanElement>(null);
  const [pillWidth, setPillWidth] = useState(124);

  useEffect(() => {
    setCoverSrc(post.image);
    setAvatarSrc(post.authorAvatar || '/assets/aistudio/image_5c88b4ea.png');
  }, [post.id, post.image, post.authorAvatar]);

  const isCardActive = isHovered || (isMobile && isActive);
  const isPillActive = isCardActive || pillHovered;
  const isFeatured = index === 0;

  useLayoutEffect(() => {
    if (pillLabelRef.current) {
      setPillWidth(Math.ceil(pillLabelRef.current.scrollWidth + 48));
    }
  }, [post.formattedDate]);

  const handleCardClick = useCallback(() => {
    if (isMobile) {
      if (!isExpanded) {
        onExpand();
        onActivate(index);
        return;
      }
      if (!isActive) {
        onActivate(index);
        return;
      }
      onSelectPost(post);
      return;
    }
    onSelectPost(post);
  }, [isMobile, isExpanded, isActive, index, post, onExpand, onActivate, onSelectPost]);

  const cardX = isExpanded ? `${SPREAD_X[index] ?? 0}rem` : getCollapsedX(index);
  const cardY = isExpanded ? `${SPREAD_Y[index] ?? 0}rem` : `${deterministicJitter(index, 0.1, 2)}rem`;
  const cardRotate = isExpanded ? `${SPREAD_ROTATE[index] ?? 0}deg` : `${deterministicJitter(index, 6, 3)}deg`;
  const cardScale = isExpanded ? (isCardActive ? 1.04 : 1) : (isCardActive ? 1 : 0.94);
  const cardZIndex = isCardActive ? total + 15 : total - index;

  return (
    <motion.article
      onMouseEnter={isMobile ? undefined : () => setIsHovered(true)}
      onMouseLeave={isMobile ? undefined : () => setIsHovered(false)}
      onClick={handleCardClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectPost(post);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`Open Facebook post: ${post.title}`}
      animate={{
        x: cardX,
        y: cardY,
        rotate: cardRotate,
        scale: cardScale,
      }}
      transition={{
        type: 'spring',
        stiffness: 220,
        damping: 22,
        mass: 0.55,
      }}
      style={{ zIndex: cardZIndex }}
      className={`group absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col overflow-hidden rounded-4xl border transition-[height,box-shadow] duration-300 w-64 sm:w-72 cursor-pointer select-none ${
        isCardActive ? 'h-[26rem] sm:h-[28.5rem]' : 'h-[25rem] sm:h-[27.5rem]'
      } ${
        isFeatured
          ? 'border-slate-800 bg-slate-950 text-white shadow-[0_24px_55px_rgba(153,41,234,0.22)]'
          : 'bg-white/95 backdrop-blur-md border-slate-200/90 text-slate-900 shadow-[0_14px_38px_rgba(0,0,0,0.08)] hover:border-[#9929ea]/40'
      }`}
    >
      {/* Expanding CTA Pill */}
      <div
        className="absolute top-4 right-4 z-20 inline-flex"
        onClick={(e) => {
          e.stopPropagation();
          onSelectPost(post);
        }}
        onMouseEnter={() => setPillHovered(true)}
        onMouseLeave={() => setPillHovered(false)}
      >
        <span className="sr-only">View Facebook Post</span>
        <motion.span
          aria-hidden="true"
          animate={{ width: isPillActive ? pillWidth : 36 }}
          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
          className={`relative inline-flex h-9 items-center justify-end overflow-hidden rounded-full shadow-sm cursor-pointer transition-colors duration-200 ${
            isFeatured
              ? 'bg-gradient-to-r from-[#9929ea] to-[#ff5fcf] text-white'
              : isPillActive
              ? 'bg-slate-900 text-white'
              : 'bg-white/90 backdrop-blur-xs text-slate-800 hover:bg-slate-900 hover:text-white'
          }`}
        >
          <motion.span
            ref={pillLabelRef}
            animate={{
              opacity: isPillActive ? 1 : 0,
              filter: isPillActive ? 'blur(0px)' : 'blur(4px)',
              x: isPillActive ? 0 : -2,
            }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            className="pointer-events-none absolute left-3.5 whitespace-nowrap text-xs font-bold tracking-tight"
          >
            Read Post
          </motion.span>

          <motion.span
            animate={{
              scale: isPillActive ? 1.08 : 1,
              rotate: isPillActive ? 45 : 0,
            }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full"
          >
            <ArrowUpRight className="size-4.5" />
          </motion.span>
        </motion.span>
      </div>

      {/* Post Media Cover — 70% of card height */}
      <div className="h-[72%] w-full shrink-0 pt-2.5 px-2.5 sm:pt-3 sm:px-3">
        <div className="relative h-full w-full overflow-hidden rounded-3xl bg-slate-900/10">
          {coverSrc ? (
            <img
              src={coverSrc}
              alt={post.title}
              loading="lazy"
              onError={() => {
                if (post.fallbackImage && coverSrc !== post.fallbackImage) {
                  setCoverSrc(post.fallbackImage);
                } else {
                  setCoverSrc(null);
                }
              }}
              className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#9929ea]/20 via-slate-900/10 to-[#ff5fcf]/20 flex items-center justify-center">
              <FacebookIcon className="w-10 h-10 text-[#1877F2]/80" />
            </div>
          )}

          {post.mediaType === 'video' && (
            <span
              aria-label="Video post"
              className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-950/80 backdrop-blur-xs text-white text-[10px] font-semibold"
            >
              <Play className="w-2.5 h-2.5 fill-current" />
              <span>Video</span>
            </span>
          )}

          {post.mediaType === 'album' && post.images.length > 1 && (
            <span
              aria-label={`${post.images.length} images`}
              className="absolute bottom-2.5 left-2.5 inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-950/80 backdrop-blur-xs text-white text-[10px] font-semibold tabular-nums"
            >
              1 / {post.images.length}
            </span>
          )}
        </div>
      </div>

      {/* Post Content & Author — remaining 30% of card */}
      <div className="h-[28%] w-full px-4 pt-2.5 pb-3 sm:px-4.5 flex flex-col justify-between min-h-0">
        <div className="space-y-1 min-w-0">
          <div
            className={`flex items-center gap-1.5 text-[10.5px] font-medium ${
              isFeatured ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            <FacebookIcon className="w-3 h-3 text-[#1877F2] shrink-0" />
            <span>Facebook</span>
            <span aria-hidden="true">·</span>
            <Clock className="w-2.5 h-2.5 shrink-0" />
            <span className="truncate">{post.formattedDate}</span>
          </div>

          <h3
            className={`font-display font-bold text-sm sm:text-[15px] leading-snug line-clamp-2 tracking-tight transition-colors ${
              isFeatured
                ? 'text-white group-hover:text-[#ff5fcf]'
                : 'text-slate-900 group-hover:text-[#9929ea]'
            }`}
          >
            {post.title}
          </h3>
        </div>

        {/* Author Footer */}
        <div
          className={`pt-2 border-t flex items-center justify-between text-xs shrink-0 ${
            isFeatured ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-600'
          }`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <img
              src={avatarSrc}
              alt={post.authorName || 'Jobayer Hossen'}
              referrerPolicy="no-referrer"
              onError={() => setAvatarSrc('/assets/aistudio/image_5c88b4ea.png')}
              className="w-4.5 h-4.5 rounded-full object-cover object-top shrink-0"
            />
            <span className="font-semibold text-[11px] truncate">
              {post.authorName || 'Jobayer Hossen'}
            </span>
          </div>

          <span
            className={`text-[10px] font-bold whitespace-nowrap ${
              isFeatured ? 'text-[#ff5fcf]' : 'text-[#9929ea]'
            }`}
          >
            {isFeatured ? 'Latest' : 'Post ↗'}
          </span>
        </div>
      </div>
    </motion.article>
  );
};

interface StandbyDeckProps {
  pageUrl: string;
  loading: boolean;
  isExpanded: boolean;
  isMobile: boolean;
  onExpand: () => void;
}

const StandbyDeck: React.FC<StandbyDeckProps> = ({
  pageUrl,
  loading,
  isExpanded,
  isMobile,
  onExpand,
}) => {
  const [frontHovered, setFrontHovered] = useState(false);

  const slots = [0, 1, 2, 3, 4];

  return (
    <div className="relative h-[25rem] w-full max-w-5xl sm:h-[28rem]">
      {slots.map((index) => {
        const isFeatured = index === 0;
        const cardX = isExpanded ? `${SPREAD_X[index] ?? 0}rem` : getCollapsedX(index);
        const cardY = isExpanded ? `${SPREAD_Y[index] ?? 0}rem` : `${deterministicJitter(index, 0.1, 2)}rem`;
        const cardRotate = isExpanded ? `${SPREAD_ROTATE[index] ?? 0}deg` : `${deterministicJitter(index, 6, 3)}deg`;
        const cardScale = isExpanded ? (isFeatured && frontHovered ? 1.04 : 1) : (isFeatured ? 1 : 0.94);
        const cardZIndex = isFeatured ? 20 : 5 - index;

        if (isFeatured) {
          return (
            <motion.article
              key="featured-slot"
              onMouseEnter={isMobile ? undefined : () => setFrontHovered(true)}
              onMouseLeave={isMobile ? undefined : () => setFrontHovered(false)}
              onClick={() => {
                if (isMobile && !isExpanded) {
                  onExpand();
                }
              }}
              animate={{
                x: cardX,
                y: cardY,
                rotate: cardRotate,
                scale: cardScale,
              }}
              transition={{
                type: 'spring',
                stiffness: 220,
                damping: 22,
                mass: 0.55,
              }}
              style={{ zIndex: cardZIndex }}
              className={`group absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col justify-between rounded-4xl border border-slate-800 bg-slate-950 text-white shadow-[0_24px_55px_rgba(153,41,234,0.22)] p-4 sm:p-5 transition-[height,box-shadow] duration-300 w-64 sm:w-72 select-none ${
                frontHovered ? 'h-[24rem] sm:h-[26.5rem]' : 'h-[23rem] sm:h-[25.5rem]'
              }`}
            >
              {/* Top-Right Expanding CTA Pill */}
              <a
                href={pageUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open Jobayer Hossen Facebook page"
                className="absolute top-3.5 right-3.5 z-20 inline-flex"
              >
                <motion.span
                  animate={{ width: frontHovered ? 122 : 36 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                  className="relative inline-flex h-9 items-center justify-end overflow-hidden rounded-full bg-gradient-to-r from-[#9929ea] to-[#ff5fcf] text-white shadow-sm"
                >
                  <motion.span
                    animate={{
                      opacity: frontHovered ? 1 : 0,
                      filter: frontHovered ? 'blur(0px)' : 'blur(4px)',
                      x: frontHovered ? 0 : -2,
                    }}
                    transition={{ type: 'spring', stiffness: 300, damping: 28 }}
                    className="pointer-events-none absolute left-3.5 whitespace-nowrap text-xs font-bold tracking-tight"
                  >
                    View Posts
                  </motion.span>
                  <motion.span
                    animate={{
                      scale: frontHovered ? 1.08 : 1,
                      rotate: frontHovered ? 45 : 0,
                    }}
                    transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                    className="relative flex size-9 shrink-0 items-center justify-center rounded-full"
                  >
                    <ArrowUpRight className="size-4.5" />
                  </motion.span>
                </motion.span>
              </a>

              {/* Cover Media */}
              <div className="relative overflow-hidden rounded-2xl aspect-[16/10] w-full bg-gradient-to-br from-[#9929ea]/25 via-slate-900 to-[#1877F2]/30 border border-slate-800/80 flex items-center justify-center">
                {loading ? (
                  <div className="w-10 h-10 rounded-full border-2 border-[#ff5fcf]/40 border-t-[#ff5fcf] animate-spin" />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-center px-4">
                    <div className="w-11 h-11 rounded-2xl bg-[#1877F2] text-white flex items-center justify-center shadow-lg shadow-[#1877F2]/30">
                      <FacebookIcon className="w-6 h-6" />
                    </div>
                    <span className="text-[11px] font-semibold text-slate-300 tracking-wide">
                      @jobayerhossenmunna
                    </span>
                  </div>
                )}
              </div>

              {/* Card Body */}
              <div className="mt-3.5 flex-1 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                    <FacebookIcon className="w-3.5 h-3.5 text-[#1877F2]" />
                    <span>Facebook Posts</span>
                    <span aria-hidden="true">·</span>
                    <span>{loading ? 'Syncing...' : 'Auto-Sync'}</span>
                  </div>

                  <h3 className="font-display font-bold text-base sm:text-lg leading-snug tracking-tight text-white">
                    {loading ? 'Loading Latest Post...' : 'Latest Facebook Post'}
                  </h3>

                  <p className="text-xs leading-relaxed text-slate-300/85 line-clamp-3">
                    {loading
                      ? 'Checking @jobayerhossenmunna for new updates...'
                      : 'Unable to load Facebook posts right now. Click Sync Latest or open the page directly.'}
                  </p>
                </div>

                {/* Author Footer */}
                <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                  <div className="flex items-center gap-2 min-w-0">
                    <img
                      src="/assets/aistudio/image_5c88b4ea.png"
                      alt="Jobayer Hossen"
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 rounded-full object-cover object-top shrink-0"
                    />
                    <span className="font-semibold text-[11px] truncate text-slate-200">
                      Jobayer Hossen
                    </span>
                  </div>

                  <a
                    href={pageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10px] font-bold text-[#ff5fcf] hover:underline whitespace-nowrap"
                  >
                    Open Page ↗
                  </a>
                </div>
              </div>
            </motion.article>
          );
        }

        // Subtle fanned card slots behind the featured card preserving the exact original deck silhouette
        return (
          <motion.div
            key={`standby-slot-${index}`}
            aria-hidden="true"
            animate={{
              x: cardX,
              y: cardY,
              rotate: cardRotate,
              scale: cardScale,
            }}
            transition={{
              type: 'spring',
              stiffness: 220,
              damping: 22,
              mass: 0.55,
            }}
            style={{ zIndex: cardZIndex }}
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col justify-between rounded-4xl border border-slate-200/90 bg-white/95 backdrop-blur-md text-slate-900 shadow-[0_14px_38px_rgba(0,0,0,0.08)] p-4 sm:p-5 w-64 sm:w-72 h-[23rem] sm:h-[25.5rem]"
          >
            <div className="relative overflow-hidden rounded-2xl aspect-[16/10] w-full bg-gradient-to-br from-slate-100 via-slate-50 to-slate-100 flex items-center justify-center">
              <FacebookIcon className="w-8 h-8 text-slate-300" />
            </div>

            <div className="mt-3.5 flex-1 flex flex-col justify-between">
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <FacebookIcon className="w-3.5 h-3.5 text-slate-300" />
                  <span>Post #{index + 1}</span>
                </div>
                <div className="space-y-2">
                  <div className="h-3.5 w-4/5 rounded-full bg-slate-200/80" />
                  <div className="h-3.5 w-3/5 rounded-full bg-slate-200/60" />
                </div>
                <div className="space-y-1.5 pt-1">
                  <div className="h-2.5 w-full rounded-full bg-slate-100" />
                  <div className="h-2.5 w-5/6 rounded-full bg-slate-100" />
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src="/assets/aistudio/image_5c88b4ea.png"
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 rounded-full object-cover object-top shrink-0 opacity-75"
                  />
                  <span className="font-semibold text-[11px] truncate">Jobayer Hossen</span>
                </div>
                <span className="text-[10px] font-semibold text-slate-400">Auto-Sync</span>
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
};

export const BlogSection: React.FC<BlogSectionProps> = ({ onSelectPost }) => {
  const [feed, setFeed] = useState<FacebookFeedResponse>({
    mode: 'unconfigured',
    pageUrl: DEFAULT_FACEBOOK_PAGE_URL,
    posts: [],
    syncedAt: '',
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const [isExpanded, setIsExpanded] = useState(false);
  const [activeCardIndex, setActiveCardIndex] = useState<number | null>(null);
  const [showAllPosts, setShowAllPosts] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobile, setIsMobile] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const gridSectionRef = useRef<HTMLDivElement>(null);

  const widgetId = resolveSociableKitWidgetId(import.meta.env.VITE_SOCIABLEKIT_WIDGET_ID);

  const loadFeed = useCallback(
    async (forceRefresh = false) => {
      if (forceRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      try {
        const payload = await fetchFacebookFeed(forceRefresh, widgetId);
        setFeed(payload);
      } catch {
        // Keep current state cleanly without throwing
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [widgetId]
  );

  useEffect(() => {
    void loadFeed(false);
    // Periodically check for newly published Facebook posts every 5 minutes
    const timer = window.setInterval(() => {
      void loadFeed(false);
    }, 5 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [loadFeed]);

  // Responsive breakpoint detector
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Collapse stack on outside pointer click on mobile
  useEffect(() => {
    if (!isMobile || !isExpanded) return;
    const handleOutsideClick = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsExpanded(false);
        setActiveCardIndex(null);
      }
    };
    document.addEventListener('pointerdown', handleOutsideClick);
    return () => document.removeEventListener('pointerdown', handleOutsideClick);
  }, [isMobile, isExpanded]);

  const handleToggleExploreMore = () => {
    setShowAllPosts((prev) => {
      const next = !prev;
      if (next) {
        setTimeout(() => {
          gridSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 120);
      }
      return next;
    });
  };

  const hasLivePosts = feed.posts.length > 0;

  const filteredPosts = feed.posts.filter((post) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      post.title.toLowerCase().includes(q) ||
      post.message.toLowerCase().includes(q) ||
      post.formattedDate.toLowerCase().includes(q)
    );
  });

  return (
    <section
      id="blog"
      className="relative py-10 sm:py-14 bg-gradient-to-b from-white via-slate-50/50 to-white overflow-hidden"
    >
      {/* Ambient background glow matching original section */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[400px] bg-gradient-to-tr from-[#9929ea]/8 via-[#ff5fcf]/6 to-transparent rounded-full blur-3xl opacity-70"
      />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-8">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-display font-black tracking-tight text-slate-900 leading-tight">
            Latest from{' '}
            <span className="bg-gradient-to-r from-[#9929ea] to-[#ff5fcf] bg-clip-text text-transparent">
              Facebook
            </span>
          </h2>
        </div>

        {/* Interactive Fanned Card Deck (matches original blog card aesthetic) */}
        <div className="relative mt-4 sm:mt-6">
          <div
            ref={containerRef}
            className="flex h-[30rem] sm:h-[34rem] items-center justify-center select-none"
            onMouseEnter={isMobile ? undefined : () => setIsExpanded(true)}
            onMouseLeave={
              isMobile
                ? undefined
                : () => {
                    setIsExpanded(false);
                    setActiveCardIndex(null);
                  }
            }
            onClick={
              isMobile
                ? () => {
                    if (!isExpanded) setIsExpanded(true);
                  }
                : undefined
            }
          >
            {hasLivePosts ? (
              <div className="relative h-[27rem] w-full max-w-5xl sm:h-[30rem]">
                {feed.posts.slice(0, 5).map((post, index) => (
                  <StackCard
                    key={post.id}
                    post={post}
                    index={index}
                    total={Math.min(feed.posts.length, 5)}
                    isExpanded={isExpanded}
                    isMobile={isMobile}
                    isActive={activeCardIndex === index}
                    onActivate={setActiveCardIndex}
                    onExpand={() => setIsExpanded(true)}
                    onSelectPost={onSelectPost}
                  />
                ))}
              </div>
            ) : loading ? (
              <StandbyDeck
                pageUrl={feed.pageUrl}
                loading={loading}
                isExpanded={isExpanded}
                isMobile={isMobile}
                onExpand={() => setIsExpanded(true)}
              />
            ) : (
              <div className="w-full max-w-5xl h-[29rem] sm:h-[32rem] rounded-4xl border border-slate-200/90 bg-white shadow-[0_14px_38px_rgba(0,0,0,0.08)] overflow-hidden">
                <iframe
                  src={buildSociableKitIframeUrl(widgetId)}
                  title="Latest Facebook Posts from Jobayer Hossen"
                  loading="lazy"
                  className="w-full h-full border-0 bg-white"
                />
              </div>
            )}
          </div>

          {/* Action Row under Deck */}
          <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
            {hasLivePosts ? (
              <motion.button
                type="button"
                onClick={handleToggleExploreMore}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="group inline-flex items-center gap-2.5 px-7 py-3 rounded-full bg-slate-900 text-white hover:bg-slate-800 shadow-[0_8px_25px_rgba(0,0,0,0.12)] transition-all cursor-pointer font-bold text-sm whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9929ea]"
              >
                <FacebookIcon className="w-4 h-4 text-[#ff5fcf]" />
                <span>
                  {showAllPosts
                    ? 'Hide Posts'
                    : `Explore All Posts (${feed.posts.length})`}
                </span>
                <motion.div
                  animate={{ rotate: showAllPosts ? 180 : 0 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                >
                  <ChevronDown className="w-4 h-4 text-slate-300 group-hover:text-white transition-colors" />
                </motion.div>
              </motion.button>
            ) : (
              <a
                href={feed.pageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 px-7 py-3 rounded-full bg-slate-900 text-white hover:bg-slate-800 shadow-[0_8px_25px_rgba(0,0,0,0.12)] transition-all font-bold text-sm whitespace-nowrap"
              >
                <FacebookIcon className="w-4 h-4 text-[#1877F2]" />
                <span>Visit @jobayerhossenmunna</span>
                <ExternalLink className="w-4 h-4 text-slate-300" />
              </a>
            )}

            <button
              type="button"
              onClick={() => void loadFeed(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:text-slate-900 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Checking...' : 'Sync Latest'}</span>
            </button>
          </div>

          {/* Expanded Grid of Live Facebook Post Cards */}
          <AnimatePresence>
            {hasLivePosts && showAllPosts && (
              <motion.div
                ref={gridSectionRef}
                initial={{ opacity: 0, height: 0, y: 24 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0, y: 16 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="mt-10 pt-8 border-t border-slate-200/80 overflow-hidden"
              >
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-6">
                  <a
                    href={feed.pageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-slate-800 hover:text-[#9929ea] transition-colors"
                  >
                    <FacebookIcon className="w-4 h-4 text-[#1877F2]" />
                    <span>facebook.com/jobayerhossenmunna</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  <div className="relative min-w-[220px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search Facebook posts..."
                      className="w-full pl-9 pr-4 py-2 text-xs rounded-full border border-slate-200 bg-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#9929ea]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredPosts.map((post) => (
                    <article
                      key={post.id}
                      onClick={() => onSelectPost(post)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectPost(post);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      aria-label={`Open Facebook post: ${post.title}`}
                      className="group bg-white rounded-3xl border border-slate-200/90 hover:border-[#9929ea]/40 overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col cursor-pointer"
                    >
                      <div className="relative overflow-hidden aspect-[16/10] w-full bg-slate-100">
                        {post.image ? (
                          <img
                            src={post.image}
                            alt={post.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-[#9929ea]/15 via-slate-100 to-[#ff5fcf]/15 flex items-center justify-center">
                            <FacebookIcon className="w-10 h-10 text-[#1877F2]/80" />
                          </div>
                        )}
                      </div>

                      <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                        <div className="space-y-2">
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <FacebookIcon className="w-3.5 h-3.5 text-[#1877F2]" />
                            <span>Facebook</span>
                            <span aria-hidden="true">·</span>
                            <Clock className="w-3 h-3" />
                            <span>{post.formattedDate}</span>
                          </div>
                          <h3 className="font-display font-bold text-base text-slate-900 group-hover:text-[#9929ea] transition-colors line-clamp-2 leading-snug">
                            {post.title}
                          </h3>
                          <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                            {post.message}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <img
                              src="/assets/aistudio/image_5c88b4ea.png"
                              alt="Jobayer Hossen"
                              referrerPolicy="no-referrer"
                              className="w-5 h-5 rounded-full object-cover object-top shrink-0"
                            />
                            <span className="font-semibold text-slate-700 truncate">
                              Jobayer Hossen
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-1 font-bold text-[#9929ea] whitespace-nowrap">
                            <span>Read Post</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>

                {filteredPosts.length === 0 && (
                  <div className="text-center py-10 text-slate-500 text-sm">
                    No Facebook posts match your search.
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};
