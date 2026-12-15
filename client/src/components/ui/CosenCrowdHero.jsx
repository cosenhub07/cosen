import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronRight, GraduationCap, Search } from 'lucide-react';
import { QUICK_SEARCH_CHIPS } from '../landing/landingData';

/* Lightweight zero-dependency Web Animations API helper matching motion's spring & stagger ergonomics */
function runAnim(target, keyframes, options = {}) {
  const els =
    target instanceof Element
      ? [target]
      : Array.from(target || []).filter((el) => el instanceof Element);

  const isSpring = options.type === 'spring';
  const duration = isSpring ? 460 : Math.round((options.duration ?? 0.4) * 1000);
  const easing = isSpring
    ? 'cubic-bezier(0.34, 1.56, 0.64, 1)'
    : Array.isArray(options.ease)
      ? `cubic-bezier(${options.ease.join(',')})`
      : options.ease === 'easeIn'
        ? 'ease-in'
        : 'cubic-bezier(0.2, 0.7, 0.2, 1)';

  const promises = els.map((el, idx) => {
    if (typeof el.animate !== 'function') return Promise.resolve();
    const delayMs =
      typeof options.delay === 'function'
        ? Math.round(options.delay(idx) * 1000)
        : Math.round((options.delay ?? 0) * 1000);
    const anim = el.animate(keyframes, {
      duration,
      delay: delayMs,
      easing,
      fill: 'both',
    });
    return anim.finished.catch(() => {});
  });

  return Promise.all(promises);
}

const staggerDelay =
  (step, { startDelay = 0 } = {}) =>
  (idx) =>
    startDelay + idx * step;

/* Open Peeps (CC0) campus college student illustrations */
const PEEPS = Array.from(
  { length: 16 },
  (_, i) => `/peeps/student-${String(i + 1).padStart(2, '0')}.svg`
);

