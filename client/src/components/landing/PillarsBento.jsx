import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PILLARS, FONT_MONO } from './landingData';

export default function PillarsBento() {
    return (
        <section
            id="pillars"
            aria-labelledby="pillars-heading"
            className="bg-white border-t border-[#E5E7EB] py-16 sm:py-20 lg:py-24"
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Section Header */}
                <div className="max-w-2xl mb-10 sm:mb-12">
                    <span className="inline-block text-xs font-semibold text-[#059669] bg-[#ECFDF5] border border-[#10B981]/25 px-3 py-1 rounded-full mb-3.5">
                        Four campus pillars
                    </span>
                    <h2
                        id="pillars-heading"
                        className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-[#111827] tracking-[-0.03em] leading-[1.15]"
                    >
                        Four ways students trade and connect.
                    </h2>
                    <p className="mt-3 text-base text-[#4B5563] leading-relaxed">
                        One verified student account covers freelance gigs, meals, matches, and chat.
                    </p>
                </div>

                {/* 2x2 Equal-Edge Linked Bento Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {PILLARS.map((pillar) => (
                        <Link
                            key={pillar.id}
                            id={pillar.id}
                            to={pillar.href}
                            className="group flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-[#111827]/40 hover:shadow-[0_12px_28px_-12px_rgba(17,24,39,0.12)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0070F3]"
                        >
                            {/* Copy Area */}
                            <div className="p-6 sm:p-8">
                                <div className="flex flex-wrap items-center gap-2.5 mb-4">
                                    <span className="text-xs font-semibold text-[#111827] bg-white border border-[#E5E7EB] px-2.5 py-1 rounded-full">
                                        {pillar.tag}
                                    </span>
                                    <span
                                        style={{ fontFamily: FONT_MONO }}
                                        className="landing-mono text-xs font-medium text-[#059669]"
                                    >
                                        {pillar.meta}
                                    </span>
                                </div>

                                <h3 className="text-xl font-semibold text-[#111827] tracking-[-0.02em] leading-snug">
                                    {pillar.title}
                                </h3>
                                <p className="mt-2 text-sm text-[#4B5563] leading-relaxed max-w-md">
                                    {pillar.desc}
                                </p>

                                <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#111827] group-hover:text-[#0070F3] transition-colors">
                                    <span>{pillar.cta}</span>
                                    <ArrowRight
                                        className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                                        aria-hidden="true"
                                    />
                                </div>
                            </div>

                            {/* Clean Visual Frame (No captions below) */}
                            <div
                                className={`relative h-48 sm:h-56 w-full overflow-hidden border-t border-[#E5E7EB] ${pillar.darkVisual ? 'bg-[#090D16]' : 'bg-[#F3F4F6]'
                                    }`}
                            >
                                <img
                                    src={pillar.image}
                                    alt={pillar.imageAlt}
                                    loading="lazy"
                                    className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
                                />
                                {pillar.darkVisual && (
                                    <div
                                        aria-hidden="true"
                                        className="absolute inset-0 bg-gradient-to-t from-[#090D16]/45 via-transparent to-transparent pointer-events-none"
                                    />
                                )}
                            </div>
                        </Link>
                    ))}
                </div>
            </div>
        </section>
    );
}

