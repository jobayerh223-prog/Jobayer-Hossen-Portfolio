import type { SiteContentData } from '../src/types/cms.ts';

export const DEFAULT_SITE_CONTENT: SiteContentData = {
  projects: [
    {
      id: 'project-1',
      title: 'ScaleSaaS — Autonomous AI Multi-Channel Content Machine',
      category: 'AI Automation',
      tags: ['AI Automation', 'Make.com', 'SaaS Growth'],
      metrics: '4.2M Organic Views in 90 Days · 28 Hours Saved / Week',
      client: 'CloudScale AI',
      description:
        'Architected an automated multi-channel content engine that ingests the CEO’s weekly voice memos, extracts core insights via custom prompt pipelines, and formats them into LinkedIn carousels, X threads, and newsletter drafts ready for 1-click review.',
      image: '/src/assets/images/portfolio_ai_automation_1794063324207.jpg',
      challenge:
        'The founding team had incredible domain knowledge but zero time to produce regular content, leaving their brand invisible to prospective enterprise buyers.',
      solution:
        'Built an end-to-end Make.com automation that connects Whisper, GPT-4o, and Airtable to draft 12 high-retention posts weekly from a 20-minute audio memo.',
      results: [
        'Over 4.2 million organic impressions in the first 90 days',
        '28 hours saved per week for the executive leadership team',
        '84 high-intent enterprise demo requests attributed directly to LinkedIn',
      ],
      sortOrder: 1,
    },
    {
      id: 'project-2',
      title: 'Fintech NextGen — Stop-The-Scroll Carousel & Visual Identity',
      category: 'Visual Design',
      tags: ['Visual Design', 'Carousels', 'Brand Identity'],
      metrics: '+340% Engagement Rate · 45K New Followers',
      client: 'Vaultly Financial',
      description:
        'Complete overhaul of the social visual language for a modern consumer fintech brand. Introduced high-contrast editorial typography, vibrant neon accent framing, and swipe-inducing carousel hooks that drove record bookmark rates.',
      image: '/src/assets/images/portfolio_social_growth_1794063322459.jpg',
      challenge:
        'Previous social graphics were flat, corporate, and continually scrolled past in mobile feeds with less than 0.8% average engagement.',
      solution:
        'Engineered a distinctive dark-mode visual system with Archivo Narrow display typography, neon purple-pink accents, and data visualizations that made complex finance topics visually irresistible.',
      results: [
        'Engagement rate spiked from 0.8% to 3.52%',
        '45,000 targeted followers gained within 5 months',
        'Carousel save/bookmark rate reached 18.4% (platform benchmark is 3%)',
      ],
      sortOrder: 2,
    },
    {
      id: 'project-3',
      title: 'Velo Studio — Minimalist Brand Identity & Social Design Suite',
      category: 'Visual Design',
      tags: ['Visual Design', 'Brand Identity', 'Templates'],
      metrics: 'Complete Brand Suite · 85 High-Converting Templates',
      client: 'Velo Creative Tech',
      description:
        'Designed an agency-grade brand identity system and social asset ecosystem tailored for rapid digital deployment, featuring modular Figma components, custom palettes, and ready-to-post story assets.',
      image: '/src/assets/images/portfolio_brand_identity_1794063324689.jpg',
      challenge:
        'The brand suffered from inconsistent visual execution across different team members, undermining brand authority with potential enterprise clients.',
      solution:
        'Delivered an exhaustive social brand toolkit with foolproof typography pairings, 85 modular component templates, and detailed style rules.',
      results: [
        '100% brand consistency achieved across all digital customer touchpoints',
        'Creative production turnaround slashed from 3 days to under 30 minutes',
        'Brand won multiple visual design mentions in leading design newsletters',
      ],
      sortOrder: 3,
    },
    {
      id: 'project-4',
      title: 'Agentic Summit — Viral Launch Campaign & Organic Funnel',
      category: 'Social Media Strategy',
      tags: ['Social Media Strategy', 'Campaign Launch', 'Growth'],
      metrics: '14,500 Waitlist Registrations · $0 Paid Ad Spend',
      client: 'Agentic AI Global',
      description:
        'Executed an aggressive organic social media teaser and thought-leadership campaign on X and LinkedIn for a flagship virtual AI event, driving viral sharing loops and exponential waitlist expansion.',
      image: '/src/assets/images/blog_content_strategy_1794063323736.jpg',
      challenge:
        'Organizers had an ambitious goal of 10,000 attendees with only 6 weeks until kickoff and zero paid media budget.',
      solution:
        'Designed a high-urgency countdown campaign with speaker quote carousels, sneak-peek keynote slides, and automated reply bots for bonus whitepaper downloads.',
      results: [
        '14,500 qualified registrations generated 100% organically',
        'Over 6,200 retweets and LinkedIn reposts during the 4-week push',
        'Sponsorship revenue exceeded initial target by 180%',
      ],
      sortOrder: 4,
    },
  ],
  services: [
    {
      id: 'social-media-strategy',
      title: 'Social Media Strategy & Management',
      caption: 'Growth Core',
      highlighted: false,
      shortDesc:
        'High-retention content calendars, viral hook engineering, and multi-channel distribution across LinkedIn, X, and Instagram.',
      fullDesc:
        'A complete organic social operating system. High-retention content pillars, viral hooks, and cadence engineered to convert followers into inbound clients.',
      deliverables: [
        'Multi-channel organic content roadmap & monthly calendars',
        'High-converting hook scripting and copywriting',
        'Community engagement & comment response playbooks',
        'Weekly performance analytics & audience retention audits',
        'Platform-specific format optimization (Carousels, Threads, Reels)',
      ],
      tools: ['Notion', 'Buffer', 'Typefully', 'Canva Pro', 'Figma'],
      timeline: 'Ongoing Monthly Retainer (or 4-week Sprint)',
      idealFor:
        'Founders and startups looking for consistent organic inbound without spending hours posting manually.',
      mediaUrl: '/src/assets/images/portfolio_social_growth_1794063322459.jpg',
      mediaType: 'image',
      sortOrder: 1,
    },
    {
      id: 'ai-tools-automation',
      title: 'AI Tools & Workflow Automation',
      caption: 'Autonomous Engine',
      highlighted: true,
      shortDesc:
        'Autonomous AI content pipelines that generate, repurpose, caption, and schedule multi-format assets with zero manual friction.',
      fullDesc:
        'Transform 1 core idea into 15+ multi-platform assets automatically. Custom automated pipelines connecting LLMs, voice transcription, and distribution channels.',
      deliverables: [
        'Custom Make.com & Zapier autonomous workflow pipelines',
        'Automated podcast/video-to-carousel & thread repurposing',
        'Custom GPT prompt libraries tuned to your brand voice',
        'Auto-captioning, audio cleanup, and asset formatting bots',
        'Self-updating content repository & airtable database integration',
      ],
      tools: ['Make.com', 'Zapier', 'OpenAI API', 'Claude', 'Airtable', 'Descript'],
      timeline: '2–3 Week Custom Build + Training',
      idealFor:
        'Busy creators and lean teams wanting agency-level output with solo-founder resources.',
      mediaUrl: '/src/assets/images/portfolio_ai_automation_1794063324207.jpg',
      mediaType: 'image',
      sortOrder: 2,
    },
    {
      id: 'visual-design-creatives',
      title: 'High-Impact Visual & Creative Design',
      caption: 'Brand Systems',
      highlighted: false,
      shortDesc:
        'Agency-grade visual design: high-retention carousels, striking brand kits, YouTube thumbnails, and ad creatives.',
      fullDesc:
        'Visuals that demand attention in crowded algorithmic feeds. Bold typographic hierarchy, high-contrast color theory, and bespoke layouts that elevate credibility.',
      deliverables: [
        'Bespoke multi-slide carousel templates (LinkedIn & Instagram)',
        'High-CTR YouTube thumbnails & short-form cover graphics',
        'Full social media brand identity kit (fonts, palette, badges)',
        'Paid social ad creative variations (Facebook, IG, TikTok)',
        'Vector icon sets and custom illustrative infographic assets',
      ],
      tools: ['Figma', 'Adobe Photoshop', 'Illustrator', 'Midjourney', 'After Effects'],
      timeline: '1–2 Weeks per asset sprint',
      idealFor:
        'Brands with great ideas that need visually stunning assets to match their technical credibility.',
      mediaUrl: '/src/assets/images/portfolio_brand_identity_1794063324689.jpg',
      mediaType: 'image',
      sortOrder: 3,
    },
    {
      id: 'short-form-repurposing',
      title: 'Short-Form Video & Content Repurposing',
      caption: 'Media Multiplier',
      highlighted: false,
      shortDesc:
        'Transform long-form podcasts, webinars, and voice memos into viral vertical clips, carousels, and threaded summaries.',
      fullDesc:
        'Maximize the ROI of every word you record. Fast-turnaround AI-assisted editing, dynamic kinetic typography, and multi-platform distribution designed for maximum retention.',
      deliverables: [
        'High-velocity vertical video editing (Reels, Shorts, TikTok)',
        'Dynamic animated subtitles & hook transitions',
        'Long-form video to 10-slide carousel conversions',
        'Thread extractions and quote graphics for X & LinkedIn',
        'Batch scheduling and automated publishing workflows',
      ],
      tools: ['Premiere Pro', 'Descript', 'CapCut Pro', 'Make.com', 'Figma'],
      timeline: 'Weekly sprints / Recurring retainer',
      idealFor:
        'Podcasters, founders, and creators with existing long-form media wanting 10x distribution reach.',
      mediaUrl: '/src/assets/images/blog_content_strategy_1794063323736.jpg',
      mediaType: 'image',
      sortOrder: 4,
    },
  ],
  experiences: [
    {
      id: '01',
      role: 'Lead Social Media Strategist & AI Specialist',
      company: 'Apex Scale / Consultant',
      period: '2022 – Present',
      location: 'Remote',
      description:
        'Partnering with early-stage tech founders, AI startups, and creator businesses to build automated content engines and high-impact visual branding.',
      metrics: '15M+ Organic Views · 35+ Brands Scaled',
      achievements: [
        'Scaled 35+ brand accounts across LinkedIn, Twitter/X, and Instagram to over 15M combined organic views',
        'Engineered automated AI content pipelines cutting weekly content production time from 20 hours to under 4 hours per client',
        'Achieved average 320% increase in qualified inbound DM inquiries across B2B clients',
      ],
      image: '/src/assets/images/portfolio_ai_automation_1794063324207.jpg',
      sortOrder: 1,
    },
    {
      id: '02',
      role: 'Senior Growth & Content Manager',
      company: 'ViralScale Creative Studio',
      period: '2020 – 2022',
      location: 'New York / Remote',
      description:
        'Directed multi-channel organic campaigns for 25+ fast-growing SaaS and consumer tech clients, supervising creative workflows and automation.',
      metrics: '12M+ Impressions · 94% Retention',
      achievements: [
        'Managed content calendar execution generating 12M+ monthly impressions across client portfolio',
        'Pioneered early AI transcription and automated asset resizing workflows across a team of 6 designers',
        'Maintained a 94% client retention rate over 24 consecutive months',
      ],
      image: '/src/assets/images/portfolio_social_growth_1794063322459.jpg',
      sortOrder: 2,
    },
    {
      id: '03',
      role: 'Creative Designer & Visual Strategist',
      company: 'HyperGrowth Digital Agency',
      period: '2018 – 2020',
      location: 'Hybrid',
      description:
        'Designed high-converting visual assets, carousels, and landing pages for DTC and tech brands seeking distinctive digital authority.',
      metrics: '450+ Carousels · 14.8% Save Rate',
      achievements: [
        'Designed over 450+ high-retention carousels with an average save rate of 14.8%',
        'Developed modular brand design systems adopted across 30+ startup clients',
        'Boosted paid social ROAS by an average of 42% through iterative creative hook testing',
      ],
      image: '/src/assets/images/portfolio_brand_identity_1794063324689.jpg',
      sortOrder: 3,
    },
  ],
  testimonials: [
    {
      id: 'test-1',
      author: 'Cristiano Ronaldo',
      role: 'Athlete & Entrepreneur',
      company: 'CR7 Brand',
      avatar:
        'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=120&h=120&auto=format&fit=crop&crop=faces&q=80',
      rating: 5,
      quote:
        'This product has completely transformed how we work. The interface is intuitive and the features are exactly what we needed.',
      metrics: '+410% Reach',
      sortOrder: 1,
    },
    {
      id: 'test-2',
      author: 'Jensen Huang',
      role: 'CEO & Founder',
      company: 'NVIDIA',
      avatar:
        'https://images.unsplash.com/photo-1552374196-c4e7ffc6e126?w=120&h=120&auto=format&fit=crop&crop=faces&q=80',
      rating: 5,
      quote:
        "I've tried many solutions, but this one stands out for its simplicity and power. Highly recommended!",
      metrics: '4x Output',
      sortOrder: 2,
    },
    {
      id: 'test-3',
      author: 'Antony Raphy',
      role: 'Staff Product Designer',
      company: 'Studio Craft',
      avatar:
        'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=120&h=120&auto=format&fit=crop&crop=faces&q=80',
      rating: 5,
      quote:
        'The team behind this is incredibly responsive and the product keeps getting better with each update.',
      metrics: '98% Satisfaction',
      sortOrder: 3,
    },
    {
      id: 'test-4',
      author: 'Leo Das',
      role: 'Managing Director',
      company: 'Das Capital',
      avatar:
        'https://images.unsplash.com/photo-1507591064344-4c6ce005b128?w=120&h=120&auto=format&fit=crop&crop=faces&q=80',
      rating: 5,
      quote:
        "Best investment we've made this year. The ROI has been incredible and our team loves using it.",
      metrics: '3.8x ROI',
      sortOrder: 4,
    },
    {
      id: 'test-5',
      author: 'Sarah Chen',
      role: 'VP of Product',
      company: 'Apex Systems',
      avatar:
        'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&h=120&auto=format&fit=crop&crop=faces&q=80',
      rating: 5,
      quote:
        'Switching to this platform cut our team onboarding time in half. New members are productive on day one.',
      metrics: '50% Faster Onboarding',
      sortOrder: 5,
    },
    {
      id: 'test-6',
      author: 'Marcus Williams',
      role: 'Principal Architect',
      company: 'HyperScale',
      avatar:
        'https://images.unsplash.com/photo-1463453091185-61582044d556?w=120&h=120&auto=format&fit=crop&crop=faces&q=80',
      rating: 5,
      quote:
        'The analytics engine alone is worth it. We finally have real-time visibility across our entire architecture.',
      metrics: '100% Visibility',
      sortOrder: 6,
    },
    {
      id: 'test-7',
      author: 'Priya Nair',
      role: 'Head of Design',
      company: 'Design Lab',
      avatar:
        'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=120&h=120&auto=format&fit=crop&crop=faces&q=80',
      rating: 5,
      quote:
        'Customer support is phenomenal. Every single question is resolved within minutes with exceptional care.',
      metrics: '<5m Response Time',
      sortOrder: 7,
    },
    {
      id: 'test-8',
      author: 'Tom Eriksson',
      role: 'Founder & CEO',
      company: 'NorthTech',
      avatar:
        'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=120&h=120&auto=format&fit=crop&crop=faces&q=80',
      rating: 5,
      quote:
        'We evaluated dozens of tools before picking this one. Nothing else even comes close to its polish and speed.',
      metrics: '2.8M Viral Reach',
      sortOrder: 8,
    },
    {
      id: 'test-9',
      author: 'Aisha Okafor',
      role: 'Director of Operations',
      company: 'GlobalSync',
      avatar:
        'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=120&h=120&auto=format&fit=crop&crop=faces&q=80',
      rating: 5,
      quote:
        'The mobile workflows are seamless. I manage mission-critical deployments on the go without missing a beat.',
      metrics: '99.9% Uptime',
      sortOrder: 9,
    },
    {
      id: 'test-10',
      author: 'David Park',
      role: 'Group PM',
      company: 'Flowstate',
      avatar:
        'https://images.unsplash.com/photo-1545167622-3a6ac756afa4?w=120&h=120&auto=format&fit=crop&crop=faces&q=80',
      rating: 5,
      quote:
        'Our entire engineering and design staff adopted it without friction. That has never happened with prior tooling.',
      metrics: '100% Team Adoption',
      sortOrder: 10,
    },
    {
      id: 'test-11',
      author: 'Lena Müller',
      role: 'Chief Technology Officer',
      company: 'Quantum Labs',
      avatar:
        'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=120&h=120&auto=format&fit=crop&crop=faces&q=80',
      rating: 5,
      quote:
        'Automation features save us over 25 hours every single week. It paid for itself in less than a month.',
      metrics: '25 hrs Saved / wk',
      sortOrder: 11,
    },
    {
      id: 'test-12',
      author: 'Ravi Shankar',
      role: 'Creative Director',
      company: 'Luminary',
      avatar:
        'https://images.unsplash.com/photo-1548142813-c348350df52b?w=120&h=120&auto=format&fit=crop&crop=faces&q=80',
      rating: 5,
      quote:
        'Incredible attention to detail. Every transition and gesture feels silky, fluid, and delightful.',
      metrics: '+38K Followers',
      sortOrder: 12,
    },
  ],
};
