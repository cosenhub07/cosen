import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Clock, ShieldCheck } from 'lucide-react';
import api from '../../lib/api';
import {
    FONT_MONO,
    SAMPLE_PEER_SERVICES,
    SELLER_PAYOUT_TIERS,
} from './landingData';

function getInitials(name) {
    return (
        name
            ?.split(' ')
            .map((part) => part[0])
            .join('')
            .toUpperCase()
            .slice(0, 2) || 'CS'
    );
}

export default function FeaturedPeerGrid() {
    const [services, setServices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isLive, setIsLive] = useState(false);

    useEffect(() => {
        const controller = new AbortController();

        async function fetchFeatured() {
            try {
                const { data } = await api.get('/services', {
                    params: { sort: 'rating', limit: 6 },
                    signal: controller.signal,
                });
                if (data?.success && Array.isArray(data.services) && data.services.length > 0) {
                    setServices(data.services.slice(0, 6));
                    setIsLive(true);
                } else {
                    setServices([]);
                    setIsLive(false);
                }
            } catch (err) {
                if (err?.name !== 'CanceledError' && err?.code !== 'ERR_CANCELED') {
                    setServices([]);
                    setIsLive(false);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        fetchFeatured();
        return () => controller.abort();
    }, []);

    const showLiveCards = !loading && isLive && services.length > 0;
    const displayItems = showLiveCards ? services : SAMPLE_PEER_SERVICES;

    return (
        <section
            aria-labelledby="featured-services-heading"
            className="bg-white border-t border-[#E5E7EB] py-16 sm:py-20 lg:py-24"
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Header + Verified Seller Tier Copy */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-end mb-10">
                    <div className="lg:col-span-7">
                        <span className="inline-block text-xs font-semibold text-[#059669] bg-[#ECFDF5] border border-[#10B981]/25 px-3 py-1 rounded-full mb-3.5">
                            Verified peer listings
                        </span>
                        <h2
                            id="featured-services-heading"
                            className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-[#111827] tracking-[-0.03em] leading-[1.15]"
                        >
                            Services posted by verified students.
                        </h2>
                        <p className="mt-3 text-base text-[#4B5563] leading-relaxed max-w-2xl">
                            Every seller verifies a .edu or .ac.in email address and uploads a
                            university ID card during onboarding before posting a service.
                        </p>
                    </div>

                    {/* Seller Payout Tiers Strip */}
                    <div className="lg:col-span-5 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-4">
                        <div className="grid grid-cols-3 gap-2 mb-2.5">
                            {SELLER_PAYOUT_TIERS.map((item) => (
                                <div
                                    key={item.tier}
                                    className="rounded-lg bg-white border border-[#E5E7EB] px-3 py-2"
                                >
                                    <div className="text-[11px] font-medium text-[#6B7280]">
                                        {item.tier}
                                    </div>
                                    <div
                                        style={{ fontFamily: FONT_MONO }}
                                        className="landing-mono text-sm font-semibold text-[#111827] mt-0.5"
                                    >
                                        {item.payout}
                                    </div>
                                    <div className="text-[11px] text-[#059669] font-medium">
                                        {item.fee}
                                    </div>
                                </div>
                            ))}
                        </div>
                        <p className="text-xs text-[#4B5563] leading-relaxed">
                            Order chat opens right after checkout, and ratings unlock only after
                            buyers confirm delivery.
                        </p>
                    </div>
                </div>

                {/* 3-Column Static Responsive Grid (Zero Auto-Scroll Carousels) */}
                {loading ? (
                    <div
                        aria-label="Loading campus services"
                        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
                    >
                        {Array.from({ length: 6 }).map((_, idx) => (
                            <div
                                key={idx}
                                className="rounded-2xl border border-[#E5E7EB] bg-white overflow-hidden"
                            >
                                <div className="aspect-[16/10] bg-[#F3F4F6] animate-pulse" />
                                <div className="p-5 space-y-3">
                                    <div className="h-4 w-2/5 bg-[#F3F4F6] rounded animate-pulse" />
                                    <div className="h-5 w-4/5 bg-[#F3F4F6] rounded animate-pulse" />
                                    <div className="h-4 w-full bg-[#F3F4F6] rounded animate-pulse" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : showLiveCards ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {displayItems.map((service) => {
                            const serviceId = service._id || service.id;
                            const sellerName = service.seller?.name || 'Verified Student';
                            const sellerDept = service.seller?.department || 'Campus Member';
                            const avatarUrl =
                                service.images?.[0] || service.seller?.avatar || null;
                            const delivery = service.deliveryDays || service.delivery_days || 1;
                            const rating = Number(service.rating || 0);
                            const reviews = Number(
                                service.reviewCount ?? service.review_count ?? 0
                            );

                            return (
                                <Link
                                    key={serviceId}
                                    id={`featured-service-${serviceId}`}
                                    to={`/services/${serviceId}`}
                                    className="group flex flex-col rounded-2xl border border-[#E5E7EB] bg-white overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-[#111827]/40 hover:shadow-[0_12px_28px_-12px_rgba(17,24,39,0.12)] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0070F3]"
                                >
                                    <div className="relative aspect-[16/10] bg-[#F3F4F6] overflow-hidden border-b border-[#E5E7EB]">
                                        {avatarUrl ? (
                                            <img
                                                src={avatarUrl}
                                                alt={service.title}
                                                loading="lazy"
                                                className="w-full h-full object-cover object-top transition-transform duration-300 ease-out group-hover:scale-[1.02]"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center bg-[#090D16] text-white font-semibold text-xl">
                                                {getInitials(sellerName)}
                                            </div>
                                        )}
                                        <span className="absolute top-3 left-3 text-[11px] font-semibold text-[#111827] bg-white/95 backdrop-blur-sm border border-[#E5E7EB] px-2.5 py-1 rounded-full">
                                            {service.category}
                                        </span>
                                    </div>

                                    <div className="p-5 flex-1 flex flex-col">
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-sm font-semibold text-[#111827] truncate">
                                                {sellerName}
                                            </span>
                                            <BadgeCheck
                                                className="w-4 h-4 text-[#059669] shrink-0"
                                                aria-hidden="true"
                                            />
                                        </div>
                                        <div className="text-xs text-[#6B7280] mt-0.5">
                                            {sellerDept}
                                        </div>

                                        <h3 className="mt-2.5 text-[15px] font-semibold text-[#111827] leading-snug line-clamp-2 group-hover:text-[#0070F3] transition-colors">
                                            {service.title}
                                        </h3>

                                        <div className="mt-auto pt-4 mt-4 border-t border-[#F3F4F6] flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2 text-xs text-[#4B5563]">
                                                <span className="inline-flex items-center gap-1">
                                                    <Clock className="w-3.5 h-3.5 text-[#6B7280]" aria-hidden="true" />
                                                    {delivery}d delivery
                                                </span>
                                                {reviews > 0 && rating > 0 && (
                                                    <span
                                                        style={{ fontFamily: FONT_MONO }}
                                                        className="landing-mono text-[#111827] font-medium"
                                                    >
                                                        {rating.toFixed(1)} ({reviews})
                                                    </span>
                                                )}
                                            </div>
                                            <span
                                                style={{ fontFamily: FONT_MONO }}
                                                className="landing-mono text-sm font-semibold text-[#111827]"
                                            >
                                                ₹{Number(service.price || 0).toLocaleString('en-IN')}
                                            </span>
                                        </div>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {displayItems.map((sample) => (
                            <Link
                                key={sample.id}
                                id={`featured-service-${sample.id}`}
                                to={`/browse?category=${encodeURIComponent(sample.category)}`}
                                className="group flex flex-col rounded-2xl border border-[#E5E7EB] bg-white overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-[#111827]/40 hover:shadow-[0_12px_28px_-12px_rgba(17,24,39,0.12)] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0070F3]"
                            >
                                <div className="relative aspect-[16/10] bg-[#F3F4F6] overflow-hidden border-b border-[#E5E7EB]">
                                    <img
                                        src={sample.avatar}
                                        alt={`${sample.sellerName} — ${sample.title}`}
                                        loading="lazy"
                                        className="w-full h-full object-cover object-top transition-transform duration-300 ease-out group-hover:scale-[1.02]"
                                    />
                                    <span className="absolute top-3 left-3 text-[11px] font-semibold text-[#111827] bg-white/95 backdrop-blur-sm border border-[#E5E7EB] px-2.5 py-1 rounded-full">
                                        {sample.category}
                                    </span>
                                    <span className="absolute top-3 right-3 text-[11px] font-medium text-[#4B5563] bg-white/95 backdrop-blur-sm border border-[#E5E7EB] px-2.5 py-1 rounded-full">
                                        Sample listing
                                    </span>
                                </div>

                                <div className="p-5 flex-1 flex flex-col">
                                    <div className="flex items-center gap-1.5">
                                        <span className="text-sm font-semibold text-[#111827] truncate">
                                            {sample.sellerName}
                                        </span>
                                        <BadgeCheck
                                            className="w-4 h-4 text-[#059669] shrink-0"
                                            aria-hidden="true"
                                        />
                                    </div>
                                    <div className="text-xs text-[#6B7280] mt-0.5">
                                        {sample.department}
                                    </div>

                                    <h3 className="mt-2.5 text-[15px] font-semibold text-[#111827] leading-snug line-clamp-2 group-hover:text-[#0070F3] transition-colors">
                                        {sample.title}
                                    </h3>

                                    <div className="mt-auto pt-4 border-t border-[#F3F4F6] flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2.5 text-xs text-[#4B5563]">
                                            <span className="inline-flex items-center gap-1">
                                                <Clock className="w-3.5 h-3.5 text-[#6B7280]" aria-hidden="true" />
                                                {sample.deliveryDays}-day delivery
                                            </span>
                                            <span className="inline-flex items-center gap-1 text-[#059669] font-medium">
                                                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                                Escrow
                                            </span>
                                        </div>
                                        <span
                                            style={{ fontFamily: FONT_MONO }}
                                            className="landing-mono text-sm font-semibold text-[#111827]"
                                        >
                                            ₹{Number(sample.price).toLocaleString('en-IN')}
                                        </span>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}

                {/* Section Action */}
                <div className="mt-10 flex justify-center">
                    <Link
                        to="/browse"
                        id="featured-browse-more"
                        className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl border border-[#D1D5DB] hover:border-[#111827] bg-white hover:bg-[#FAFAFA] text-sm font-semibold text-[#111827] transition-all cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0070F3]"
                    >
                        Find campus services
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                </div>
            </div>
        </section>
    );
}

