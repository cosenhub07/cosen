import { useEffect, useState } from 'react';
import { isNativeApp } from '../lib/native';

/**
 * Animated Cosen App Launch Splash Overlay (Android / iOS native builds only).
 * Plays the lens-scan "C" → lock → "SEN" reveal SVG animation on app launch,
 * then fades cleanly into the app.
 */
export default function AnimatedSplash() {
  const [visible, setVisible] = useState(() => isNativeApp());
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (!visible) return;
    // Start fade-out right after the 2.24s logo animation completes
    const fadeTimer = setTimeout(() => setFading(true), 2350);
    const hideTimer = setTimeout(() => setVisible(false), 2750);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFFFFF',
        opacity: fading ? 0 : 1,
        transition: 'opacity 0.4s ease-out',
        pointerEvents: fading ? 'none' : 'auto',
      }}
    >
      <object
        type="image/svg+xml"
        data="/cosen_logo_animated.svg"
        aria-label="Cosen"
        style={{
          width: '210px',
          height: '210px',
          pointerEvents: 'none',
        }}
      >
        <img
          src="/cosen_logo_animated.svg"
          alt="Cosen"
          style={{ width: '210px', height: '210px' }}
        />
      </object>
    </div>
  );
}
