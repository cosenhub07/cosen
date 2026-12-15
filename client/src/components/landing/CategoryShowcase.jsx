import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Play, Pause } from 'lucide-react';
import { CATEGORIES, CATEGORY_WHEEL_MEDIA, FONT_MONO } from './landingData';

export default function CategoryShowcase() {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : true
  );

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return undefined;

    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    videoEl.addEventListener('play', onPlay);
    videoEl.addEventListener('pause', onPause);

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      videoEl.pause();
    } else {
      const playPromise = videoEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => setIsPlaying(false));
      }
    }

    return () => {
      videoEl.removeEventListener('play', onPlay);
      videoEl.removeEventListener('pause', onPause);
    };
  }, []);

  const handleToggleVideo = () => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    if (videoEl.paused) {
      videoEl.play().catch(() => {});
    } else {
      videoEl.pause();
    }
  };

  return (
    <section
      aria-labelledby="categories-heading"
      className="bg-[#FAFAFA] border-t border-[#E5E7EB] py-16 sm:py-20 lg:py-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="inline-block text-xs font-semibold text-[#4B5563] tracking-[-0.01em] mb-2">
              8 campus categories
            </span>
            <h2
              id="categories-heading"
              className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-[#111827] tracking-[-0.03em] leading-[1.15]"
            >
              Services across eight departments.
            </h2>
          </div>

          <Link
            to="/browse"
            id="categories-browse-all"
            className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3.5 rounded-lg bg-white border border-[#E5E7EB] hover:border-[#111827]/35 text-sm font-semibold text-[#111827] hover:text-[#0070F3] transition-colors w-fit shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0070F3]"
          >
            See all categories
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Split Layout: Seller Onboarding Card + 8 Category Cards */}
        <div
          id="category-showcase-split"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
        >
          {/* Left Seller Card (#090D16) */}
          <div className="lg:col-span-4 rounded-2xl bg-[#090D16] border border-[#1F2937] p-6 flex flex-col justify-between text-white">
            <div>
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/[0.08] border border-white/15 mb-3.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
                <span className="text-[11px] font-medium text-white/85">Seller onboarding</span>
              </div>

              <h3 className="text-lg sm:text-xl font-semibold text-white tracking-[-0.02em] leading-snug">
                Switch from buyer to seller
              </h3>
              <p className="mt-2 text-sm text-white/65 leading-relaxed">
                Post your own skill in two minutes after student ID verification.
              </p>
            </div>

            {/* Looping Video Frame with Accessible Pause/Play Control — Zero Caption Below */}
            <div className="relative my-5 w-full max-w-[300px] mx-auto aspect-square rounded-xl overflow-hidden border border-white/10 bg-[#0D1117]">
              <video
                ref={videoRef}
                src={CATEGORY_WHEEL_MEDIA.video}
                poster={CATEGORY_WHEEL_MEDIA.poster}
                autoPlay
                loop
                muted
                playsInline
                preload="metadata"
                className="w-full h-full object-contain block"
              />
              <button
                type="button"
                onClick={handleToggleVideo}
                aria-label={isPlaying ? 'Pause category wheel video' : 'Play category wheel video'}
                aria-pressed={!isPlaying}
                className="absolute bottom-2.5 right-2.5 z-10 inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[36px] px-3 rounded-lg bg-[#090D16]/85 hover:bg-[#090D16] backdrop-blur-md border border-white/20 text-xs font-medium text-white transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0070F3]"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Play</span>
                  </>
                )}
              </button>
            </div>

            <Link
              to="/services/new"
              className="inline-flex items-center justify-center gap-2 w-full min-h-[44px] px-4 rounded-xl bg-white hover:bg-[#F3F4F6] active:translate-y-px text-[#111827] text-sm font-semibold transition-all cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0070F3]"
            >
              Post a service
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Right 8-Category Grid (Exact Backend ENUMs) */}
          <div
            id="category-showcase-cards"
            className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 content-stretch"
          >
            {CATEGORIES.map((cat) => {
              const IconComponent = cat.icon;
              const domId = `cat-${cat.name.toLowerCase().replace(/\s+/g, '-')}`;
              return (
                <Link
                  key={cat.name}
                  to={`/browse?category=${encodeURIComponent(cat.name)}`}
                  id={domId}
                  className="group flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-white p-5 min-h-[156px] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#111827]/40 hover:shadow-[0_10px_24px_-10px_rgba(17,24,39,0.10)] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0070F3]"
                >
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="w-10 h-10 rounded-lg bg-[#FAFAFA] border border-[#E5E7EB] flex items-center justify-center text-[#111827] group-hover:border-[#111827]/25 transition-colors shrink-0">
                      <IconComponent className="w-[18px] h-[18px]" aria-hidden="true" />
                    </div>
                    <span
                      style={{ fontFamily: FONT_MONO }}
                      className={`landing-mono text-[11.5px] font-medium px-2.5 py-1 rounded-md border ${
                        cat.accent
                          ? 'bg-[#ECFDF5] border-[#10B981]/25 text-[#059669]'
                          : 'bg-[#FAFAFA] border-[#E5E7EB] text-[#4B5563]'
                      }`}
                    >
                      {cat.tag}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-[15px] font-semibold text-[#111827] tracking-[-0.01em] group-hover:text-[#0070F3] transition-colors">
                      {cat.name}
                    </h3>
                    <p className="mt-1 text-xs text-[#6B7280] leading-relaxed">
                      {cat.desc}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
