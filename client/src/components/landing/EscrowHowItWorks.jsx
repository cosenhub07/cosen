import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { ESCROW_STEPS, FONT_MONO } from './landingData';

export default function EscrowHowItWorks() {
    const [activeStep, setActiveStep] = useState(0);
    const current = ESCROW_STEPS[activeStep];

    return (
        <section
            id="how"
            aria-labelledby="how-heading"
            className="bg-[#090D16] text-white py-16 sm:py-20 lg:py-24 scroll-mt-20"
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div
                    id="how-grid"
                    className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start"
                >
                    {/* Left Column: Pitch + User-Controlled Step Selector */}
                    <div className="lg:col-span-6">
                        <span className="inline-block text-xs font-semibold text-[#34D399] bg-[#10B981]/10 border border-[#10B981]/25 px-3 py-1 rounded-full mb-4">
                            Escrow order flow
                        </span>

                        <h2
                            id="how-heading"
                            className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-white tracking-[-0.03em] leading-[1.12]"
                        >
                            Payment stays locked until delivery.
                        </h2>

                        <p className="mt-3.5 text-base text-white/70 leading-relaxed max-w-lg">
                            Every paid order runs through Razorpay Escrow inside your verified
                            university network.
                        </p>

                        {/* Interactive 3-Step Selector (No setInterval auto-switching) */}
                        <div
                            role="tablist"
                            aria-label="Escrow order steps"
                            className="mt-8 space-y-3"
                        >
                            {ESCROW_STEPS.map((step, idx) => {
                                const selected = activeStep === idx;
                                return (
                                    <button
                                        key={step.number}
                                        type="button"
                                        role="tab"
                                        aria-selected={selected}
                                        aria-controls={`escrow-panel-${step.number}`}
                                        onClick={() => setActiveStep(idx)}
                                        className={`w-full text-left rounded-xl p-4 sm:p-5 border transition-all cursor-pointer min-h-[44px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0070F3] ${selected
                                                ? 'bg-white/[0.08] border-white/25'
                                                : 'bg-white/[0.02] border-white/10 hover:bg-white/[0.05] hover:border-white/15'
                                            }`}
                                    >
                                        <div className="flex items-start gap-4">
                                            <span
                                                style={{ fontFamily: FONT_MONO }}
                                                className={`landing-mono w-8 h-8 rounded-lg flex items-center justify-center text-xs font-semibold shrink-0 transition-colors ${selected
                                                        ? 'bg-white text-[#111827]'
                                                        : 'bg-white/10 text-white/60'
                                                    }`}
                                            >
                                                {step.number}
                                            </span>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <h3
                                                        className={`text-base font-semibold tracking-[-0.01em] ${selected ? 'text-white' : 'text-white/75'
                                                            }`}
                                                    >
                                                        {step.title}
                                                    </h3>
                                                    <span
                                                        style={{ fontFamily: FONT_MONO }}
                                                        className={`landing-mono text-[11px] font-medium ${selected ? 'text-[#34D399]' : 'text-white/40'
                                                            }`}
                                                    >
                                                        {step.badge}
                                                    </span>
                                                </div>
                                                <p
                                                    className={`mt-1.5 text-sm leading-relaxed ${selected ? 'text-white/75' : 'text-white/50'
                                                        }`}
                                                >
                                                    {step.desc}
                                                </p>
                                            </div>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Right Column: Live Selected Step State Card + Primary CTA */}
                    <div className="lg:col-span-6 lg:sticky lg:top-24">
                        <div
                            id={`escrow-panel-${current.number}`}
                            role="tabpanel"
                            className="rounded-2xl border border-white/15 bg-[#0D131F] overflow-hidden shadow-2xl"
                        >
                            {/* Card Header */}
                            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-white/10 bg-white/[0.03]">
                                <div className="flex items-center gap-2">
                                    <Lock className="w-4 h-4 text-[#34D399]" aria-hidden="true" />
                                    <span
                                        style={{ fontFamily: FONT_MONO }}
                                        className="landing-mono text-xs font-medium text-white/90"
                                    >
                                        {current.preview.header}
                                    </span>
                                </div>
                                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#34D399] bg-[#10B981]/15 border border-[#10B981]/25 px-2.5 py-1 rounded-full">
                                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    {current.preview.status}
                                </span>
                            </div>

                            {/* Card Body */}
                            <div className="p-5 sm:p-6 space-y-4">
                                <div className="rounded-xl border border-white/10 bg-white/[0.03] divide-y divide-white/10">
                                    {current.preview.checks.map((row) => (
                                        <div
                                            key={row.label}
                                            className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5"
                                        >
                                            <span className="text-xs sm:text-sm text-white/60">
                                                {row.label}
                                            </span>
                                            <span
                                                style={{ fontFamily: FONT_MONO }}
                                                className="landing-mono text-xs sm:text-sm font-medium text-white"
                                            >
                                                {row.value}
                                            </span>
                                        </div>
                                    ))}
                                </div>

                                <div className="flex items-start gap-2.5 rounded-xl bg-white/[0.04] border border-white/10 p-4">
                                    <ShieldCheck
                                        className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5"
                                        aria-hidden="true"
                                    />
                                    <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                                        {current.preview.note}
                                    </p>
                                </div>

                                <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                                    <Link
                                        to="/signup"
                                        id="sendiyou-cta"
                                        className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-white hover:bg-[#F3F4F6] active:translate-y-px text-[#111827] text-sm font-semibold transition-all cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0070F3]"
                                    >
                                        Join with college email
                                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                                    </Link>

                                    <span
                                        style={{ fontFamily: FONT_MONO }}
                                        className="landing-mono text-xs text-white/45"
                                    >
                                        Step {current.number} of 03
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

