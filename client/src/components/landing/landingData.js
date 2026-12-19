import {
    BookOpen,
    Code,
    Palette,
    Camera,
    Music,
    Zap,
} from 'lucide-react';

import categoryWheelVideo from '../../assets/category-wheel.webm';
import categoryWheelPoster from '../../assets/category-wheel-poster.jpg';

import person1 from '../../assets/person1.jpg';
import person2 from '../../assets/person2.jpg';
import person3 from '../../assets/person3.jpg';
import person4 from '../../assets/person4.jpg';
import person5 from '../../assets/person5.jpg';
import person6 from '../../assets/person6.jpg';

import imgSendiYou from '../../assets/hero_banner_images/sendiyou.png';

import vidTech from '../../assets/hero_banner_images/tech_coding.webm';
import imgTechPoster from '../../assets/hero_banner_images/tech_coding_poster.jpg';
import vidDesign from '../../assets/hero_banner_images/art_design.webm';
import imgDesignPoster from '../../assets/hero_banner_images/art_design_poster.jpg';
import vidStudy from '../../assets/hero_banner_images/study_helper.webm';
import imgStudyPoster from '../../assets/hero_banner_images/study_helper_poster.jpg';

export const FONT_MONO =
    "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

export const QUICK_SEARCH_CHIPS = [
    'Python Debugging',
    'Club Logo',
    'Calculus Tutoring',
    'Event Photography',
    'SendiYou',
];

export const CATEGORY_WHEEL_MEDIA = {
    video: categoryWheelVideo,
    poster: categoryWheelPoster,
};

export const PILLARS = [
    {
        id: 'pillar-freelance',
        tag: 'Tech & Coding',
        meta: 'From ₹50 · Vetted Campus Creators',
        title: 'Hire campus developers',
        desc: 'Book coding, debugging, and project help from vetted senior students.',
        href: '/browse?category=Tech%20%26%20Coding',
        cta: 'Find developers',
        video: vidTech,
        image: imgTechPoster,
        imageAlt: 'Campus coding and technical freelance services preview',
        darkVisual: true,
    },
    {
        id: 'pillar-design',
        tag: 'Art & Design',
        meta: 'From ₹50 · Club & Brand Kits',
        title: 'Commission campus designers',
        desc: 'Get club logos, event posters, UI mockups, and presentations designed fast.',
        href: '/browse?category=Art%20%26%20Design',
        cta: 'Explore designers',
        video: vidDesign,
        image: imgDesignPoster,
        imageAlt: 'Campus design and creative services preview',
        darkVisual: true,
    },
    {
        id: 'pillar-study',
        tag: 'Study Helper',
        meta: 'From ₹50 · 1-on-1 Exam Prep',
        title: 'Ace exams with campus toppers',
        desc: 'Book structured study sessions, notes walkthroughs, and assignment guidance.',
        href: '/browse?category=Study%20Helper',
        cta: 'Find study helpers',
        video: vidStudy,
        image: imgStudyPoster,
        imageAlt: 'Campus tutoring and exam prep preview',
        darkVisual: true,
    },
    {
        id: 'pillar-sendiyou',
        tag: 'SendiYou',
        meta: '0% Fee · Mutual identity reveal',
        title: 'Join blind SendiYou chats',
        desc: 'Talk under A, B, or C aliases at 0% fee.',
        href: '/browse?category=SendiYou',
        cta: 'Join SendiYou rooms',
        image: imgSendiYou,
        imageAlt: 'SendiYou anonymous campus alias chat preview',
        darkVisual: true,
    },
];

export const CATEGORIES = [
    {
        name: 'Study Helper',
        icon: BookOpen,
        tag: 'From ₹50',
        desc: 'Notes and exam tutoring',
        accent: false,
    },
    {
        name: 'Tech & Coding',
        icon: Code,
        tag: 'From ₹50',
        desc: 'Apps, scripts, and debugging',
        accent: false,
    },
    {
        name: 'Art & Design',
        icon: Palette,
        tag: 'From ₹50',
        desc: 'Club logos and UI kits',
        accent: false,
    },
    {
        name: 'Photography',
        icon: Camera,
        tag: 'From ₹50',
        desc: 'Portraits and fest shoots',
        accent: false,
    },
    {
        name: 'Other Talents',
        icon: Music,
        tag: 'From ₹50',
        desc: 'Music, edits, and fitness',
        accent: false,
    },
    {
        name: 'SendiYou',
        icon: Zap,
        tag: '0% fee',
        desc: 'Blind 1-on-1 and group chats',
        accent: true,
    },
];

