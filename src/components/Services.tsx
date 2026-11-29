import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Share2,
  Zap,
  Layout,
  Film,
  Sparkles,
  CheckCircle2,
  Play,
} from 'lucide-react';
import { SERVICES_DATA, type ServiceItem } from '../data/portfolioData.ts';
import type { ServiceRecord } from '../types/cms.ts';

interface ServicesProps {
  services?: ServiceRecord[];
  onSelectService: (service: ServiceItem) => void;
}

const SERVICE_META = [
  {
    caption: 'Growth Core',
    badgeColor: 'text-[#ff5fcf] bg-[#ff5fcf]/10 border-[#ff5fcf]/30',
    icon: Share2,
  },
  {
    caption: 'Autonomous Engine',
    badgeColor: 'text-[#9929ea] bg-[#9929ea]/10 border-[#9929ea]/30',
    icon: Zap,
  },
  {
    caption: 'Brand Systems',
    badgeColor: 'text-pink-600 bg-pink-50 border-pink-200',
    icon: Layout,
  },
  {
    caption: 'Media Multiplier',
    badgeColor: 'text-purple-600 bg-purple-50 border-purple-200',
    icon: Film,
  },
];

const DEFAULT_SERVICE_MEDIA = [
  '/src/assets/images/portfolio_social_growth_1794063322459.jpg',
  '/src/assets/images/portfolio_ai_automation_1794063324207.jpg',
  '/src/assets/images/portfolio_brand_identity_1794063324689.jpg',
  '/src/assets/images/blog_content_strategy_1794063323736.jpg',
];

function getVideoEmbedUrl(url: string): string | null {
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch) {
    return `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&mute=1&loop=1&playlist=${ytMatch[1]}&controls=0&rel=0`;
  }
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch) {
    return `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1&muted=1&loop=1&background=1`;
  }
  return null;
}

function isDirectVideoUrl(url: string, mediaType?: 'image' | 'video'): boolean {
  if (mediaType === 'video') return true;
  return /\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(url);
}

const ServiceMediaCard: React.FC<{
  mediaUrl: string;
  mediaType?: 'image' | 'video';
  title: string;
  caption: string;
  isTop: boolean;
}> = ({ mediaUrl, mediaType, title, caption, isTop }) => {
  const [hasError, setHasError] = useState(false);
  const cleanUrl = mediaUrl.trim();
  const embedUrl = cleanUrl ? getVideoEmbedUrl(cleanUrl) : null;
  const isVideo = Boolean(cleanUrl && !embedUrl && isDirectVideoUrl(cleanUrl, mediaType));

  useEffect(() => {
    setHasError(false);
  }, [cleanUrl, mediaType]);

  return (
    <div className="w-full h-full min-h-[150px] rounded-xl overflow-hidden bg-slate-100 border border-slate-200/80 shadow-xs relative">
      {embedUrl ? (
        <iframe
          src={embedUrl}
          title={title}
          className="w-full h-full border-0"
          allow="autoplay; fullscreen; picture-in-picture"
          loading="lazy"
        />
      ) : isVideo && !hasError ? (
        <video
          src={cleanUrl}
          autoPlay={isTop}
          loop
          muted
          playsInline
          onError={() => setHasError(true)}
          className="w-full h-full object-cover block"
        />
      ) : cleanUrl && !hasError ? (
        <img
          src={cleanUrl}
          alt={title}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className="w-full h-full object-cover block transition-transform duration-500 hover:scale-[1.03]"
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-slate-100 via-purple-50/60 to-pink-50/50 flex flex-col items-center justify-center p-4 text-center">
          <Play className="w-6 h-6 text-[#9929ea] mb-1.5" />
          <span className="text-xs font-semibold text-slate-700">{caption}</span>
        </div>
      )}
    </div>
  );
};

