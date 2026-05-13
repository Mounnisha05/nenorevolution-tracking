import type { StepPhase, StepPriority } from '../types';

export interface StepTemplate {
  phase: StepPhase; name: string; description: string;
  priority: StepPriority; estimatedDays: number; approvalRequired: boolean;
}

const s = (phase: StepPhase, name: string, desc: string, priority: StepPriority, days: number, approval = false): StepTemplate =>
  ({ phase, name, description: desc, priority, estimatedDays: days, approvalRequired: approval });

export const WORKFLOW_TEMPLATES: Record<string, StepTemplate[]> = {
  seo: [
    s('Planning',   '[CRM] Client Requirement Collection',   'CRM gathers client goals, target pages, KPIs, market, and competitors',           'High',     1),
    s('Planning',   '[CRM] Advance Payment Collection',      'CRM collects SEO retainer advance and sends receipt to client',                    'Critical', 1, true),
    s('Planning',   '[Web Dev] Website Access Collection',   'Web dev collects GA4, GSC, CMS, hosting, and analytics access from client',        'High',     1),
    s('Research',   '[Web Dev] Technical SEO Audit',         'Web dev audits crawlability, indexation, sitemaps, redirects, canonical tags',     'Critical', 2),
    s('Research',   '[Web Dev] Core Web Vitals Analysis',    'Web dev measures and analyses LCP, INP, CLS using PageSpeed and CrUX data',       'High',     1),
    s('Research',   '[Web Dev] Competitor Research',         'Web dev analyses top 5 competitors — keywords, backlinks, content strategy',       'High',     2),
    s('Research',   '[Web Dev] Keyword Research',            'Web dev finds high-volume, low-competition target keywords using Ahrefs/SEMrush',  'Critical', 3),
    s('Research',   '[Web Dev] Search Intent Mapping',       'Web dev maps all keywords to informational/commercial/transactional intent types', 'High',     1),
    s('Approval',   '[CRM] SEO Strategy Approval',           'CRM presents full SEO strategy and keyword plan to client for sign-off',           'Critical', 1, true),
    s('Execution',  '[Web Dev] On-Page Optimization',        'Web dev optimises meta titles, H1s, headings, image alt tags, URL structure',      'High',     3),
    s('Execution',  '[Web Dev] Content Planning',            'Web dev creates content calendar based on keyword clusters and gaps',               'High',     2),
    s('Execution',  '[Web Dev] Internal Linking',            'Web dev builds strategic internal link structure for PageRank distribution',        'Medium',   2),
    s('Execution',  '[Web Dev] Schema Implementation',       'Web dev adds structured data for FAQs, products, articles, local business',        'Medium',   1),
    s('Execution',  '[Designer] Image Generation & Alt SEO', 'Designer creates/optimises images with proper alt tags and file names for SEO',    'Medium',   1),
    s('Execution',  '[Web Dev] Backlink Strategy',           'Web dev identifies link prospects and executes outreach campaign for quality links','High',     5),
    s('Testing',    '[Web Dev] Performance Monitoring Setup','Web dev sets up rank tracking, traffic alerts in GSC/GA4/Ahrefs',                 'High',     1),
    s('Follow-up',  '[Web Dev] Ranking Tracking',            'Web dev monitors weekly keyword rankings and flags significant drops',             'Medium',  30),
    s('Completion', '[CRM] Monthly Report Delivery',         'CRM delivers monthly SEO performance report to client with ranking data',          'High',     1, true),
    s('Completion', '[CRM] Remaining Payment Collection',    'CRM follows up and collects any remaining SEO balance payment from client',        'Critical', 1, true),
  ],
  trophy: [
    s('Planning',   '[CRM] Order Requirement Collection',    'CRM collects trophy type, size, qty, engraving text, event date, delivery deadline', 'High',     1),
    s('Planning',   '[CRM] Advance Payment Collection',      'CRM collects advance payment and sends payment confirmation to client',               'Critical', 1, true),
    s('Planning',   '[CRM] Design Brief Preparation',        'CRM prepares detailed design brief and shares with design team',                      'High',     1),
    s('Execution',  '[Designer] Design Discussion',          'Designer calls/meets customer to understand visual requirements and preferences',      'High',     1),
    s('Execution',  '[Designer] Design Creation',            'Designer creates trophy artwork in required dimensions with branding elements',        'High',     2),
    s('Approval',   '[CRM] Customer Design Approval',        'CRM shares design preview with customer and collects written/WhatsApp approval',      'Critical', 1, true),
    s('Execution',  '[Designer] CNC File Preparation',       'Designer prepares CNC-ready vector files (.dxf/.cdr) for the CNC operator',          'High',     1),
    s('Execution',  '[Designer] Laser Cutting File Prep',    'Designer prepares laser cutting files with correct dimensions and tolerances',        'High',     1),
    s('Execution',  '[Designer] Print File Creation',        'Designer prepares print-ready UV/flatbed print files in CMYK at correct resolution', 'High',     1),
    s('Execution',  '[CNC Operator] CNC Operation',          'CNC operator runs CNC machine to cut/engrave trophy body as per design file',        'Critical', 2),
    s('Execution',  '[Laser Team] Laser Cutting Process',    'Laser team performs laser cutting of acrylic/wood/metal components',                 'Critical', 1),
    s('Execution',  '[Printing Team] Printing Process',      'Printing team prints UV/flatbed design on trophy surface with colour accuracy',      'Critical', 1),
    s('Execution',  '[Assembly Team] Assembly Process',      'Assembly team assembles all trophy components, base, stand, and fittings',           'Critical', 1),
    s('Review',     '[QC Team] Quality Inspection',          'QC team inspects finish quality, engraving precision, print clarity, structure',     'Critical', 1),
    s('Correction', '[Production] Rework / Correction',      'Production team fixes defects, reprints, re-cuts, or re-engraves as needed',         'High',     1),
    s('Execution',  '[Designer] Product Photography',        'Designer/photographer captures high-quality product photos and videos for portfolio','Medium',   1),
    s('Delivery',   '[Packaging] Packing Process',           'Packaging team packs trophy securely with foam inserts and branded packaging box',   'High',     1),
    s('Delivery',   '[Dispatch] Dispatch Process',           'Dispatch team ships via courier or arranges hand delivery with tracking details',    'Critical', 1),
    s('Follow-up',  '[CRM] Delivery Follow-up',              'CRM confirms delivery receipt and checks customer satisfaction via WhatsApp/call',   'High',     1),
    s('Follow-up',  '[CRM] Customer Feedback Collection',    'CRM collects written/video testimonial and 5-star review from customer',            'High',     1, true),
    s('Completion', '[CRM] Remaining Payment Collection',    'CRM follows up and collects remaining balance payment from customer',               'Critical', 1, true),
    s('Completion', '[CRM] Order Closure',                   'CRM closes the order, archives files, updates CRM, and sends final invoice',        'Medium',   1),
  ],
  'crystal trophy': null as any, // alias handled in findTemplateKey
  'custom trophy': null as any,
  'metal trophy': null as any,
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
  // ── Ecotrophy AEO (Answer Engine Optimization) ──────────────
  aeo: [
    s('Planning',   'AEO Goal Definition',           'Define target questions, featured snippet goals, voice search targets',     'High',     1),
    s('Research',   'Question Research',             'Find top questions users ask via PAA, Reddit, Quora, Answer the Public',   'Critical', 2),
    s('Research',   'Search Intent Analysis',        'Map questions to informational / navigational / conversational intent',     'High',     1),
    s('Research',   'Competitor Answer Audit',       'Audit which competitors own featured snippets and PAA boxes',              'High',     2),
    s('Approval',   'AEO Strategy Approval',         'Present question-answer strategy to management for sign-off',             'Critical', 1, true),
    s('Execution',  'FAQ Schema Implementation',     'Build and deploy FAQ, HowTo, QA structured data on key pages',            'Critical', 2),
    s('Execution',  'Direct Answer Content Writing', 'Write concise 40-60 word direct answers targeting featured snippets',      'High',     3),
    s('Execution',  'Voice Search Optimization',     'Optimise content for conversational queries (Google Assistant, Siri)',      'High',     2),
    s('Execution',  'Entity Optimization',           'Build topic authority using entity-based content clusters',               'High',     2),
    s('Testing',    'Snippet Tracking Setup',        'Set up SerpWatch / SerpWatcher for featured snippet monitoring',          'High',     1),
    s('Review',     'Performance Review',            'Track snippet ownership, PAA inclusions, voice traffic growth',           'High',     7),
    s('Follow-up',  'Content Refresh Cycle',         'Update answers monthly based on ranking data and new questions',          'Medium',  30),
    s('Completion', 'AEO Monthly Report',            'Deliver AEO performance report with snippet wins and traffic impact',      'High',     1, true),
  ],

  // ── Ecotrophy GEO (Generative Engine Optimization) ───────────
  geo: [
    s('Planning',   'GEO Goal Definition',           'Define target AI platforms: ChatGPT, Gemini, Perplexity, Bing Copilot',   'High',     1),
    s('Research',   'Brand Mention Audit',           'Check current brand presence in AI-generated responses across platforms',  'Critical', 2),
    s('Research',   'Competitor GEO Analysis',       'Analyse how competitors are cited in AI-generated answers',               'High',     2),
    s('Approval',   'GEO Strategy Approval',         'Present GEO roadmap and content strategy to management',                  'Critical', 1, true),
    s('Execution',  'Authority Content Creation',    'Create in-depth, citable content that AI systems trust and reference',    'Critical', 4),
    s('Execution',  'Wikipedia & Knowledge Graph',   'Create/update Wikipedia entries and Google Knowledge Panel data',         'High',     2),
    s('Execution',  'Press & PR Mentions',           'Secure press coverage on authoritative domains for AI citation signals',  'High',     3),
    s('Execution',  'Structured Data Optimization',  'Implement comprehensive schema markup for brand, product, article types', 'High',     2),
    s('Execution',  'Citation Building',             'Get brand mentioned on .edu, .gov, and top-tier industry publications',  'High',     3),
    s('Testing',    'AI Response Monitoring',        'Set up weekly checks of brand citations in ChatGPT, Gemini, Perplexity', 'High',     1),
    s('Follow-up',  'Citation Tracking',             'Monthly audit of AI citation frequency and accuracy across platforms',    'Medium',  30),
    s('Completion', 'GEO Report Delivery',           'Deliver GEO impact report with citation growth and brand visibility',    'High',     1, true),
  ],

  // ── Ecotrophy Site Audit ──────────────────────────────────────
  site_audit: [
    s('Planning',   'Audit Scope Definition',        'Define audit scope: technical, content, UX, speed, conversion, security', 'High',     1),
    s('Execution',  'Crawl & Indexation Audit',      'Run full crawl using Screaming Frog / Ahrefs to find indexation issues', 'Critical', 2),
    s('Execution',  'Core Web Vitals Audit',         'Measure LCP, FID/INP, CLS using PageSpeed Insights and CrUX data',      'Critical', 1),
    s('Execution',  'Technical SEO Audit',           'Audit robots.txt, sitemap, canonical tags, hreflang, redirects',        'Critical', 2),
    s('Execution',  'On-Page Content Audit',         'Review meta titles, H1s, thin content, duplicate content, content gaps','High',     2),
    s('Execution',  'Backlink Profile Audit',        'Audit backlink quality, toxic links, anchor text distribution',          'High',     1),
    s('Execution',  'UX & Conversion Audit',         'Analyse user flow, heatmaps, form drop-offs, CTA effectiveness',        'High',     2),
    s('Execution',  'Security & SSL Audit',          'Check SSL cert, HTTPS, security headers, mixed content issues',         'High',     1),
    s('Execution',  'Structured Data Audit',         'Validate all schema markup and fix errors in Search Console',           'Medium',   1),
    s('Review',     'Audit Report Compilation',      'Compile all findings into prioritised audit report with action items',  'Critical', 2),
    s('Approval',   'Audit Report Presentation',     'Present audit findings to client with priority matrix and roadmap',      'Critical', 1, true),
    s('Execution',  'Quick Win Fixes',               'Implement high-impact, low-effort fixes identified in audit',           'High',     3),
    s('Follow-up',  'Re-Audit Scheduling',           'Schedule follow-up audit in 30/60/90 days to track improvements',      'Medium',   1),
    s('Completion', 'Audit Closure Report',          'Final report confirming issues fixed and remaining items backlogged',   'High',     1, true),
  ],

  // ── Ecotrophy SXO (Search Experience Optimization) ──────────
  sxo: [
    s('Planning',   '[CRM] Client Requirement Collection',   'CRM collects SXO goals, current UX pain points, conversion targets',              'High',     1),
    s('Planning',   '[CRM] Advance Payment Collection',      'CRM collects advance payment and sends confirmation',                             'Critical', 1, true),
    s('Research',   '[Web Dev] UX & SEO Audit',              'Web dev audits current SEO performance alongside UX heatmaps and session data',   'Critical', 2),
    s('Research',   '[Web Dev] User Journey Mapping',        'Web dev maps all user journeys from search entry to conversion goal',              'High',     2),
    s('Research',   '[Web Dev] Search Intent Analysis',      'Web dev maps search intent to page experience and content format',                'High',     1),
    s('Research',   '[Web Dev] Competitor SXO Analysis',     'Web dev benchmarks competitors on page experience, rankings, and conversions',     'High',     1),
    s('Approval',   '[CRM] SXO Strategy Approval',           'CRM presents SXO strategy combining SEO and UX improvements to client',           'Critical', 1, true),
    s('Execution',  '[Designer] UX Design Improvements',     'Designer redesigns key pages for better engagement, clarity, and CTA visibility', 'High',     3),
    s('Execution',  '[Web Dev] Page Speed Optimization',     'Web dev implements speed optimisations — lazy load, minification, CDN',           'High',     2),
    s('Execution',  '[Web Dev] Core Web Vitals Fix',         'Web dev resolves all LCP, INP, CLS issues to achieve green scores',              'Critical', 2),
    s('Execution',  '[Web Dev] Content Experience Optimization','Web dev restructures content with better headings, visuals, and readability',    'High',     2),
    s('Execution',  '[Web Dev] Internal Linking & Navigation','Web dev improves navigation flow and internal link strategy for better UX',       'Medium',   1),
    s('Execution',  '[Web Dev] Conversion Rate Optimization', 'Web dev A/B tests CTAs, forms, layouts to maximise conversion rate',             'High',     3),
    s('Testing',    '[Web Dev] User Testing',                'Web dev conducts usability testing sessions to validate UX improvements',         'High',     2),
    s('Follow-up',  '[Web Dev] Performance Monitoring',      'Web dev monitors Core Web Vitals, rankings, and conversion rates post-launch',   'High',     7),
    s('Completion', '[CRM] Monthly Report Delivery',         'CRM delivers SXO performance report with UX metrics and ranking improvements',    'High',     1, true),
    s('Completion', '[CRM] Remaining Payment Collection',    'CRM collects remaining balance payment from client',                             'Critical', 1, true),
  ],

  // ── Ecotrophy Website Audit ───────────────────────────────────
  website_audit: [
    s('Planning',   '[CRM] Client Requirement Collection',   'CRM collects website audit scope, access credentials, and client goals',          'High',     1),
    s('Planning',   '[CRM] Advance Payment Collection',      'CRM collects audit payment advance and sends receipt',                            'Critical', 1, true),
    s('Planning',   '[Web Dev] Website Access Setup',        'Web dev collects GA4, GSC, hosting, CMS, and ad account access',                 'High',     1),
    s('Research',   '[Web Dev] Technical SEO Audit',         'Web dev audits robots.txt, sitemap, canonical tags, redirects, crawl errors',    'Critical', 2),
    s('Research',   '[Web Dev] Speed & Performance Audit',   'Web dev audits LCP, INP, CLS, TTFB, server response using PageSpeed + GTmetrix', 'Critical', 1),
    s('Research',   '[Web Dev] On-Page Content Audit',       'Web dev reviews meta tags, H1s, thin content, duplicates, and content gaps',     'High',     2),
    s('Research',   '[Web Dev] Backlink Profile Audit',      'Web dev audits backlink quality, toxic links, and anchor text distribution',      'High',     1),
    s('Research',   '[Web Dev] UX & Conversion Audit',       'Web dev analyses user flow, heatmaps, form drop-offs, and CTA effectiveness',     'High',     1),
    s('Research',   '[Web Dev] Security & SSL Audit',        'Web dev checks SSL, HTTPS, security headers, and mixed content issues',          'High',     1),
    s('Review',     '[Web Dev] Audit Report Compilation',    'Web dev compiles all findings into prioritised report with action items',        'Critical', 2),
    s('Approval',   '[CRM] Audit Report Presentation',       'CRM presents full audit report to client with priority matrix and roadmap',       'Critical', 1, true),
    s('Completion', '[CRM] Audit Report Delivery',           'CRM delivers final audit report in PDF format to client',                         'High',     1),
    s('Completion', '[CRM] Remaining Payment Collection',    'CRM collects remaining audit payment balance from client',                        'Critical', 1, true),
  ],

  // ── Ecotrophy Branding ────────────────────────────────────────
  branding: [
    s('Planning',   'Brand Discovery Workshop',      'Conduct brand discovery: vision, mission, values, target audience',      'High',     2),
    s('Research',   'Market & Competitor Research',  'Analyse competitor brand positioning, visual identity, messaging',       'High',     2),
    s('Research',   'Audience Persona Development',  'Build 3-5 detailed customer personas with demographics and pain points', 'High',     2),
    s('Approval',   'Brand Strategy Approval',       'Present brand strategy document and get management sign-off',           'Critical', 1, true),
    s('Execution',  'Brand Identity Design',         'Design logo, colour palette, typography, visual language system',       'Critical', 4),
    s('Execution',  'Brand Guidelines Document',     'Create comprehensive brand guidelines (100+ page brand bible)',         'High',     3),
    s('Execution',  'Brand Voice & Messaging',       'Develop brand tone of voice, key messages, tagline, copy framework',   'High',     2),
    s('Execution',  'Brand Asset Creation',          'Design stationery, presentations, social templates, email signatures',  'High',     3),
    s('Approval',   'Brand Identity Approval',       'Final brand identity sign-off from stakeholders before launch',        'Critical', 1, true),
    s('Execution',  'Brand Launch Materials',        'Create launch campaign assets across all channels',                    'High',     3),
    s('Delivery',   'Brand Kit Handover',            'Deliver complete brand kit with all files in required formats',        'Critical', 1),
    s('Follow-up',  'Brand Consistency Audit',       'Quarterly audit of brand consistency across all touchpoints',          'Medium',  90),
    s('Completion', 'Brand Launch Report',           'Report on brand launch reach, awareness lift, and feedback',          'High',     1, true),
  ],

  // ── Ecotrophy Automation ──────────────────────────────────────
  automation: [
    s('Planning',   'Process Mapping',               'Map current manual processes, identify automation opportunities',        'High',     2),
    s('Research',   'Tool & Platform Research',      'Research automation tools: Zapier, Make, n8n, Power Automate, custom',  'High',     2),
    s('Research',   'ROI & Impact Analysis',         'Calculate time savings, error reduction, and revenue impact of automation','Critical',1),
    s('Approval',   'Automation Plan Approval',      'Present automation plan with tool selection and ROI to management',      'Critical', 1, true),
    s('Execution',  'Environment Setup',             'Set up automation platform accounts, API keys, integrations',           'High',     1),
    s('Execution',  'Workflow Building',             'Build automation workflows, triggers, actions, error handling',         'Critical', 5),
    s('Execution',  'Data Migration & Mapping',      'Map data fields between systems and test data flow accuracy',           'High',     2),
    s('Execution',  'Notification & Alert Setup',    'Configure alerts, error notifications, and escalation paths',           'High',     1),
    s('Testing',    'QA & Stress Testing',           'Test all automation flows with real data and edge cases',              'Critical', 2),
    s('Correction', 'Bug Fixing & Optimisation',     'Fix failures, optimise slow flows, add conditional logic',             'High',     2),
    s('Approval',   'UAT Sign-off',                  'Stakeholder UAT testing and approval before go-live',                 'Critical', 1, true),
    s('Delivery',   'Go-Live & Monitoring',          'Activate automation in production with monitoring dashboard',           'Critical', 1),
    s('Follow-up',  'Performance Monitoring',        'Weekly monitoring of automation success rates, errors, and throughput', 'High',     7),
    s('Completion', 'Automation Handover',           'Document all flows, train team, deliver SOP for maintenance',          'High',     1, true),
  ],

  // ── Ecotrophy Sales ───────────────────────────────────────────
  sales: [
    s('Planning',   'Sales Strategy Definition',     'Define ICP, sales channels, targets, pricing, and commission structure', 'Critical', 2),
    s('Research',   'Lead Database Building',        'Build targeted prospect list using LinkedIn, Apollo, Lusha, etc.',       'High',     3),
    s('Research',   'Competitor Pricing Analysis',   'Analyse competitor pricing, offers, and sales messaging',               'High',     1),
    s('Approval',   'Sales Plan Approval',           'Present quarterly sales plan to management for sign-off',              'Critical', 1, true),
    s('Execution',  'Sales Script & Pitch Deck',     'Create sales script, objection handler, and pitch deck',               'High',     2),
    s('Execution',  'CRM Setup & Configuration',     'Set up CRM (HubSpot / Zoho) with pipeline stages and automations',     'High',     2),
    s('Execution',  'Outreach Campaign Launch',      'Execute email, WhatsApp, LinkedIn, and cold call outreach campaigns',   'Critical', 5),
    s('Execution',  'Lead Qualification',            'Qualify leads using BANT framework and move to demo/proposal stage',    'High',     7),
    s('Execution',  'Proposal & Negotiation',        'Send customised proposals, follow up, handle negotiation',             'Critical', 5),
    s('Review',     'Pipeline Review',               'Weekly pipeline review with team to track deal progress',              'High',     7),
    s('Follow-up',  'Closed Lost Analysis',          'Analyse lost deals for patterns, improve pitch and targeting',         'Medium',  14),
    s('Completion', 'Monthly Sales Report',          'Deliver monthly sales report with revenue, conversions, pipeline data', 'High',     1, true),
  ],

  // ── Ecotrophy HR ─────────────────────────────────────────────
  hr: [
    s('Planning',   'Hiring Plan Definition',        'Define roles needed, headcount, budget, timelines',                     'High',     1),
    s('Execution',  'Job Description Creation',      'Write detailed JDs with responsibilities, skills, and KPIs',           'High',     1),
    s('Execution',  'Job Posting',                   'Post openings on LinkedIn, Indeed, Internshala, Naukri, WhatsApp',     'High',     1),
    s('Execution',  'Application Screening',         'Screen resumes against role criteria and shortlist candidates',        'Critical', 3),
    s('Execution',  'Round 1 — HR Interview',        'Conduct HR screening round for cultural fit and basic qualifications',  'High',     3),
    s('Execution',  'Round 2 — Technical/Task Round','Conduct skills assessment or task-based evaluation round',             'Critical', 3),
    s('Execution',  'Round 3 — Final Interview',     'Final round with department head or founder',                          'Critical', 2),
    s('Approval',   'Offer Approval',                'Get management approval on salary offer and joining date',             'Critical', 1, true),
    s('Execution',  'Offer Letter Issuance',         'Send offer letter and collect acceptance confirmation',                'High',     1),
    s('Execution',  'Onboarding Setup',              'Prepare workstation, accounts, tools, and onboarding materials',       'High',     2),
    s('Execution',  'Orientation & Training',        'Conduct company orientation and role-specific training program',       'High',     3),
    s('Follow-up',  '30/60/90 Day Check-in',         'Conduct structured check-ins to ensure new hire integration',          'High',     90),
    s('Completion', 'HR Closure & Documentation',    'File all documents, update HRMS, close recruitment cycle',            'Medium',   1),
  ],

  // ── Ecotrophy Operations ─────────────────────────────────────
  operations: [
    s('Planning',   'Operations Audit',              'Audit current operations: workflows, bottlenecks, resource gaps',       'High',     2),
    s('Planning',   'SOP Development',               'Create or update Standard Operating Procedures for all key processes', 'Critical', 3),
    s('Research',   'Tool & System Assessment',      'Evaluate current tools against operational needs and efficiency',      'High',     2),
    s('Approval',   'Operations Plan Approval',      'Present optimisation plan with cost-benefit analysis to management',   'Critical', 1, true),
    s('Execution',  'Process Implementation',        'Implement revised processes and SOPs across all departments',         'Critical', 5),
    s('Execution',  'Team Training',                 'Train all team members on new processes and systems',                  'High',     3),
    s('Execution',  'KPI Dashboard Setup',           'Build operational KPI dashboard with real-time tracking',             'High',     2),
    s('Execution',  'Vendor Management',             'Negotiate, onboard, and manage key vendor relationships',             'High',     3),
    s('Testing',    'Process Testing',               'Run parallel testing of old vs new processes to validate improvement', 'High',     5),
    s('Review',     'Weekly Ops Review',             'Weekly team review of operational KPIs and bottleneck resolution',    'High',     7),
    s('Correction', 'Process Refinement',            'Refine processes based on team feedback and performance data',        'Medium',   5),
    s('Follow-up',  'Monthly Ops Report',            'Monthly operational efficiency report with cost and time savings',    'High',     30),
    s('Completion', 'Operations Handover',           'Document final state, archive old processes, confirm team adoption',  'Medium',   1, true),
  ],
};