const DEFAULT_COSEN_SIGNALS = [
  {
    tag: 'Tech Help',
    tc: 'route',
    signal: 'Aarav (CSE ’26) needs a React bug fixed tonight',
    mobileSignal: 'Aarav needs a React bug fixed',
    lab: 'Cosen · Escrow',
    line: '₹499 locked in Razorpay Escrow — 90% to peer',
    mobileLine: '₹499 in Razorpay Escrow · 90% to peer',
    rtag: 'Delivered',
    rc: 'route',
    reply: 'PR pushed! Ready for your approval.',
    mobileReply: 'PR pushed! Ready for approval.',
  },
  {
    tag: 'Food',
    tc: 'caution',
    signal: 'Anjali posted fresh homemade Rajma Chawal · ₹80',
    mobileSignal: 'Anjali posted Rajma Chawal · ₹80',
    lab: 'Food Friendship',
    line: '2 tiffins reserved for Hostel 4 pickup —',
    mobileLine: '2 tiffins reserved · Hostel 4 pickup',
    rtag: 'Confirmed',
    rc: 'route',
    reply: 'Hot and packed — meet at the gate at 8pm!',
    mobileReply: 'Hot & packed — gate at 8pm!',
  },
  {
    tag: 'SendiYou',
    tc: 'plain',
    signal: 'Alias A opened a blind late-night coffee room',
    mobileSignal: 'Alias A opened a coffee room',
    lab: 'SendiYou · 0% Fee',
    line: 'Matched as Alias B · identities masked —',
    mobileLine: 'Matched as Alias B · 0% fee',
    rtag: 'Revealed',
    rc: 'route',
    reply: 'Mutual reveal unlocked! Library café in 10?',
    mobileReply: 'Mutual reveal! Library café in 10?',
  },
  {
    tag: 'Playground',
    tc: 'caution',
    signal: 'Rohan opened a ₹100 1v1 Chess Rapid match',
    mobileSignal: 'Rohan opened ₹100 1v1 Chess',
    lab: 'Dual Escrow Pool',
    line: 'Both stakes locked · ₹180 winner payout —',
    mobileLine: 'Both stakes locked · ₹180 pool',
    rtag: 'Match Live',
    rc: 'route',
    reply: 'Good game! Both voted — payout released.',
    mobileReply: 'GG! Both voted — payout sent.',
  },
];

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400..600;1,8..60,400..600&display=swap');
.rch{--base:#f5f9f4;--c1:#b5d98c;--c2:#8cc5a6;--c3:#c6e4f1;--c4:#eef5e2;--ac:46,125,91;--route2:#256b4c;--tint:#e6f1eb;--rline:#cfe4d8;--route:rgb(var(--ac));--panel:#fff;--ink:#37352f;--ink2:#504e49;--muted:#6b6a65}
.rch,.rch *{box-sizing:border-box}
.rch{position:relative;width:100%;min-height:100svh;overflow:hidden;background:var(--base);color:var(--ink);font-family:Inter,ui-sans-serif,system-ui,sans-serif;-webkit-font-smoothing:antialiased;display:flex;flex-direction:column;justify-content:space-between}
.rch a{text-decoration:none}
.rch .bg{position:absolute;inset:0;overflow:hidden;background:var(--base);pointer-events:none}
.rch .bg i{position:absolute;border-radius:50%;filter:blur(80px);opacity:.2;will-change:transform}
.rch .b1{left:-14%;top:48%;width:58%;height:84%;background:var(--c1);animation:rch-d1 24s ease-in-out infinite alternate}
.rch .b2{left:24%;top:58%;width:54%;height:76%;background:var(--c2);animation:rch-d2 28s ease-in-out infinite alternate}
.rch .b3{right:-16%;top:42%;width:56%;height:88%;background:var(--c3);animation:rch-d3 26s ease-in-out infinite alternate}
.rch .b4{left:52%;top:52%;width:26%;height:36%;background:var(--c4);animation:rch-d2 20s ease-in-out infinite alternate-reverse}
.rch .dome{position:absolute;left:-28%;right:-28%;top:-52%;height:112%;border-radius:50%;background:radial-gradient(closest-side,#fff 64%,rgba(255,255,255,.86) 78%,rgba(255,255,255,0) 100%)}
.rch .grain{position:absolute;inset:0;width:100%;height:100%;opacity:.055}
@keyframes rch-d1{to{transform:translate(9%,-7%) scale(1.08)}}
@keyframes rch-d2{to{transform:translate(-8%,-5%) scale(1.1)}}
@keyframes rch-d3{to{transform:translate(-7%,6%) scale(1.06)}}
.rch .fx{position:absolute;z-index:3;left:0;top:0;width:100%;height:100%;pointer-events:none}
.rch .hero-content{position:relative;z-index:6;width:100%;max-width:1280px;margin:0 auto;padding:96px 16px 18px;text-align:center}
@media (min-width:640px){.rch .hero-content{padding:106px 24px 20px}}
@media (min-width:1024px){.rch .hero-content{padding:112px 32px 24px}}
.rch h1{margin:0 auto;max-width:960px;font-family:"Source Serif 4",ui-serif,Georgia,serif !important;font-size:clamp(2.45rem,6vw,4.9rem);line-height:1.05;letter-spacing:-0.035em;font-weight:400;color:var(--ink)}
.rch h1 .w{display:inline-block}
.rch h1 em{font-style:italic;color:var(--route)}
.rch .ph{position:relative;white-space:nowrap}
.rch .ph::after{content:"";position:absolute;z-index:-1;left:-.04em;right:-.04em;bottom:.09em;height:.3em;border-radius:.08em;background:var(--rline);transform:scaleX(0);transform-origin:0 50%;opacity:0}
.rch .ph.hit::after{animation:rch-mark 1.8s cubic-bezier(.5,0,.2,1)}
.rch .ph.lit::after{transform:none;opacity:1}
@keyframes rch-mark{0%{transform:scaleX(0);opacity:1}28%{transform:scaleX(1);opacity:1}76%{transform:scaleX(1);opacity:1}100%{transform:scaleX(1);opacity:0}}
.rch .lead{max-width:680px;margin:18px auto 0;font-size:clamp(0.95rem,1.5vw,1.1rem);line-height:1.6;color:var(--muted)}
.rch .search-wrap{max-width:540px;margin:22px auto 0}
.rch .search-form{display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.88);backdrop-filter:blur(12px);border:1px solid rgba(55,53,47,.12);border-radius:14px;padding:5px 5px 5px 14px;box-shadow:0 12px 28px -16px rgba(30,40,35,.28);transition:border-color .2s,box-shadow .2s}
.rch .search-form:focus-within{border-color:rgba(var(--ac),.55);box-shadow:0 0 0 3px rgba(var(--ac),.14),0 12px 28px -16px rgba(30,40,35,.28)}
.rch .search-input{flex:1;min-width:0;min-height:40px;background:transparent;border:none;outline:none;font-size:14px;color:var(--ink)}
.rch .search-input::placeholder{color:#8a8881}
.rch .search-btn{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:10px;border:none;background:var(--route);color:#fff;cursor:pointer;flex-shrink:0;transition:background .2s,transform .15s}
.rch .search-btn:hover{background:var(--route2)}
.rch .search-btn:active{transform:scale(.97)}
.rch .chips{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px;margin-top:10px}
.rch .chips-label{font-size:12px;font-weight:500;color:var(--muted);margin-right:2px}
.rch .chip{min-height:34px;padding:0 11px;border-radius:999px;border:1px solid rgba(55,53,47,.1);background:rgba(255,255,255,.72);color:var(--ink2);font-size:12px;font-weight:500;cursor:pointer;transition:background .15s,border-color .15s,color .15s}
.rch .chip:hover{background:#fff;border-color:rgba(var(--ac),.35);color:var(--route2)}
.rch .ctas{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-top:20px}
.rch .btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:0 22px;border-radius:12px;border:1px solid rgba(55,53,47,.12);background:rgba(255,255,255,.82);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);color:var(--ink);font-size:14.5px;font-weight:600;cursor:pointer;transition:background .2s,transform .3s cubic-bezier(.3,1.6,.5,1),box-shadow .25s}
.rch .btn:hover{background:#fff;transform:translateY(-1px)}
.rch .btn.pri{border-color:transparent;background:var(--route);color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 10px 24px -10px rgba(var(--ac),.75)}
.rch .btn.pri:hover{background:var(--route2);transform:translateY(-1px);box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 16px 30px -10px rgba(var(--ac),.8)}
.rch .stage-wrap{position:relative;z-index:5;width:100%;display:flex;flex-direction:column;align-items:center;margin-top:10px}
.rch .beacon-slot{position:relative;z-index:6;display:flex;flex-direction:column;align-items:center}
.rch .beacon{width:56px;height:56px}
.rch .btile{width:100%;height:100%;border-radius:16px;background:var(--route);color:#fff;display:grid;place-items:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 0 0 6px rgba(255,255,255,.65),0 0 0 7px rgba(var(--ac),.16),0 18px 34px -12px rgba(var(--ac),.75)}
.rch .compose{position:relative;z-index:6;height:36px;margin-top:12px;pointer-events:none}
.rch .cen{position:absolute;left:50%;top:0;transform:translateX(-50%);width:max-content;max-width:calc(100vw - 24px)}
.rch .cbox{display:flex;align-items:center;gap:8px;height:30px;padding:0 13px 0 5px;border-radius:999px;background:rgba(255,255,255,.94);border:1px solid rgba(55,53,47,.08);box-shadow:0 14px 30px -14px rgba(30,40,35,.38);font-size:12.5px;white-space:nowrap;transform:scale(0);transform-origin:50% 0}
.rch .cbox .lab{height:20px;padding:0 8px;border-radius:999px;background:var(--tint);color:var(--route2);font:500 11px/20px "JetBrains Mono",ui-monospace,monospace}
.rch .caret{width:1.5px;height:14px;margin-left:-6px;background:var(--route);animation:rch-blink 1s steps(1) infinite}
@keyframes rch-blink{50%{opacity:0}}
.rch .crowd{position:relative;z-index:2;width:100%;height:260px;margin-top:8px;pointer-events:none}
@media (min-width:768px){.rch .crowd{height:310px}}
@media (min-width:1024px){.rch .crowd{height:340px}}
.rch .pw{position:absolute;left:0}
.rch .pe{width:100%;height:100%;will-change:transform;transform-origin:50% 88%}
.rch .hp{position:relative;width:100%;height:100%}
.rch .pw img{display:block;width:100%;height:100%;transition:filter .45s,transform .5s cubic-bezier(.3,1.6,.5,1)}
.rch .ok{position:absolute;left:64%;top:8%;width:24px;height:24px;border-radius:50%;background:var(--route);box-shadow:0 0 0 2.5px #fff,0 6px 12px -4px rgba(var(--ac),.6);display:grid;place-items:center;transform:scale(0);transition:transform .45s cubic-bezier(.3,1.7,.5,1)}
.rch .ok svg{width:13px;height:13px}
.rch .pw.done .ok{transform:scale(1)}
.rch .tip{position:absolute;z-index:7;left:0;top:0;pointer-events:none;will-change:transform}
.rch .tip .cen{top:auto;bottom:0;left:0;transform:translateX(-50%)}
.rch .tbox{position:relative;display:flex;align-items:center;gap:8px;height:36px;padding:0 13px 0 7px;border-radius:12px;background:var(--panel);border:1px solid rgba(55,53,47,.08);box-shadow:0 18px 40px -16px rgba(30,40,35,.42),0 2px 6px -2px rgba(30,40,35,.12);font-size:12.5px;font-weight:600;white-space:nowrap;transform:scale(0);transform-origin:50% 100%;color:var(--ink)}
.rch .tbox::after{content:"";position:absolute;left:calc(50% + var(--arrow-offset, 0px));bottom:-5px;width:9px;height:9px;margin-left:-5px;background:var(--panel);border-right:1px solid rgba(55,53,47,.08);border-bottom:1px solid rgba(55,53,47,.08);transform:rotate(45deg)}
.rch .tbox.reply{font-weight:500}
.rch .tg{display:inline-flex;align-items:center;height:22px;padding:0 7px;border-radius:6px;font-size:11.5px;font-weight:600}
.rch .tg.caution{color:#7a5a12;background:#fbf3db}
.rch .tg.route{color:rgb(28,107,58);background:rgb(219,237,219)}
.rch .tg.plain{color:rgb(75,74,71);background:rgb(239,239,237)}
@media (max-width:639px){
  .rch{min-height:auto;justify-content:flex-start}
  .rch .hero-content{padding:80px 16px 8px}
  .rch h1{font-size:clamp(2.05rem,8.8vw,2.45rem);line-height:1.07}
  .rch .lead{margin-top:10px;font-size:0.875rem;line-height:1.5;max-width:36ch}
  .rch .search-wrap{margin-top:14px}
  .rch .search-form{padding:4px 4px 4px 12px;border-radius:12px}
  .rch .search-input{min-height:36px;font-size:13.5px}
  .rch .search-btn{width:38px;height:38px;border-radius:9px}
  .rch .chips{flex-wrap:nowrap;justify-content:flex-start;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;margin-top:8px;padding-bottom:2px}
  .rch .chips::-webkit-scrollbar{display:none}
  .rch .chips-label{flex-shrink:0}
  .rch .chip{flex-shrink:0;min-height:30px;padding:0 10px;font-size:11.5px}
  .rch .ctas{flex-direction:column;align-items:stretch;max-width:360px;margin:14px auto 0;gap:8px}
  .rch .btn{width:100%;min-height:44px;padding:0 16px;font-size:14px;border-radius:11px}
  .rch .stage-wrap{margin-top:14px}
  .rch .beacon{width:44px;height:44px}
  .rch .btile{border-radius:13px;box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 0 0 4px rgba(255,255,255,.7),0 0 0 5px rgba(var(--ac),.16),0 12px 24px -10px rgba(var(--ac),.7)}
  .rch .compose{height:30px;margin-top:8px}
  .rch .cbox{height:26px;padding:0 10px 0 4px;gap:6px;font-size:11px;max-width:calc(100vw - 24px)}
  .rch .cbox .lab{height:18px;padding:0 6px;font-size:10px;line-height:18px;flex-shrink:0}
  .rch .cbox .txt{overflow:hidden;text-overflow:ellipsis}
  .rch .crowd{height:205px;margin-top:-4px}
  .rch .ok{width:20px;height:20px}
  .rch .ok svg{width:11px;height:11px}
  .rch .tbox{height:auto;min-height:30px;padding:5px 10px 5px 6px;gap:6px;border-radius:10px;font-size:11.5px;line-height:1.25;white-space:normal;max-width:calc(100vw - 24px);text-align:left}
  .rch .tbox .tg{height:20px;padding:0 6px;font-size:10.5px;flex-shrink:0}
}
@media (prefers-reduced-motion:reduce){.rch *{animation:none!important;transition:none!important}}
`;

export function CosenCrowdHero({
  data = DEFAULT_COSEN_SIGNALS,
  className = '',
}) {
  const ref = useRef(null);
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(max-width: 639px)').matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(max-width: 639px)');
    const onChange = (e) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/browse?search=${encodeURIComponent(trimmed)}` : '/browse');
  };

  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;

    const $ = (s) => root.querySelector(s);
    const frozen =
      Boolean(navigator.webdriver) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const A = frozen ? null : runAnim;

    let seed = frozen ? 11 : (Math.random() * 1e9) | 0;
    const rnd = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const ease = (k) =>
      k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;

    const fx = $('.fx');
    const g = fx?.getContext('2d');
    const crowd = $('.crowd');
    const beaconEl = $('.beacon');
    const btile = $('.btile');
    const cbox = $('.cbox');
    const clab = $('.cbox .lab');
    const ctxt = $('.cbox .txt');

    if (!fx || !g || !crowd || !beaconEl || !btile || !cbox || !clab || !ctxt) {
      return undefined;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W = root.clientWidth;
    let H = root.clientHeight;
    let BY = 460;
    let TOP = 540;
    let BH = 320;

    const measure = () => {
      W = root.clientWidth;
      H = root.clientHeight;
      fx.width = W * dpr;
      fx.height = H * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);

      const rootRect = root.getBoundingClientRect();
      const beaconRect = beaconEl.getBoundingClientRect();
      const crowdRect = crowd.getBoundingClientRect();
      BY = beaconRect.top - rootRect.top + beaconRect.height / 2;
      TOP = crowdRect.top - rootRect.top;
      BH = crowdRect.height || 300;
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);

    const mobile = isMobile || W < 640;
    const AC = getComputedStyle(root).getPropertyValue('--ac').trim() || '46,125,91';
    const COL = `rgb(${AC})`;
    const al = (o) => `rgba(${AC},${o})`;

    const P = [];
    crowd.innerHTML = '';
    const fade = (p) =>
      `blur(${Math.max(0, (74 - p.t) * 0.045).toFixed(2)}px) contrast(${(
        0.36 +
        0.3 * p.depth
      ).toFixed(2)}) brightness(${(1 / (0.68 + 0.15 * p.depth)).toFixed(2)})`;

    function place(p, anywhere) {
      p.t = mobile ? 26 + rnd() * 52 : 31 + rnd() * 54;
      p.depth = mobile ? (p.t - 26) / 52 : (p.t - 31) / 54;
      const scaleFactor = mobile ? 0.58 : 1;
      p.w = (140 + (p.t - 31.8) * 2.4) * scaleFactor;
      p.h = p.w * 1.35;
      p.dir = rnd() < 0.5 ? 1 : -1;
      p.speed = 104 / (12 + rnd() * 26);
      p.x = anywhere ? -4 + rnd() * 108 : p.dir > 0 ? -10 : 110;
      p.v = 1;
      p.state = 'walk';
      p.reached = false;
      p.ph = rnd() * 6.283;
      p.f = 1.5 + p.speed * 0.22;
      p.bob = 0;
      p.px = (p.x / 100) * W;
      p.el.className = 'pw';
      p.el.style.cssText = `top:${p.t.toFixed(2)}%;width:${p.w.toFixed(
        1
      )}px;height:${p.h.toFixed(1)}px;z-index:${p.t | 0}`;
      p.img.src = PEEPS[(rnd() * PEEPS.length) | 0];
      p.img.style.filter = fade(p);
      p.img.style.transform = `scaleX(${p.dir})`;
    }

    const crowdCount = mobile ? 18 : 38;
    for (let i = 0; i < crowdCount; i++) {
      const el = document.createElement('div');
      el.innerHTML =
        '<div class="pe"><div class="hp"><img alt="" draggable="false" decoding="async"><i class="ok"><svg viewBox="0 0 24 24"><path fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"/></svg></i></div></div>';
      crowd.appendChild(el);
      const p = {
        el,
        pe: el.firstChild,
        hp: el.firstChild.firstChild,
        img: el.querySelector('img'),
      };
      place(p, true);
      P.push(p);
    }

    const head = (p) => [p.px, TOP + (BH * p.t) / 100 - p.h / 2 + p.h * 0.3 + p.bob];

    const slotCount = mobile ? 1 : 3;
    const S = Array.from({ length: slotCount }, () => {
      const tip = document.createElement('div');
      tip.className = 'tip';
      tip.innerHTML = '<div class="cen"><div class="tbox"></div></div>';
      root.appendChild(tip);
      return { tip, box: tip.querySelector('.tbox'), p: null };
    });

    let comp = null;
    const pop = (el, on) => {
      if (A) {
        A(
          el,
          [
            { transform: on ? 'scale(0)' : 'scale(1)', opacity: on ? 0 : 1 },
            { transform: on ? 'scale(1)' : 'scale(0)', opacity: on ? 1 : 0 },
          ],
          on ? { type: 'spring' } : { duration: 0.2 }
        );
      } else {
        el.style.transform = `scale(${on ? 1 : 0})`;
        el.style.opacity = on ? '1' : '0';
      }
    };

    const flip = (s) => {
      const d = s.d;
      const replyText = mobile && d.mobileReply ? d.mobileReply : d.reply;
      const set = () => {
        s.box.className = 'tbox reply';
        s.box.innerHTML = `<span class="tg ${d.rc}">${d.rtag}</span>“${replyText}”`;
      };
      if (A) {
        A(
          s.box,
          [
            { transform: 'perspective(600px) rotateX(0deg)' },
            { transform: 'perspective(600px) rotateX(90deg)' },
          ],
          { duration: 0.14, ease: 'easeIn' }
        ).then(() => {
          set();
          A(
            s.box,
            [
              { transform: 'perspective(600px) rotateX(-90deg)' },
              { transform: 'perspective(600px) rotateX(0deg)' },
            ],
            { type: 'spring' }
          );
        });
      } else {
        set();
      }
    };

    const hop = (p) => {
      if (A) {
        A(
          p.hp,
          [
            { transform: 'translateY(0px) scale(1)' },
            { transform: 'translateY(-24px) scale(1.06)' },
            { transform: 'translateY(0px) scale(1)' },
          ],
          { duration: 0.6, ease: [0.3, 0, 0.3, 1] }
        );
      }
    };

    const bump = (k) => {
      if (A) {
        A(
          btile,
          [
            { transform: 'scale(1)' },
            { transform: `scale(${k})` },
            { transform: 'scale(1)' },
          ],
          { duration: 0.45, ease: [0.3, 0, 0.2, 1] }
        );
      }
    };

    const hit = (c) => {
      if (frozen) return;
      const e = $(`.${c}`);
      if (!e) return;
      e.classList.remove('hit');
      void e.offsetWidth;
      e.classList.add('hit');
    };

    let side = 1;
    let di = 0;
    let nextAt = 0.6;

    function pick() {
      const act = S.filter((s) => s.p).map((s) => s.p.px);
      const cx = W / 2;
      const minEdge = mobile ? 0.2 : 0.14;
      const minGap = mobile ? 180 : 380;
      const ok = (p) => {
        if (p.state !== 'walk' || p.reached || p.t < (mobile ? 38 : 47)) return false;
        const f = p.px + ((p.dir * p.speed) / 100) * W * 2.4;
        return (
          p.px > W * minEdge &&
          p.px < W * (1 - minEdge) &&
          f > W * 0.1 &&
          f < W * 0.9 &&
          (mobile || Math.abs(p.px - cx) > 110) &&
          act.every((a) => Math.abs(a - p.px) > minGap)
        );
      };
      let c = P.filter(ok);
      const pref = c.filter((p) => (p.px - cx) * side > 0);
      if (pref.length) c = pref;
      if (!c.length) return null;
      side = -side;
      return c[(rnd() * c.length) | 0];
    }

    function start(now) {
      const s = S.find((slot) => !slot.p);
      if (!s) {
        nextAt = now + 0.2;
        return;
      }
      const p = pick();
      if (!p) {
        nextAt = now + 0.3;
        return;
      }
      s.p = p;
      s.d = data[di++ % data.length];
      s.t0 = now;
      s.st = 0;
      s.ly = 0;
      nextAt = now + 2.4;
      p.state = 'locked';
      p.el.style.zIndex = 200;
      p.img.style.filter = 'none';
      p.img.style.transform = `scaleX(${p.dir}) scale(1.07)`;
    }

    const envelope = (x, y, rot, sc) => {
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      g.scale(sc, sc);
      g.globalAlpha = 1;
      g.setLineDash([]);
      g.shadowColor = al(0.55);
      g.shadowBlur = 16;
      g.fillStyle = '#fff';
      g.strokeStyle = COL;
      g.lineWidth = 2;
      g.lineJoin = 'round';
      g.beginPath();
      g.roundRect(-15, -10.5, 30, 21, 4);
      g.fill();
      g.shadowBlur = 0;
      g.stroke();
      g.beginPath();
      g.moveTo(-12.5, -7.5);
      g.lineTo(0, 2.5);
      g.lineTo(12.5, -7.5);
      g.stroke();
      g.restore();
    };

    function drawReach(s, a, now, hx, hy) {
      const p = s.p;
      const P0 = [W / 2, BY];
      const P1 = [
        (P0[0] + hx) / 2,
        Math.min(BY, hy) - (26 + Math.abs(hx - P0[0]) * 0.07),
      ];
      const B = (u) => {
        const v = 1 - u;
        return [
          v * v * P0[0] + 2 * v * u * P1[0] + u * u * hx,
          v * v * P0[1] + 2 * v * u * P1[1] + u * u * hy,
        ];
      };
      const seg = (u0, u1, n) => {
        g.beginPath();
        for (let i = 0; i <= n; i++) {
          const q = B(u0 + ((u1 - u0) * i) / n);
          if (i) g.lineTo(q[0], q[1]);
          else g.moveTo(q[0], q[1]);
        }
        g.stroke();
      };

      g.strokeStyle = COL;
      g.lineCap = 'round';

      if (a < 3.75) {
        const R = p.w * 0.27;
        const k = Math.min(1, a / 0.5);
        const e = 1 - Math.pow(1 - k, 3);
        g.save();
        g.translate(hx, hy);
        g.rotate(now * 1.2);
        g.globalAlpha = 0.9 * k;
        g.lineWidth = 2;
        g.setLineDash([R * 0.5, R * 0.285]);
        g.beginPath();
        g.arc(0, 0, R * (2.2 - 1.2 * e), 0, 6.2832);
        g.stroke();
        g.restore();
      }

      if (a < 6.2) {
        g.save();
        g.lineWidth = 1.2;
        if (a < 3.75) {
          g.globalAlpha = 0.55;
          g.setLineDash([3, 6]);
          g.lineDashOffset = -now * 24;
          seg(0, Math.min(1, a / 0.6), 28);
        } else {
          g.globalAlpha = 0.35 * Math.min(1, (6.2 - a) / 0.4);
          seg(0, 1, 28);
        }
        g.restore();
      }

      if (a >= 2.9 && a < 3.75) {
        const u = ease((a - 2.9) / 0.85);
        g.save();
        g.shadowColor = al(0.8);
        g.shadowBlur = 14;
        for (let i = 0; i < 14; i++) {
          const u1 = u - (0.46 * i) / 14;
          const u0 = u - (0.46 * (i + 1)) / 14;
          if (u1 <= 0) break;
          const f = 1 - i / 14;
          g.globalAlpha = f * 0.22;
          g.lineWidth = 16 * f;
          seg(Math.max(0, u0), u1, 3);
          g.globalAlpha = f * 0.95;
          g.lineWidth = 6 * f + 1;
          seg(Math.max(0, u0), u1, 3);
        }
        g.restore();
        const q = B(u);
        const q2 = B(Math.min(1, u + 0.02));
        const dx = q2[0] - q[0];
        envelope(
          q[0],
          q[1],
          Math.atan2(q2[1] - q[1], Math.abs(dx) || 1e-6) *
            (dx >= 0 ? 1 : -1) *
            0.6,
          Math.min(1, (a - 2.9) / 0.15)
        );
      }

      if (a >= 3.75 && a < 4.4) {
        const k = (a - 3.75) / 0.65;
        const e = 1 - Math.pow(1 - k, 3);
        g.save();
        g.globalAlpha = 1 - k;
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(hx, hy, p.w * 0.2 + e * p.w * 0.32, 0, 6.2832);
        g.stroke();
        g.lineWidth = 2;
        for (let i = 0; i < 10; i++) {
          const an = (i / 10) * 6.2832 + s.t0;
          const r0 = p.w * 0.3 + e * p.w * 0.22;
          const r1 = r0 + 12 * (1 - k);
          g.beginPath();
          g.moveTo(hx + Math.cos(an) * r0, hy + Math.sin(an) * r0);
          g.lineTo(hx + Math.cos(an) * r1, hy + Math.sin(an) * r1);
          g.stroke();
        }
        g.restore();
      }

      if (a >= 5.3 && a < 6) {
        const u = 1 - ease((a - 5.3) / 0.7);
        g.save();
        for (let i = 0; i < 8; i++) {
          const u0 = u + (0.22 * i) / 8;
          const u1 = u + (0.22 * (i + 1)) / 8;
          if (u0 >= 1) break;
          g.globalAlpha = (1 - i / 8) * 0.7;
          g.lineWidth = 3 * (1 - i / 10);
          seg(u0, Math.min(1, u1), 3);
        }
        const q = B(u);
        g.globalAlpha = 1;
        g.shadowColor = al(0.8);
        g.shadowBlur = 12;
        g.fillStyle = COL;
        g.beginPath();
        g.arc(q[0], q[1], 6, 0, 6.2832);
        g.fill();
        g.shadowBlur = 0;
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(q[0], q[1], 2.4, 0, 6.2832);
        g.fill();
        g.restore();
      }
    }

    let mx = 0;
    let tmx = 0;
    const onMove = (e) => {
      tmx = (e.clientX - root.getBoundingClientRect().left) / W - 0.5;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    function tick(now, dt, draw) {
      mx += (tmx - mx) * Math.min(1, dt * 4);
      for (const p of P) {
        const tv = p.state === 'walk' ? 1 : p.state === 'locked' ? 0.45 : 0;
        p.v += (tv - p.v) * Math.min(1, dt * 5);
        p.x += p.dir * p.speed * p.v * dt;
        if ((p.x > 111 || p.x < -11) && p.state === 'walk') place(p, false);
        const s = Math.sin(now * Math.PI * p.f + p.ph);
        p.bob = -Math.abs(s) * (1.5 + 2.5 * p.depth) * p.v;
        p.px = (p.x / 100) * W - mx * p.depth * W * 0.02;
        if (draw) {
          p.pe.style.transform = `translate3d(${(p.px - p.w / 2).toFixed(
            1
          )}px,${(-p.h / 2 + p.bob).toFixed(1)}px,0) rotate(${(
            s *
            0.7 *
            p.v
          ).toFixed(2)}deg)`;
        }
      }

      if (now >= nextAt) start(now);
      if (draw) g.clearRect(0, 0, W, H);

      for (const s of S) {
        if (!s.p) continue;
        const a = now - s.t0;
        const p = s.p;
        const d = s.d;
        if (s.st < 1 && a >= 0.9) {
          s.st = 1;
          s.box.className = 'tbox';
          const signalText = mobile && d.mobileSignal ? d.mobileSignal : d.signal;
          s.box.innerHTML = `<span class="tg ${d.tc}">${d.tag}</span>${signalText}`;
          pop(s.box, true);
        }
        if (s.st < 2 && a >= 1.8) {
          s.st = 2;
          comp = { d, t0: now, n: -1 };
          clab.textContent = d.lab;
          ctxt.textContent = '';
          pop(cbox, true);
        }
        if (s.st < 3 && a >= 2.9) {
          s.st = 3;
          if (comp && comp.d === d) {
            pop(cbox, false);
            comp = null;
          }
          bump(1.16);
          hit('p1');
        }
        if (s.st < 4 && a >= 3.75) {
          s.st = 4;
          p.state = 'read';
          p.reached = true;
          p.img.style.filter = `drop-shadow(0 0 14px ${al(0.6)})`;
          hop(p);
        }
        if (s.st < 5 && a >= 4.45) {
          s.st = 5;
          flip(s);
          hit('p2');
        }
        if (s.st < 6 && a >= 6) {
          s.st = 6;
          bump(1.1);
          p.el.classList.add('done');
        }
        if (s.st < 7 && a >= 6.7) {
          s.st = 7;
          pop(s.box, false);
          p.state = 'walk';
          p.el.style.zIndex = p.t | 0;
          p.img.style.transform = `scaleX(${p.dir})`;
          p.img.style.filter = `drop-shadow(0 0 8px ${al(0.45)})`;
        }
        if (a >= 7.1) {
          s.p = null;
          continue;
        }
        if (draw) {
          const [hx, hy] = head(p);
          s.hx = hx;
          s.ty = hy - p.h * 0.21 - 14;
          let lift = 0;
          for (const o of S) {
            if (
              o !== s &&
              o.p &&
              o.t0 < s.t0 &&
              Math.abs(o.hx - hx) < 350 &&
              Math.abs(o.ty - s.ty) < 46
            ) {
              lift = -46;
            }
          }
          s.ly += (lift - s.ly) * Math.min(1, dt * 8);
          const margin = 12;
          const boxW = s.box.offsetWidth || 0;
          const half = Math.min(boxW / 2, Math.max(0, W / 2 - margin));
          const clampedX = Math.max(
            margin + half,
            Math.min(W - margin - half, hx)
          );
          const ty = mobile ? Math.max(BY + 36, s.ty + s.ly) : s.ty + s.ly;
          const maxOffset = Math.max(0, half - 14);
          const arrowOffset = Math.max(-maxOffset, Math.min(maxOffset, hx - clampedX));
          s.box.style.setProperty('--arrow-offset', `${arrowOffset.toFixed(1)}px`);
          s.tip.style.transform = `translate(${clampedX.toFixed(1)}px,${ty.toFixed(1)}px)`;
          drawReach(s, a, now, hx, hy);
        }
      }

      if (comp) {
        const L = mobile && comp.d.mobileLine ? comp.d.mobileLine : comp.d.line;
        const n = Math.ceil(Math.min(1, (now - comp.t0) / 0.8) * L.length);
        if (n !== comp.n) {
          comp.n = n;
          ctxt.textContent = L.slice(0, n);
        }
      }
    }

    let raf = 0;
    if (frozen) {
      let i = 0;
      for (; i < 1500; i++) {
        tick(i / 60, 1 / 60, false);
        if (
          i > 420 &&
          S.filter((s) => s.p).length >= Math.min(2, slotCount) &&
          S.some((s) => s.p && i / 60 - s.t0 > 3.32 && i / 60 - s.t0 < 3.4)
        ) {
          break;
        }
      }
      tick(i / 60, 0, true);
      $('.p1')?.classList.add('lit');
    } else {
      runAnim(
        root.querySelectorAll('h1 .w'),
        [
          { opacity: 0, transform: 'translateY(24px)', filter: 'blur(8px)' },
          { opacity: 1, transform: 'translateY(0px)', filter: 'blur(0px)' },
        ],
        { duration: 0.85, ease: [0.2, 0.7, 0.2, 1], delay: staggerDelay(0.07) }
      );
      runAnim(
        root.querySelectorAll('.lead,.search-wrap,.ctas'),
        [
          { opacity: 0, transform: 'translateY(14px)' },
          { opacity: 1, transform: 'translateY(0px)' },
        ],
        {
          duration: 0.75,
          ease: [0.2, 0.7, 0.2, 1],
          delay: staggerDelay(0.08, { startDelay: 0.2 }),
        }
      );
      runAnim(
        btile,
        [{ transform: 'scale(0)' }, { transform: 'scale(1)' }],
        { type: 'spring', delay: 0.55 }
      );
      runAnim(crowd, [{ opacity: 0 }, { opacity: 1 }], { duration: 0.85 });

      let last = performance.now();
      let now = 0;
      const loop = (ms) => {
        const dt = Math.min(0.25, Math.max(0, (ms - last) / 1000));
        last = ms;
        now += dt;
        tick(now, dt, true);
        raf = requestAnimationFrame(loop);
      };
      loop(last);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      S.forEach((s) => s.tip.remove());
      crowd.innerHTML = '';
    };
  }, [data, isMobile]);

  return (
    <section
      id="top"
      ref={ref}
      aria-label="Cosen campus marketplace hero"
      className={`rch ${className}`}
    >
      <style>{CSS}</style>

      {/* Atmospheric sage/mint background + soft white dome + grain */}
      <div className="bg" aria-hidden="true">
        <i className="b1" />
        <i className="b2" />
        <i className="b3" />
        <i className="b4" />
        <div className="dome" />
        <svg className="grain">
          <filter id="rch-n">
            <feTurbulence
              type="fractalNoise"
              baseFrequency=".8"
              numOctaves={2}
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#rch-n)" />
        </svg>
      </div>

      {/* Main Editorial Hero Content */}
      <div className="hero-content">
        <h1>
          <span className="ph p1">
            <span className="w">Campus</span> <span className="w">skills</span>
          </span>{' '}
          <span className="w">that</span>{' '}
          <span className="ph p2">
            <em>
              <span className="w">get</span> <span className="w">matched.</span>
            </em>
          </span>
        </h1>

        <p className="lead">
          Hire verified students for code, tutoring, design, and home-cooked
          food, enter 1v1 Playground matches, or chat anonymously on SendiYou.
          Sellers keep 90% in Razorpay Escrow.
        </p>

        {/* Campus Instant Search Bar + Quick Chips */}
        <div className="search-wrap">
          <form onSubmit={handleHeroSearch} className="search-form" role="search">
            <label htmlFor="hero-search-input" className="sr-only">
              Search campus services
            </label>
            <Search
              className="h-4 w-4 shrink-0 text-[#6b6a65]"
              aria-hidden="true"
            />
            <input
              id="hero-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tutoring, debugging, tiffin, or SendiYou"
              className="search-input"
            />
            <button
              id="hero-search-btn"
              type="submit"
              aria-label="Find campus services"
              className="search-btn"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          <div className="chips" aria-label="Popular campus searches">
            <span className="chips-label">Popular:</span>
            {QUICK_SEARCH_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() =>
                  navigate(`/browse?search=${encodeURIComponent(chip)}`)
                }
                className="chip"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>

        {/* Primary & Secondary CTAs */}
        <div className="ctas">
          <Link to="/signup" id="hero-cta-primary" className="btn pri">
            Join with college email
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link to="/browse" id="hero-cta-secondary" className="btn">
            Find campus services
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Live Cosen Beacon + Compose Pill + Walking Student Crowd */}
      <div className="stage-wrap" aria-hidden="true">
        <div className="beacon-slot">
          <div className="beacon">
            <div className="btile">
              <GraduationCap className="h-5 w-5 sm:h-7 sm:w-7" strokeWidth={2.1} />
            </div>
          </div>
          <div className="compose">
            <div className="cen">
              <div className="cbox">
                <span className="lab" />
                <span className="txt" />
                <i className="caret" />
              </div>
            </div>
          </div>
        </div>
        <div className="crowd" />
      </div>

      {/* Animated Bézier Arc & Reply Canvas Layer */}
      <canvas className="fx" aria-hidden="true" />
    </section>
  );
}

export default CosenCrowdHero;