export const SELLER_PAYOUT_TIERS = [
    { tier: 'Bronze', payout: '90%', fee: '10% fee' },
    { tier: 'Silver', payout: '94%', fee: '6% fee' },
    { tier: 'Gold', payout: '97%', fee: '3% fee' },
];

export const SAMPLE_PEER_SERVICES = [
    {
        id: 'sample-1',
        title: 'Python Debugging & Full CS Tutoring',
        sellerName: 'Arjun Mehta',
        department: "Computer Science '26",
        avatar: person2,
        category: 'Tech & Coding',
        deliveryDays: 1,
        price: 499,
    },
    {
        id: 'sample-2',
        title: 'Club Logo & Brand Guide',
        sellerName: 'Priya Patel',
        department: "Fine Arts '26",
        avatar: person1,
        category: 'Art & Design',
        deliveryDays: 2,
        price: 599,
    },
    {
        id: 'sample-3',
        title: 'Calculus II & Linear Algebra Tutoring',
        sellerName: 'Rahul Sharma',
        department: "Mathematics '25",
        avatar: person3,
        category: 'Study Helper',
        deliveryDays: 1,
        price: 449,
    },
    {
        id: 'sample-4',
        title: 'Reels & Fest Aftermovie Video Editing',
        sellerName: 'Anjali Gupta',
        department: "Media & Film '25",
        avatar: person4,
        category: 'Other Talents',
        deliveryDays: 2,
        price: 399,
    },
    {
        id: 'sample-5',
        title: 'Campus Portrait & Fest Photography',
        sellerName: 'Divya Nair',
        department: "Visual Media '26",
        avatar: person5,
        category: 'Photography',
        deliveryDays: 2,
        price: 999,
    },
    {
        id: 'sample-6',
        title: 'Acoustic Guitar Beginner Sessions',
        sellerName: 'Meera Iyer',
        department: "Music '27",
        avatar: person6,
        category: 'Other Talents',
        deliveryDays: 1,
        price: 299,
    },
];

export const ESCROW_STEPS = [
    {
        number: '01',
        title: 'Verify your college identity',
        desc: 'Register with a .edu or .ac.in email and upload your university ID card.',
        badge: 'Campus-gated',
        preview: {
            header: 'Step 01 · Identity Gate',
            status: 'ID Card Approved',
            checks: [
                { label: 'University email', value: 'arjun.m@nitk.edu.in' },
                { label: 'Student ID review', value: 'Verified by Campus Ops' },
                { label: 'Marketplace access', value: 'Buyer + Seller Unlocked' },
            ],
            note: 'Zero outsiders can browse, chat, or list services inside your campus feed.',
        },
    },
    {
        number: '02',
        title: 'Place a protected order',
        desc: 'Pay via UPI or card with Cosen Order Protection and chat in real time.',
        badge: 'Order protected',
        preview: {
            header: 'Step 02 · Order #CSN-409',
            status: 'Order Active & Tracked',
            checks: [
                { label: 'Payment method', value: 'UPI / Online Checkout' },
                { label: 'Order value', value: '₹499 (Order Protected)' },
                { label: 'Order chat room', value: 'Active · Real-time Socket' },
            ],
            note: 'Verified creator starts work while your order stays tracked until delivery.',
        },
    },
    {
        number: '03',
        title: 'Confirm work & 48h creator payout',
        desc: 'Approve the delivery to credit the creator balance — withdrawable within 48 hours.',
        badge: '48h creator payout',
        preview: {
            header: 'Step 03 · Settlement',
            status: 'Ready for Approval',
            checks: [
                { label: 'Creator earnings (Bronze)', value: '₹449 (90% of order)' },
                { label: 'Withdrawal SLA', value: 'Within 48 hours to UPI / Bank' },
                { label: 'Dispute safeguard', value: 'Moderator chat transcript audit' },
            ],
            note: 'Reviews and ratings unlock only after the buyer confirms delivery.',
        },
    },
];

export const CONVERSION_RULES = [
    'Verified .edu and .ac.in students only',
    'Handpicked Verified Campus Creators & 48h payouts',
    '0% platform fee on SendiYou blind chats',
];

