import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { CONVERSION_RULES } from './landingData';

export default function ConversionClose() {
    return (
        <section
            aria-labelledby="conversion-close-heading"
            className="bg-white border-t border-[#E5E7EB] py-16 sm:py-20 lg:py-24"
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="rounded-3xl bg-[#090D16] border border-[#1F2937] px-6 py-12 sm:px-10 sm:py-16 lg:px-16 text-center text-white">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.08] border border-white/15 mb-5">
                        <span
                            className="w-2 h-2 rounded-full bg-[#10B981]"
                            aria-hidden="true"
                        />
                        <span className="text-xs font-medium text-white/90">
                            Free .edu and .ac.in signup
                        </span>
                    </div>

                    <h2
                        id="conversion-close-heading"
                        className="text-3xl sm:text-4xl lg:text-5xl font-semibold text-white tracking-[-0.03em] leading-[1.12] max-w-2xl mx-auto"
                    >
                        Start buying or selling on campus.
                    </h2>

                    <p className="mt-4 text-base text-white/70 leading-relaxed max-w-xl mx-auto">
                        Verify your university email in under a minute, finish the four-step
                        student ID check, and post your first service or order today.
                    </p>

                    <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
                        <Link
                            to="/signup"
                            id="cta-banner-join"
                            className="inline-flex items-center justify-center gap-2 w-full sm:w-auto min-h-[46px] px-6 py-3 rounded-xl bg-white hover:bg-[#F3F4F6] active:translate-y-px text-[#111827] text-sm font-semibold transition-all cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0070F3]"
                        >
                            Join with college email
                            <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </Link>

                        <Link
                            to="/browse"
                            id="cta-banner-browse"
                            className="inline-flex items-center justify-center gap-2 w-full sm:w-auto min-h-[46px] px-6 py-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/20 text-white text-sm font-medium transition-all cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0070F3]"
                        >
                            Find campus services
                        </Link>
                    </div>

                    <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5">
                        {CONVERSION_RULES.map((rule) => (
                            <span
                                key={rule}
                                className="inline-flex items-center gap-2 text-xs font-medium text-white/65"
                            >
                                <Check
                                    className="w-3.5 h-3.5 text-[#34D399] shrink-0"
                                    aria-hidden="true"
                                />
                                <span>{rule}</span>
                            </span>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}