// Keyword aliases for matching
export const CATEGORY_ALIASES: Record<string, string> = {
  // SEO
  'search engine': 'seo', 'organic seo': 'seo', 'on-page': 'seo', 'off-page': 'seo',
  // AEO
  'answer engine': 'aeo', 'featured snippet': 'aeo', 'voice search': 'aeo', 'paa': 'aeo',
  // GEO
  'generative engine': 'geo', 'ai search': 'geo', 'chatgpt': 'geo', 'gemini optimization': 'geo', 'perplexity': 'geo',
  // SXO
  'search experience': 'sxo', 'sxo': 'sxo', 'ux seo': 'sxo', 'conversion seo': 'sxo',
  // Trophy / Manufacturing — ecotrophy.in
  'trophy': 'trophy', 'award': 'trophy', 'memento': 'trophy', 'plaque': 'trophy',
  'crystal': 'trophy', 'acrylic': 'trophy', 'metal trophy': 'trophy', 'custom trophy': 'trophy',
  'crystal trophy': 'trophy', 'glass trophy': 'trophy', 'cnc': 'trophy', 'laser': 'trophy',
  'manufacturing': 'trophy', 'production order': 'trophy', 'fabrication': 'trophy',
  // Website audit
  'website audit': 'website_audit', 'site audit': 'website_audit', 'web audit': 'website_audit',
  'technical audit': 'website_audit', 'audit': 'website_audit',
  // Shopify / Ecommerce
  'shopify': 'shopify', 'ecommerce': 'shopify', 'e-commerce': 'shopify',
  'online store': 'shopify', 'woocommerce': 'shopify', 'store': 'shopify',
  // Development
  'website': 'development', 'web app': 'development', 'mobile app': 'development',
  'app': 'development', 'software': 'development', 'react': 'development', 'next.js': 'development',
  // Design
  'graphic': 'design', 'logo': 'design', 'ui/ux': 'design', 'branding design': 'design',
  'illustration': 'design', 'poster design': 'design', 'flyer design': 'design',
  // Marketing
  'marketing': 'marketing', 'ads': 'marketing', 'campaign': 'marketing',
  'ppc': 'marketing', 'google ads': 'marketing', 'meta ads': 'marketing',
  // Social Media
  'social media': 'social', 'instagram': 'social', 'facebook': 'social',
  'linkedin': 'social', 'content calendar': 'social',
  // Video
  'video': 'video', 'film': 'video', 'reel': 'video', 'youtube': 'video', 'editing': 'video',
  'product video': 'video', 'photography': 'video',
  // Print
  'print': 'print', 'flyer': 'print', 'banner': 'print',
  'brochure': 'print', 'poster': 'print', 'visiting card': 'print', 'business card': 'print',
  // Others
  'brand': 'branding', 'brand identity': 'branding', 'brand strategy': 'branding',
  'automation': 'automation', 'zapier': 'automation', 'workflow automation': 'automation',
  'sales': 'sales', 'lead generation': 'sales', 'outreach': 'sales',
  'hr': 'hr', 'hiring': 'hr', 'recruitment': 'hr', 'onboarding': 'hr',
  'operations': 'operations', 'ops': 'operations', 'sop': 'operations',
};

export function findTemplateKey(taskName: string, category: string): string | null {
  const combined = `${taskName} ${category}`.toLowerCase();

  // Direct key match (skip null alias entries)
  for (const key of Object.keys(WORKFLOW_TEMPLATES)) {
    if (!WORKFLOW_TEMPLATES[key]) continue; // skip null placeholders
    if (combined.includes(key.replace(/_/g, ' ')) || combined.includes(key)) return key;
  }

  // Alias match
  for (const [alias, key] of Object.entries(CATEGORY_ALIASES)) {
    if (combined.includes(alias)) return key;
  }

  return null;
}
