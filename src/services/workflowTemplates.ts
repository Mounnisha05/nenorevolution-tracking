import type { StepPhase, StepPriority, StepStatus } from '../types';

export interface StepTemplate {
  phase: StepPhase; name: string; description: string;
  priority: StepPriority; estimatedDays: number; approvalRequired: boolean;
}

const ns = 'Not Started' as StepStatus;
const nr = 'Not Required' as const;
const pe = 'Pending' as const;

const s = (phase: StepPhase, name: string, desc: string, priority: StepPriority, days: number, approval = false): StepTemplate =>
  ({ phase, name, description: desc, priority, estimatedDays: days, approvalRequired: approval });

export const WORKFLOW_TEMPLATES: Record<string, StepTemplate[]> = {
  seo: [
    s('Planning',   'Client Requirement Collection', 'Gather client goals, target pages, KPIs, competitors', 'High', 1),
    s('Planning',   'Website Access Collection',     'Collect GA4, GSC, CMS, hosting access credentials',   'High', 1),
    s('Research',   'Competitor Research',           'Analyse top 5 competitors — keywords, backlinks, content', 'High', 2),
    s('Research',   'Keyword Research',              'Find high-volume, low-competition target keywords',    'Critical', 3),
    s('Research',   'Search Intent Mapping',         'Map keywords to informational/commercial/transactional intent', 'High', 1),
    s('Approval',   'SEO Strategy Approval',         'Present full strategy to client for sign-off',        'Critical', 1, true),
    s('Execution',  'Technical SEO Audit',           'Audit crawlability, indexing, redirects, sitemaps',   'Critical', 2),
    s('Execution',  'Core Web Vitals Analysis',      'Measure and fix LCP, FID, CLS across pages',         'High', 2),
    s('Execution',  'On-Page Optimization',          'Optimise meta titles, H1s, headings, image alt',     'High', 3),
    s('Execution',  'Content Planning',              'Create content calendar based on keyword clusters',   'High', 2),
    s('Execution',  'Internal Linking',              'Build strategic internal link structure',             'Medium', 2),
    s('Execution',  'Schema Implementation',         'Add structured data for FAQs, products, articles',   'Medium', 1),
    s('Execution',  'Backlink Strategy',             'Identify prospects and execute outreach campaign',    'High', 5),
    s('Testing',    'Performance Monitoring',        'Set up rank tracking, traffic alerts in GSC/GA4',    'High', 1),
    s('Follow-up',  'Ranking Tracking',              'Monitor weekly keyword rankings and flag drops',      'Medium', 30),
    s('Completion', 'Monthly Reporting',             'Deliver monthly performance report to client',        'High', 1, true),
  ],
  trophy: [
    s('Planning',   'Requirement Collection',       'Collect trophy type, size, quantity, engraving details', 'High', 1),
    s('Planning',   'Trophy Concept Discussion',    'Discuss design ideas, material, finish with client',  'High', 1),
    s('Execution',  'Design Creation',              'Create trophy design artwork with branding elements', 'High', 2),
    s('Approval',   'Customer Approval',            'Share design with customer and get written approval', 'Critical', 1, true),
    s('Execution',  'Material Selection',           'Select and procure acrylic, metal, wood, crystal',   'High', 2),
    s('Execution',  'Laser Cutting',                'Cut trophy body using CNC/laser machine per design',  'Critical', 2),
    s('Execution',  'UV Printing',                  'Apply UV printing for logos, text, artwork',         'High', 1),
    s('Execution',  'Assembly Process',             'Assemble all trophy components and base fittings',   'High', 1),
    s('Review',     'Quality Check',                'Inspect finish, print clarity, structural integrity', 'Critical', 1),
    s('Correction', 'Rework if Needed',             'Fix any defects or reprint damaged components',      'High', 1),
    s('Delivery',   'Packaging',                    'Pack trophy securely with foam and branded box',     'Medium', 1),
    s('Delivery',   'Dispatch',                     'Ship or hand-deliver with proof of delivery',        'High', 1),
    s('Follow-up',  'Delivery Confirmation',        'Confirm client received and is satisfied',           'High', 1, true),
    s('Completion', 'Feedback Collection',          'Collect review and close order with invoice',        'Medium', 1),
  ],
  shopify: [
    s('Planning',   'Requirement Analysis',         'Gather store goals, product catalog, competitor stores', 'High', 1),
    s('Planning',   'Store Structure Planning',     'Plan collections, navigation, page hierarchy',        'High', 1),
    s('Approval',   'Scope & Timeline Approval',    'Get client sign-off on project scope and timeline',  'Critical', 1, true),
    s('Execution',  'Theme Setup',                  'Install, configure and customise Shopify theme',     'High', 2),
    s('Execution',  'UI/UX Design',                 'Design homepage, collection, product, cart pages',   'High', 3),
    s('Execution',  'Liquid Development',           'Custom Liquid template and section development',     'Critical', 4),
    s('Execution',  'App Integration',              'Integrate required apps — reviews, upsell, email',   'High', 2),
    s('Execution',  'SEO Optimization',             'Configure meta fields, sitemap, URL structure',      'High', 2),
    s('Execution',  'Speed Optimization',           'Optimise images, scripts, lazy loading for Core Web Vitals', 'High', 1),
    s('Approval',   'Client Review',                'Walkthrough store with client and collect feedback', 'Critical', 1, true),
    s('Testing',    'Testing',                      'Test checkout, payment, mobile, cross-browser',      'Critical', 2),
    s('Correction', 'Bug Fixing',                   'Fix all issues found in testing and client review',  'High', 2),
    s('Delivery',   'Deployment',                   'Go live — point domain, remove password, publish',   'Critical', 1),
    s('Follow-up',  'Performance Monitoring',       'Monitor analytics, speed scores, and conversion rate', 'Medium', 7),
    s('Completion', 'Handover & Training',          'Train client on Shopify admin and deliver documentation', 'High', 1, true),
  ],
  design: [
    s('Planning',   'Requirement Collection',       'Gather design brief, brand guidelines, references',  'High', 1),
    s('Research',   'Competitor Visual Research',   'Analyse competitor design styles and trends',        'Medium', 1),
    s('Execution',  'Concept Development',          'Create 2-3 initial design concepts',                 'High', 2),
    s('Approval',   'Concept Approval',             'Present concepts to client and get direction',       'Critical', 1, true),
    s('Execution',  'Design Development',           'Develop approved concept into full design',          'High', 3),
    s('Execution',  'Responsive Design',            'Adapt design for mobile, tablet, desktop',           'High', 2),
    s('Review',     'Internal Review',              'Internal design review for quality and consistency', 'High', 1),
    s('Approval',   'Client Final Approval',        'Get client sign-off on final design files',         'Critical', 1, true),
    s('Correction', 'Revisions',                    'Implement requested changes from client feedback',   'Medium', 2),
    s('Delivery',   'File Export & Handoff',        'Export in all required formats and deliver assets',  'High', 1),
    s('Completion', 'Project Closure',              'Archive files, send invoice, close project',        'Low', 1),
  ],
  marketing: [
    s('Planning',   'Campaign Briefing',            'Define campaign goals, budget, audience, timeline',  'High', 1),
    s('Research',   'Market & Audience Research',   'Research target audience demographics and interests', 'High', 2),
    s('Research',   'Competitor Campaign Analysis', 'Analyse competitor campaigns and messaging',         'Medium', 1),
    s('Approval',   'Campaign Strategy Approval',   'Get sign-off on strategy, channels, and budget',    'Critical', 1, true),
    s('Execution',  'Content Creation',             'Create copy, visuals, videos for all channels',     'High', 4),
    s('Execution',  'Ad Setup',                     'Set up campaigns in Meta Ads / Google Ads',         'High', 2),
    s('Execution',  'Campaign Launch',              'Go live across all planned channels',               'Critical', 1),
    s('Review',     'Performance Review (Week 1)',  'Monitor CTR, CPM, conversions and optimise',        'High', 7),
    s('Correction', 'Campaign Optimisation',        'A/B test creatives, adjust bids and targeting',     'High', 7),
    s('Follow-up',  'Performance Monitoring',       'Weekly performance tracking and reporting',          'Medium', 14),
    s('Completion', 'Campaign Report',              'Final campaign report with ROI analysis for client', 'High', 1, true),
  ],
  development: [
    s('Planning',   'Requirement Analysis',         'Document functional and non-functional requirements', 'High', 2),
    s('Planning',   'Technical Architecture',       'Design system architecture, tech stack, DB schema',  'High', 2),
    s('Approval',   'Architecture Approval',        'Get team/client approval on technical approach',     'Critical', 1, true),
    s('Execution',  'Environment Setup',            'Set up dev, staging, production environments',       'High', 1),
    s('Execution',  'Core Feature Development',     'Build primary features as per requirements',        'Critical', 7),
    s('Execution',  'UI Development',               'Build frontend UI components and pages',             'High', 4),
    s('Execution',  'API Integration',              'Integrate third-party APIs and services',            'High', 2),
    s('Execution',  'Database Implementation',      'Implement database models, queries, migrations',     'High', 2),
    s('Testing',    'Unit & Integration Testing',   'Write and run automated test suites',               'High', 2),
    s('Testing',    'QA Testing',                   'Full manual QA across all features and edge cases', 'Critical', 2),
    s('Correction', 'Bug Fixing',                   'Fix all bugs found in QA and code review',         'High', 2),
    s('Approval',   'Client UAT',                   'Client user acceptance testing and sign-off',       'Critical', 2, true),
    s('Delivery',   'Deployment',                   'Deploy to production with CI/CD pipeline',          'Critical', 1),
    s('Follow-up',  'Post-Launch Monitoring',       'Monitor errors, performance, uptime post-launch',   'High', 7),
    s('Completion', 'Documentation & Handover',     'Deliver technical docs and train the team',         'Medium', 1),
  ],
  social: [
    s('Planning',   'Social Media Audit',           'Audit current profiles, followers, engagement',     'High', 1),
    s('Planning',   'Content Strategy',             'Define content pillars, tone, posting frequency',   'High', 2),
    s('Approval',   'Strategy Approval',            'Get client approval on social media strategy',      'Critical', 1, true),
    s('Execution',  'Content Calendar',             'Create monthly content calendar with topics',       'High', 2),
    s('Execution',  'Content Creation',             'Design posts, reels, stories, carousels',          'High', 5),
    s('Execution',  'Copywriting',                  'Write captions, hashtags, CTAs for all posts',     'High', 2),
    s('Approval',   'Content Approval',             'Get client approval on content before publishing', 'High', 1, true),
    s('Execution',  'Scheduling & Publishing',      'Schedule content using Buffer/Later/Meta Suite',   'Medium', 1),
    s('Review',     'Engagement Management',        'Monitor and respond to comments, DMs, mentions',   'High', 30),
    s('Follow-up',  'Performance Tracking',         'Track reach, engagement, follower growth weekly',  'Medium', 7),
    s('Completion', 'Monthly Report',               'Deliver monthly social media analytics report',    'High', 1, true),
  ],
  video: [
    s('Planning',   'Creative Brief',               'Define video concept, audience, goals, duration',   'High', 1),
    s('Execution',  'Script Writing',               'Write detailed shooting script and dialogue',       'High', 2),
    s('Approval',   'Script Approval',              'Get client sign-off on script before shooting',    'Critical', 1, true),
    s('Execution',  'Storyboarding',                'Create visual storyboard for all scenes',          'High', 1),
    s('Execution',  'Location & Equipment Setup',   'Book locations, set up lights, camera, audio',    'High', 1),
    s('Execution',  'Shooting',                     'Film all scenes as per script and storyboard',    'Critical', 2),
    s('Execution',  'Rough Cut Editing',            'Assemble first cut with all footage',             'High', 2),
    s('Approval',   'Rough Cut Approval',           'Client reviews rough cut and provides feedback',  'Critical', 1, true),
    s('Execution',  'Fine Edit & Color Grading',    'Final edit with color grade, effects, music',     'High', 2),
    s('Execution',  'Sound Design',                 'Add music, SFX, voiceover, and mixing',           'High', 1),
    s('Review',     'Final Review',                 'Internal final quality review before delivery',   'High', 1),
    s('Delivery',   'Export & Delivery',            'Export in required formats and deliver to client', 'Critical', 1),
    s('Completion', 'Project Closure',              'Archive footage, send invoice, close project',    'Low', 1),
  ],
  print: [
    s('Planning',   'Requirement Collection',       'Collect print specs: size, qty, paper, finish',    'High', 1),
    s('Execution',  'Design/Artwork Preparation',   'Prepare print-ready artwork in correct resolution', 'High', 2),
    s('Approval',   'Artwork Approval',             'Client approves artwork before sending to print',  'Critical', 1, true),
    s('Execution',  'Pre-Press Check',              'Check bleed, trim, CMYK, font embed, resolution', 'High', 1),
    s('Execution',  'Printing',                     'Print on approved machine with correct settings',  'Critical', 2),
    s('Review',     'Quality Inspection',           'Inspect print quality, colour accuracy, finish',  'Critical', 1),
    s('Correction', 'Reprint if Needed',            'Reprint any rejected batches',                    'High', 1),
    s('Delivery',   'Cutting & Finishing',          'Cut, laminate, fold, bind as required',           'High', 1),
    s('Delivery',   'Packing & Dispatch',           'Pack securely and dispatch to client',            'High', 1),
    s('Completion', 'Delivery Confirmation',        'Confirm receipt and collect feedback',            'Medium', 1, true),
  ],
};