export const Services: React.FC<ServicesProps> = ({ services, onSelectService }) => {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [dragOffset, setDragOffset] = useState<number>(0);
  const lastHoverTriggerPosRef = useRef<{ x: number; y: number; at: number } | null>(null);

  const items: ServiceRecord[] =
    services && services.length > 0
      ? services
      : SERVICES_DATA.map((s, idx) => ({
          ...s,
          caption: SERVICE_META[idx % SERVICE_META.length].caption,
          highlighted: Boolean(s.highlighted),
          mediaUrl: s.mediaUrl || DEFAULT_SERVICE_MEDIA[idx % DEFAULT_SERVICE_MEDIA.length],
          mediaType: s.mediaType || 'image',
          sortOrder: idx + 1,
        }));

  const totalCards = items.length;
  const safeActiveIndex = totalCards > 0 ? activeIndex % totalCards : 0;

  const goTo = useCallback(
    (index: number) => {
      if (totalCards === 0) return;
      const next = ((index % totalCards) + totalCards) % totalCards;
      setActiveIndex(next);
    },
    [totalCards]
  );

  const handleHeaderHover = useCallback(
    (index: number, isTop: boolean, e: React.MouseEvent<HTMLDivElement>) => {
      if (isTop) return;
      const now = Date.now();
      const prev = lastHoverTriggerPosRef.current;
      if (prev) {
        const dx = e.clientX - prev.x;
        const dy = e.clientY - prev.y;
        const distSq = dx * dx + dy * dy;
        const elapsed = now - prev.at;
        // Ignore synthetic mouseenter or tiny cursor drift in the same slot while cards roll
        if (distSq === 0 || (elapsed < 380 && distSq <= 144)) return;
      }
      lastHoverTriggerPosRef.current = { x: e.clientX, y: e.clientY, at: now };
      goTo(index);
    },
    [goTo]
  );

  const handleNext = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo]);
  const handlePrev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo]);

  // Auto-play: bring the card behind to the front every 5 seconds (pauses on hover)
  useEffect(() => {
    if (totalCards <= 1 || isHovered) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % totalCards);
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [activeIndex, isHovered, totalCards]);

  // Keyboard navigation on container
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        handlePrev();
      }
    },
    [handleNext, handlePrev]
  );

  // Cascading layout offsets matching rolling-card-stack specifications
  const desktopWidths = ['100%', '91%', '82%', '73%'];
  const desktopOffsets = [0, 48, 96, 144];

  const springConfig = {
    type: 'spring' as const,
    stiffness: 380,
    damping: 30,
    mass: 0.75,
  };

  return (
    <section
      id="services"
      className="py-10 sm:py-14 bg-gradient-to-b from-white via-slate-50/50 to-white select-none relative"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      role="region"
      aria-roledescription="carousel"
      aria-label="Rolling services stack"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header (No extra box outside - pure white with subtle glassmorphism) */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-slate-200/80">
          <div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-sans font-black tracking-tight text-slate-900">
              My <span className="bg-gradient-to-r from-[#ff5fcf] to-[#9929ea] bg-clip-text text-transparent">Services</span>
            </h2>
          </div>
        </div>

        {/* Rolling Card Stack Stage (Directly in section, white glassmorphic cards) */}
        <div className="mt-10 sm:mt-14 flex flex-col items-center justify-center relative">
          <div
            className="w-full relative flex items-end justify-center transition-all duration-300 h-[520px] sm:h-[460px]"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => {
              setIsHovered(false);
              lastHoverTriggerPosRef.current = null;
            }}
          >
            {items.map((service, index) => {
              const relativePosition = (index - safeActiveIndex + totalCards) % totalCards;
              const zIndex = totalCards - relativePosition;
              const meta = SERVICE_META[index % SERVICE_META.length];
              const IconComponent = meta.icon;
              const isTop = relativePosition === 0;
              const clampedPos = Math.min(relativePosition, desktopOffsets.length - 1);
              const resolvedMediaUrl =
                service.mediaUrl && service.mediaUrl.trim().length > 0
                  ? service.mediaUrl
                  : DEFAULT_SERVICE_MEDIA[index % DEFAULT_SERVICE_MEDIA.length];

              return (
                <motion.div
                  key={service.id}
                  onClick={() => {
                    if (!isTop) {
                      goTo(index);
                    }
                  }}
                  drag={isTop ? 'x' : false}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.35}
                  onDrag={(_, info) => {
                    if (isTop) setDragOffset(info.offset.x);
                  }}
                  onDragEnd={(_, info) => {
                    setDragOffset(0);
                    if (info.offset.x < -70 || info.velocity.x < -350) {
                      handleNext();
                    } else if (info.offset.x > 70 || info.velocity.x > 350) {
                      handlePrev();
                    }
                  }}
                  layout="position"
                  initial={false}
                  animate={{
                    y: -desktopOffsets[clampedPos],
                    width: desktopWidths[clampedPos],
                    rotate: isTop ? dragOffset * 0.03 : 0,
                    opacity: 1,
                  }}
                  whileTap={isTop ? { scale: 0.995 } : { scale: 0.98 }}
                  transition={springConfig}
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    margin: '0 auto',
                    zIndex,
                    transformOrigin: 'bottom center',
                    willChange: 'transform, width',
                  }}
                  className={`rounded-2xl sm:rounded-3xl bg-white/95 backdrop-blur-2xl border transition-colors duration-200 shadow-[0_16px_45px_rgba(0,0,0,0.07),0_2px_8px_rgba(0,0,0,0.04)] h-[350px] min-h-[350px] max-h-[350px] flex flex-col overflow-hidden ${
                    isTop
                      ? 'cursor-grab active:cursor-grabbing border-slate-300 ring-2 ring-[#ff5fcf]/20'
                      : 'cursor-pointer border-slate-200 hover:border-[#ff5fcf]/60'
                  }`}
                >
                  {/* Solid Opaque Frosted Card Header (Tab) */}
                  <div
                    onMouseEnter={(e) => handleHeaderHover(index, isTop, e)}
                    onMouseMove={(e) => handleHeaderHover(index, isTop, e)}
                    className={`h-13 px-4 sm:px-6 flex items-center justify-between border-b select-none transition-colors duration-200 shrink-0 ${
                      isTop
                        ? 'bg-[#fafaf8] border-slate-200/90'
                        : 'bg-[#f4f4f0] border-slate-200/70 hover:bg-[#eaeae4]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 sm:gap-3">
                      <div
                        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center border shadow-2xs ${meta.badgeColor}`}
                      >
                        <IconComponent className="w-4 h-4" />
                      </div>
                      <span className="font-bold text-xs sm:text-sm text-slate-900 tracking-tight truncate">
                        {service.caption || meta.caption}
                      </span>
                      {service.highlighted && (
                        <span className="hidden sm:inline-block text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-gradient-to-r from-[#ff5fcf] to-[#9929ea] text-white shadow-2xs">
                          Popular
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-slate-400">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      {!isTop && (
                        <span className="text-[10px] text-[#9929ea] font-semibold hidden sm:inline-block">
                          Hover to bring front
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Body Content (Visible on top card) */}
                  <div
                    className={`p-4 sm:p-5 flex-1 min-h-0 flex flex-col md:flex-row items-stretch gap-4 sm:gap-5 overflow-hidden transition-opacity duration-300 ${
                      isTop ? 'opacity-100' : 'opacity-0 pointer-events-none'
                    }`}
                  >
                    {/* Left: Text & Deliverables */}
                    <div className="flex-1 flex flex-col justify-center">
                      <div>
                        <h3 className="text-lg sm:text-2xl font-sans font-bold text-slate-900 tracking-tight leading-snug mb-2">
                          {service.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-3.5 line-clamp-2 sm:line-clamp-3">
                          {service.shortDesc}
                        </p>

                        {/* Quick Deliverable Tags */}
                        <div className="space-y-1.5">
                          {service.deliverables.slice(0, 3).map((item, dIdx) => (
                            <div
                              key={dIdx}
                              className="flex items-center gap-2 text-xs text-slate-700"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#ff5fcf] shrink-0" />
                              <span className="truncate">{item}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Right: Service Image or Video Card */}
                    <div className="w-full md:w-[300px] lg:w-[340px] shrink-0">
                      <ServiceMediaCard
                        mediaUrl={resolvedMediaUrl}
                        mediaType={service.mediaType}
                        title={service.title}
                        caption={service.caption || meta.caption}
                        isTop={isTop}
                      />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Footer Pagination & Navigation Controls */}
          <div className="mt-8 flex items-center justify-between w-full max-w-xl px-2">
            {/* Step Indicators */}
            <div className="flex items-center gap-2">
              {items.map((service, i) => (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`Go to service ${i + 1}`}
                  className="p-1.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#ff5fcf] rounded-full cursor-pointer"
                >
                  <div
                    className={`h-2 rounded-full transition-all duration-300 ${
                      i === safeActiveIndex
                        ? 'w-8 bg-gradient-to-r from-[#ff5fcf] to-[#9929ea] shadow-[0_0_12px_rgba(255,95,207,0.4)]'
                        : 'w-2 bg-slate-300 hover:bg-slate-400'
                    }`}
                  />
                </button>
              ))}
            </div>

            {/* Navigation Arrow Buttons */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous Service Card"
                className="w-9 h-9 rounded-full bg-white hover:bg-slate-50 text-slate-800 border border-slate-200/90 flex items-center justify-center transition-all active:scale-95 cursor-pointer shadow-xs"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next Service Card"
                className="w-9 h-9 rounded-full bg-white hover:bg-slate-50 text-slate-800 border border-slate-200/90 flex items-center justify-center transition-all active:scale-95 cursor-pointer shadow-xs"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
