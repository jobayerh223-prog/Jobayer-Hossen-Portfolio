import React, { useEffect, useState } from 'react';
import {
  X,
  Clock,
  ArrowUpRight,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type { FacebookPostItem } from '../../lib/facebookFeed.ts';

interface BlogModalProps {
  post: FacebookPostItem | null;
  onClose: () => void;
  onOpenBooking: () => void;
}

export const BlogModal: React.FC<BlogModalProps> = ({ post, onClose, onOpenBooking }) => {
  const [viewMode, setViewMode] = useState<'card' | 'embed'>('card');
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    setViewMode('card');
    setSlideIdx(0);
  }, [post?.id]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && post) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [post, onClose]);

  if (!post) return null;

  const gallery = post.images?.length > 0 ? post.images : post.image ? [post.image] : [];
  const activeImage = gallery[slideIdx] ?? post.image;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="facebook-post-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute top-5 right-5 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-wrap items-center justify-between gap-3 pr-12 mb-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-[#9929ea]">
              {post.authorName || 'Jobayer Hossen'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {post.formattedDate}
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Post view mode"
            className="inline-flex rounded-full bg-slate-100 p-0.5 text-xs font-semibold"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'card'}
              onClick={() => setViewMode('card')}
              className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                viewMode === 'card'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Post Card
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'embed'}
              onClick={() => setViewMode('embed')}
              className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                viewMode === 'embed'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Facebook Embed
            </button>
          </div>
        </div>

        <h3
          id="facebook-post-modal-title"
          className="text-xl sm:text-2xl font-display font-black text-slate-900 tracking-tight leading-snug"
        >
          {post.title}
        </h3>

        {viewMode === 'card' ? (
          <div className="my-5 space-y-4">
            {post.videoUrl ? (
              <div className="rounded-2xl overflow-hidden border border-slate-200/80 bg-slate-950 flex justify-center">
                <video
                  src={post.videoUrl}
                  poster={post.image ?? undefined}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full max-h-[460px] object-contain"
                />
              </div>
            ) : activeImage ? (
              <div className="relative rounded-2xl overflow-hidden border border-slate-200/80 bg-slate-100">
                <img
                  src={activeImage}
                  alt={post.title}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[460px] object-contain mx-auto bg-slate-50"
                />

                {gallery.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setSlideIdx((prev) => (prev - 1 + gallery.length) % gallery.length)
                      }
                      aria-label="Previous slide"
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-900/75 hover:bg-slate-900 text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSlideIdx((prev) => (prev + 1) % gallery.length)}
                      aria-label="Next slide"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-900/75 hover:bg-slate-900 text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                    <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-slate-900/80 text-white text-[11px] font-semibold tabular-nums">
                      {slideIdx + 1} / {gallery.length}
                    </div>
                  </>
                )}
              </div>
            ) : null}

            <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
              {post.message}
            </p>
          </div>
        ) : (
          <div className="my-5 rounded-2xl overflow-hidden bg-slate-50 border border-slate-200/80 flex justify-center">
            <iframe
              src={post.embedUrl}
              title={post.title}
              width="500"
              height="520"
              allow="autoplay; clipboard-write; encrypted-media; picture-in-picture"
              allowFullScreen
              className="w-full max-w-[500px] h-[520px] border-0 bg-white"
            />
          </div>
        )}

        {/* Footer Actions */}
        <div className="mt-6 pt-5 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <a
            href={post.permalinkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1877F2] hover:underline"
          >
            <span>Open Original Post on Facebook</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenBooking();
            }}
            className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-gradient-to-r from-[#9929ea] to-[#ff5fcf] text-white text-xs font-semibold uppercase tracking-wider hover:opacity-95 transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Work with Jobayer</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
