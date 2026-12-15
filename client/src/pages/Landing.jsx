import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import Footer from '../components/Footer';
import LandingHero from '../components/landing/LandingHero';
import PillarsBento from '../components/landing/PillarsBento';
import CategoryShowcase from '../components/landing/CategoryShowcase';
import FeaturedPeerGrid from '../components/landing/FeaturedPeerGrid';
import EscrowHowItWorks from '../components/landing/EscrowHowItWorks';
import ConversionClose from '../components/landing/ConversionClose';

export default function Landing() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuthStore();

  useEffect(() => {
    if (user) {
      navigate('/browse', { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    if (location.hash === '#how') {
      const target = document.getElementById('how');
      if (target) {
        const prefersReduced = window.matchMedia(
          '(prefers-reduced-motion: reduce)'
        ).matches;
        target.scrollIntoView({
          behavior: prefersReduced ? 'auto' : 'smooth',
          block: 'start',
        });
      }
    }
  }, [location.hash]);

  return (
    <div
      className="landing-root min-h-screen flex flex-col bg-white text-[#111827] overflow-x-hidden antialiased"
      style={{
        fontFamily:
          "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      <main className="flex-1">
        <LandingHero />
        <PillarsBento />
        <CategoryShowcase />
        <FeaturedPeerGrid />
        <EscrowHowItWorks />
        <ConversionClose />
      </main>
      <Footer />
    </div>
  );
}