// Keyword aliases for matching
export const CATEGORY_ALIASES: Record<string, string> = {
  'search engine': 'seo', 'digital marketing seo': 'seo', 'organic': 'seo',
  'award': 'trophy', 'memento': 'trophy', 'plaque': 'trophy', 'crystal': 'trophy',
  'ecommerce': 'shopify', 'e-commerce': 'shopify', 'online store': 'shopify', 'woocommerce': 'shopify',
  'website': 'development', 'web app': 'development', 'mobile app': 'development',
  'app': 'development', 'software': 'development', 'react': 'development', 'next': 'development',
  'graphic': 'design', 'logo': 'design', 'branding': 'design', 'ui': 'design', 'ux': 'design',
  'social media': 'social', 'instagram': 'social', 'facebook': 'social', 'linkedin': 'social',
  'ads': 'marketing', 'campaign': 'marketing', 'ppc': 'marketing', 'google ads': 'marketing',
  'film': 'video', 'reel': 'video', 'youtube': 'video', 'editing': 'video',
  'flyer': 'print', 'banner': 'print', 'brochure': 'print', 'poster': 'print', 'visiting card': 'print',
};

export function findTemplateKey(taskName: string, category: string): string | null {
  const combined = `${taskName} ${category}`.toLowerCase();
  // Direct key match
  if (WORKFLOW_TEMPLATES[combined.trim()]) return combined.trim();
  for (const key of Object.keys(WORKFLOW_TEMPLATES)) {
    if (combined.includes(key)) return key;
  }
  // Alias match
  for (const [alias, key] of Object.entries(CATEGORY_ALIASES)) {
    if (combined.includes(alias)) return key;
  }
  return null;
}
