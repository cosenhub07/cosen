import {
    BookOpen,
    Code,
    Palette,
    UtensilsCrossed,
    Camera,
    Trophy,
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

import imgTech from '../../assets/hero_banner_images/Tech_help.png';
import imgSendiYou from '../../assets/hero_banner_images/sendiyou.png';
import imgPlayground from '../../assets/hero_banner_images/playground.png';
import imgFood from '../../assets/hero_banner_images/foodfriendship.png';

export const FONT_MONO =
    "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

export const QUICK_SEARCH_CHIPS = [
    'Python Debugging',
    'Homemade Tiffin',
    'Club Logo',
    '1v1 Match',
    'SendiYou',
];

export const CATEGORY_WHEEL_MEDIA = {
    video: categoryWheelVideo,
    poster: categoryWheelPoster,
};

export const PILLARS = [
    {
        id: 'pillar-freelance',
        tag: 'Freelance Services',
        meta: 'From ₹50 · 10% escrow fee',
        title: 'Hire campus freelancers',
        desc: 'Book coding, design, and tutoring from ₹50; sellers keep 90%.',
        href: '/browse?category=Tech%20%26%20Coding',
        cta: 'Find developers',
        image: imgTech,
        imageAlt: 'Campus coding and technical freelance services preview',
        darkVisual: false,
    },
    {
        id: 'pillar-food',
        tag: 'Food Friendship',
        meta: 'From ₹10 · Hostel pickup or delivery',
        title: 'Order home-cooked campus meals',
        desc: 'Share hostel tiffins, snacks, and evening chai starting from ₹10.',
        href: '/browse?category=Food%20Friendship',
        cta: 'Find campus meals',
        image: imgFood,
        imageAlt: 'Home-cooked hostel tiffin and campus meals preview',
        darkVisual: false,
    },
    {
        id: 'pillar-playground',
        tag: 'Playground',
        meta: '1v1 Dual-Escrow · Mutual result vote',
        title: 'Enter 1v1 Playground matches',
        desc: 'Both players lock stakes in escrow and confirm the winner.',
        href: '/browse?category=Playground',
        cta: 'See Playground matches',
        image: imgPlayground,
        imageAlt: 'Campus 1v1 Playground competitive matches preview',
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
        name: 'Food Friendship',
        icon: UtensilsCrossed,
        tag: 'From ₹10',
        desc: 'Hostel meals and snacks',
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
        name: 'Playground',
        icon: Trophy,
        tag: 'Dual stake',
        desc: '1v1 staked campus matches',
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
        title: 'Homemade Rajma Chawal Tiffin',
        sellerName: 'Anjali Gupta',
        department: "Home Science '25",
        avatar: person4,
        category: 'Food Friendship',
        deliveryDays: 1,
        price: 80,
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
        title: 'Fund the escrow room',
        desc: 'Pay by UPI or card into Razorpay Escrow and chat in real time.',
        badge: 'Escrow locked',
        preview: {
            header: 'Step 02 · Order #CSN-409',
            status: 'Funds Held in Escrow',
            checks: [
                { label: 'Payment method', value: 'Razorpay UPI Escrow' },
                { label: 'Amount locked', value: '₹499 (Protected)' },
                { label: 'Order chat room', value: 'Active · Real-time Socket' },
            ],
            note: 'Seller starts work with guaranteed funding while buyer funds stay protected.',
        },
    },
    {
        number: '03',
        title: 'Confirm work to release payout',
        desc: 'Approve the delivery to send 90% to the student, or raise a dispute.',
        badge: '90%–97% payout',
        preview: {
            header: 'Step 03 · Settlement',
            status: 'Ready for Approval',
            checks: [
                { label: 'Seller payout (Bronze)', value: '₹449 (90% of order)' },
                { label: 'Silver / Gold tiers', value: '94% to 97% payout' },
                { label: 'Dispute safeguard', value: 'Moderator chat transcript audit' },
            ],
            note: 'Reviews and ratings unlock only after the buyer confirms delivery.',
        },
    },
];

export const CONVERSION_RULES = [
    'Verified .edu and .ac.in students only',
    '90% to 97% seller payout via Razorpay Escrow',
    '0% platform fee on SendiYou blind chats',
];

