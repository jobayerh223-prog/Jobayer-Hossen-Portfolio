-- ============================================================================
-- Portfolio CMS Database Schema & Seed Script for Netlify DB (Neon PostgreSQL)
-- Run this once in Netlify Dashboard -> Extensions / Netlify DB -> SQL Editor
-- ============================================================================

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'AI Automation',
  tags TEXT[] NOT NULL DEFAULT '{}',
  metrics TEXT NOT NULL DEFAULT '',
  client TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  challenge TEXT NOT NULL DEFAULT '',
  solution TEXT NOT NULL DEFAULT '',
  results TEXT[] NOT NULL DEFAULT '{}',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  highlighted BOOLEAN NOT NULL DEFAULT FALSE,
  short_desc TEXT NOT NULL DEFAULT '',
  full_desc TEXT NOT NULL DEFAULT '',
  deliverables TEXT[] NOT NULL DEFAULT '{}',
  tools TEXT[] NOT NULL DEFAULT '{}',
  timeline TEXT NOT NULL DEFAULT '',
  ideal_for TEXT NOT NULL DEFAULT '',
  media_url TEXT NOT NULL DEFAULT '',
  media_type TEXT NOT NULL DEFAULT 'image',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS testimonials (
  id TEXT PRIMARY KEY,
  author TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT '',
  company TEXT NOT NULL DEFAULT '',
  avatar TEXT NOT NULL DEFAULT '',
  rating INTEGER NOT NULL DEFAULT 5,
  quote TEXT NOT NULL DEFAULT '',
  metrics TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS experiences (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL,
  company TEXT NOT NULL DEFAULT '',
  period TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  metrics TEXT NOT NULL DEFAULT '',
  achievements TEXT[] NOT NULL DEFAULT '{}',
  image TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- Seed Initial Projects
-- ----------------------------------------------------------------------------
INSERT INTO projects (id, title, category, tags, metrics, client, description, image, challenge, solution, results, sort_order)
VALUES
  (
    'project-1',
    'ScaleSaaS — Autonomous AI Multi-Channel Content Machine',
    'AI Automation',
    ARRAY['AI Automation', 'Make.com', 'SaaS Growth'],
    '4.2M Organic Views in 90 Days · 28 Hours Saved / Week',
    'CloudScale AI',
    'Architected an automated multi-channel content engine that ingests the CEO’s weekly voice memos, extracts core insights via custom prompt pipelines, and formats them into LinkedIn carousels, X threads, and newsletter drafts ready for 1-click review.',
    '/src/assets/images/portfolio_ai_automation_1794063324207.jpg',
    'The founding team had incredible domain knowledge but zero time to produce regular content, leaving their brand invisible to prospective enterprise buyers.',
    'Built an end-to-end Make.com automation that connects Whisper, GPT-4o, and Airtable to draft 12 high-retention posts weekly from a 20-minute audio memo.',
    ARRAY[
      'Over 4.2 million organic impressions in the first 90 days',
      '28 hours saved per week for the executive leadership team',
      '84 high-intent enterprise demo requests attributed directly to LinkedIn'
    ],
    1
  ),
  (
    'project-2',
    'Fintech NextGen — Stop-The-Scroll Carousel & Visual Identity',
    'Visual Design',
    ARRAY['Visual Design', 'Carousels', 'Brand Identity'],
    '+340% Engagement Rate · 45K New Followers',
    'Vaultly Financial',
    'Complete overhaul of the social visual language for a modern consumer fintech brand. Introduced high-contrast editorial typography, vibrant neon accent framing, and swipe-inducing carousel hooks that drove record bookmark rates.',
    '/src/assets/images/portfolio_social_growth_1794063322459.jpg',
    'Previous social graphics were flat, corporate, and continually scrolled past in mobile feeds with less than 0.8% average engagement.',
    'Engineered a distinctive dark-mode visual system with Archivo Narrow display typography, neon purple-pink accents, and data visualizations that made complex finance topics visually irresistible.',
    ARRAY[
      'Engagement rate spiked from 0.8% to 3.52%',
      '45,000 targeted followers gained within 5 months',
      'Carousel save/bookmark rate reached 18.4% (platform benchmark is 3%)'
    ],
    2
  ),
  (
    'project-3',
    'Velo Studio — Minimalist Brand Identity & Social Design Suite',
    'Visual Design',
    ARRAY['Visual Design', 'Brand Identity', 'Templates'],
    'Complete Brand Suite · 85 High-Converting Templates',
    'Velo Creative Tech',
    'Designed an agency-grade brand identity system and social asset ecosystem tailored for rapid digital deployment, featuring modular Figma components, custom palettes, and ready-to-post story assets.',
    '/src/assets/images/portfolio_brand_identity_1794063324689.jpg',
    'The brand suffered from inconsistent visual execution across different team members, undermining brand authority with potential enterprise clients.',
    'Delivered an exhaustive social brand toolkit with foolproof typography pairings, 85 modular component templates, and detailed style rules.',
    ARRAY[
      '100% brand consistency achieved across all digital customer touchpoints',
      'Creative production turnaround slashed from 3 days to under 30 minutes',
      'Brand won multiple visual design mentions in leading design newsletters'
    ],
    3
  ),
  (
    'project-4',
    'Agentic Summit — Viral Launch Campaign & Organic Funnel',
    'Social Media Strategy',
    ARRAY['Social Media Strategy', 'Campaign Launch', 'Growth'],
    '14,500 Waitlist Registrations · $0 Paid Ad Spend',
    'Agentic AI Global',
    'Executed an aggressive organic social media teaser and thought-leadership campaign on X and LinkedIn for a flagship virtual AI event, driving viral sharing loops and exponential waitlist expansion.',
    '/src/assets/images/blog_content_strategy_1794063323736.jpg',
    'Organizers had an ambitious goal of 10,000 attendees with only 6 weeks until kickoff and zero paid media budget.',
    'Designed a high-urgency countdown campaign with speaker quote carousels, sneak-peek keynote slides, and automated reply bots for bonus whitepaper downloads.',
    ARRAY[
      '14,500 qualified registrations generated 100% organically',
      'Over 6,200 retweets and LinkedIn reposts during the 4-week push',
      'Sponsorship revenue exceeded initial target by 180%'
    ],
    4
  )
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- Seed Initial Services
-- ----------------------------------------------------------------------------
INSERT INTO services (id, title, caption, highlighted, short_desc, full_desc, deliverables, tools, timeline, ideal_for, media_url, media_type, sort_order)
VALUES
  (
    'social-media-strategy',
    'Social Media Strategy & Management',
    'Growth Core',
    FALSE,
    'High-retention content calendars, viral hook engineering, and multi-channel distribution across LinkedIn, X, and Instagram.',
    'A complete organic social operating system. High-retention content pillars, viral hooks, and cadence engineered to convert followers into inbound clients.',
    ARRAY[
      'Multi-channel organic content roadmap & monthly calendars',
      'High-converting hook scripting and copywriting',
      'Community engagement & comment response playbooks',
      'Weekly performance analytics & audience retention audits',
      'Platform-specific format optimization (Carousels, Threads, Reels)'
    ],
    ARRAY['Notion', 'Buffer', 'Typefully', 'Canva Pro', 'Figma'],
    'Ongoing Monthly Retainer (or 4-week Sprint)',
    'Founders and startups looking for consistent organic inbound without spending hours posting manually.',
    '/src/assets/images/portfolio_social_growth_1794063322459.jpg',
    'image',
    1
  ),
  (
    'ai-tools-automation',
    'AI Tools & Workflow Automation',
    'Autonomous Engine',
    TRUE,
    'Autonomous AI content pipelines that generate, repurpose, caption, and schedule multi-format assets with zero manual friction.',
    'Transform 1 core idea into 15+ multi-platform assets automatically. Custom automated pipelines connecting LLMs, voice transcription, and distribution channels.',
    ARRAY[
      'Custom Make.com & Zapier autonomous workflow pipelines',
      'Automated podcast/video-to-carousel & thread repurposing',
      'Custom GPT prompt libraries tuned to your brand voice',
      'Auto-captioning, audio cleanup, and asset formatting bots',
      'Self-updating content repository & airtable database integration'
    ],
    ARRAY['Make.com', 'Zapier', 'OpenAI API', 'Claude', 'Airtable', 'Descript'],
    '2–3 Week Custom Build + Training',
    'Busy creators and lean teams wanting agency-level output with solo-founder resources.',
    '/src/assets/images/portfolio_ai_automation_1794063324207.jpg',
    'image',
    2
  ),
  (
    'visual-design-creatives',
    'High-Impact Visual & Creative Design',
    'Brand Systems',
    FALSE,
    'Agency-grade visual design: high-retention carousels, striking brand kits, YouTube thumbnails, and ad creatives.',
    'Visuals that demand attention in crowded algorithmic feeds. Bold typographic hierarchy, high-contrast color theory, and bespoke layouts that elevate credibility.',
    ARRAY[
      'Bespoke multi-slide carousel templates (LinkedIn & Instagram)',
      'High-CTR YouTube thumbnails & short-form cover graphics',
      'Full social media brand identity kit (fonts, palette, badges)',
      'Paid social ad creative variations (Facebook, IG, TikTok)',
      'Vector icon sets and custom illustrative infographic assets'
    ],
    ARRAY['Figma', 'Adobe Photoshop', 'Illustrator', 'Midjourney', 'After Effects'],
    '1–2 Weeks per asset sprint',
    'Brands with great ideas that need visually stunning assets to match their technical credibility.',
    '/src/assets/images/portfolio_brand_identity_1794063324689.jpg',
    'image',
    3
  ),
  (
    'short-form-repurposing',
    'Short-Form Video & Content Repurposing',
    'Media Multiplier',
    FALSE,
    'Transform long-form podcasts, webinars, and voice memos into viral vertical clips, carousels, and threaded summaries.',
    'Maximize the ROI of every word you record. Fast-turnaround AI-assisted editing, dynamic kinetic typography, and multi-platform distribution designed for maximum retention.',
    ARRAY[
      'High-velocity vertical video editing (Reels, Shorts, TikTok)',
      'Dynamic animated subtitles & hook transitions',
      'Long-form video to 10-slide carousel conversions',
      'Thread extractions and quote graphics for X & LinkedIn',
      'Batch scheduling and automated publishing workflows'
    ],
    ARRAY['Premiere Pro', 'Descript', 'CapCut Pro', 'Make.com', 'Figma'],
    'Weekly sprints / Recurring retainer',
    'Podcasters, founders, and creators with existing long-form media wanting 10x distribution reach.',
    '/src/assets/images/blog_content_strategy_1794063323736.jpg',
    'image',
    4
  )
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- Seed Initial Work Experience
-- ----------------------------------------------------------------------------
INSERT INTO experiences (id, role, company, period, location, description, metrics, achievements, image, sort_order)
VALUES
  (
    '01',
    'Lead Social Media Strategist & AI Specialist',
    'Apex Scale / Consultant',
    '2022 – Present',
    'Remote',
    'Partnering with early-stage tech founders, AI startups, and creator businesses to build automated content engines and high-impact visual branding.',
    '15M+ Organic Views · 35+ Brands Scaled',
    ARRAY[
      'Scaled 35+ brand accounts across LinkedIn, Twitter/X, and Instagram to over 15M combined organic views',
      'Engineered automated AI content pipelines cutting weekly content production time from 20 hours to under 4 hours per client',
      'Achieved average 320% increase in qualified inbound DM inquiries across B2B clients'
    ],
    '/src/assets/images/portfolio_ai_automation_1794063324207.jpg',
    1
  ),
  (
    '02',
    'Senior Growth & Content Manager',
    'ViralScale Creative Studio',
    '2020 – 2022',
    'New York / Remote',
    'Directed multi-channel organic campaigns for 25+ fast-growing SaaS and consumer tech clients, supervising creative workflows and automation.',
    '12M+ Impressions · 94% Retention',
    ARRAY[
      'Managed content calendar execution generating 12M+ monthly impressions across client portfolio',
      'Pioneered early AI transcription and automated asset resizing workflows across a team of 6 designers',
      'Maintained a 94% client retention rate over 24 consecutive months'
    ],
    '/src/assets/images/portfolio_social_growth_1794063322459.jpg',
    2
  ),
  (
    '03',
    'Creative Designer & Visual Strategist',
    'HyperGrowth Digital Agency',
    '2018 – 2020',
    'Hybrid',
    'Designed high-converting visual assets, carousels, and landing pages for DTC and tech brands seeking distinctive digital authority.',
    '450+ Carousels · 14.8% Save Rate',
    ARRAY[
      'Designed over 450+ high-retention carousels with an average save rate of 14.8%',
      'Developed modular brand design systems adopted across 30+ startup clients',
      'Boosted paid social ROAS by an average of 42% through iterative creative hook testing'
    ],
    '/src/assets/images/portfolio_brand_identity_1794063324689.jpg',
    3
  )
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- Seed Initial Testimonials
-- ----------------------------------------------------------------------------
INSERT INTO testimonials (id, author, role, company, avatar, rating, quote, metrics, sort_order)
VALUES
  ('test-1', 'Cristiano Ronaldo', 'Athlete & Entrepreneur', 'CR7 Brand', 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=120&h=120&auto=format&fit=crop&crop=faces&q=80', 5, 'This product has completely transformed how we work. The interface is intuitive and the features are exactly what we needed.', '+410% Reach', 1),
  ('test-2', 'Jensen Huang', 'CEO & Founder', 'NVIDIA', 'https://images.unsplash.com/photo-1552374196-c4e7ffc6e126?w=120&h=120&auto=format&fit=crop&crop=faces&q=80', 5, 'I''ve tried many solutions, but this one stands out for its simplicity and power. Highly recommended!', '4x Output', 2),
  ('test-3', 'Antony Raphy', 'Staff Product Designer', 'Studio Craft', 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=120&h=120&auto=format&fit=crop&crop=faces&q=80', 5, 'The team behind this is incredibly responsive and the product keeps getting better with each update.', '98% Satisfaction', 3),
  ('test-4', 'Leo Das', 'Managing Director', 'Das Capital', 'https://images.unsplash.com/photo-1507591064344-4c6ce005b128?w=120&h=120&auto=format&fit=crop&crop=faces&q=80', 5, 'Best investment we''ve made this year. The ROI has been incredible and our team loves using it.', '3.8x ROI', 4),
  ('test-5', 'Sarah Chen', 'VP of Product', 'Apex Systems', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&h=120&auto=format&fit=crop&crop=faces&q=80', 5, 'Switching to this platform cut our team onboarding time in half. New members are productive on day one.', '50% Faster Onboarding', 5),
  ('test-6', 'Marcus Williams', 'Principal Architect', 'HyperScale', 'https://images.unsplash.com/photo-1463453091185-61582044d556?w=120&h=120&auto=format&fit=crop&crop=faces&q=80', 5, 'The analytics engine alone is worth it. We finally have real-time visibility across our entire architecture.', '100% Visibility', 6)
ON CONFLICT (id) DO NOTHING;
