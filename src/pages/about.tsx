import { motion } from 'motion/react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import {
  Zap, Target, Users, Globe, ArrowRight,
  CheckCircle2, TrendingUp, Shield, Rocket,
  Sparkles, BarChart3, Phone,
} from 'lucide-react';
import Logo from '@/components/Logo';
import { engineConfig, SIGNAL_COUNT_LABEL, SOURCE_ENGINE_LABEL } from '@/lib/engine-config';

const values = [
  {
    icon: Target,
    title: 'Precision over noise',
    description: 'Every signal we surface is actionable. We don\'t show you 200 warnings — we show you the 5 that matter most.',
    color: '#6366F1',
  },
  {
    icon: Rocket,
    title: 'Speed is the product',
    description: 'A full audit in seconds. A prioritised fix plan immediately. Fast feedback loops change behavior.',
    color: '#a763f1',
  },
  {
    icon: Shield,
    title: 'Transparency by default',
    description: 'We show you exactly what we found, why it matters, and how long it will take to fix. No black boxes.',
    color: '#10b981',
  },
  {
    icon: Users,
    title: 'Built for everyone',
    description: 'From solo founders to agency teams — ScanoraAI is designed to be powerful without being complicated.',
    color: '#f59e0b',
  },
];

const stats = [
  { value: 'Free',   label: 'No account required',       icon: BarChart3 },
  { value: `${engineConfig.signalCount}+`,   label: 'Audit signals checked',      icon: Target },
  { value: '20s+',  label: 'Average audit time',         icon: Zap },
  { value: 'Live',  label: 'Lighthouse data when available', icon: Sparkles },
];

const team = [
  {
    name: 'Imaan',
    role: 'Founder & Lead Engineer',
    photo: '/assets/imaan.jpg',
    bg: 'linear-gradient(135deg, #6366F1, #a763f1)',
    bio: 'Full-stack engineer with a focus on web performance and SEO infrastructure. Built the entire ScanoraAI engine — Lighthouse pipeline, in-house parsers, AI fix layer, and managed-rebuild workflow — solo. Personally reviews every managed-rebuild change before it goes to a customer site. Reachable at admin@scanoraai.com.',
  },
];

const timeline = [
  { year: '2025 Q1', event: 'ScanoraAI project started — first audit engine prototype built in 6 weeks.' },
  { year: '2025 Q2', event: 'AI fix recommendation engine designed. Managed rebuild flow prototyped.' },
  { year: '2025 Q3', event: 'Hybrid Lighthouse + probe engine launched. Real Lighthouse data integrated via Google PageSpeed Insights API.' },
  { year: '2025 Q4', event: 'Adaptive fix recommendations engine. Real-time score tracking in Dashboard. Hackathon demo build.' },
  { year: '2026 Q1', event: 'Engine 6.0.0 shipped: 4 new verified probe signals (compression, blocking scripts, html lang, cache headers). Honesty layer — UNVERIFIED badges, per-category data provenance, structural-only mode banner.' },
  { year: '2026 Q2', event: 'Multi-page site audit launched — up to 10 pages per audit, sequential with politeness delay, shared-issue detection, live progress panel. PSI 4-key pool with circuit breaker and retry-after support.' },
  { year: '2026 Q2 (May)', event: 'Public launch of ScanoraAI v10.0 — 18 verified signals (15 verified data sources + 3 in-process probes), JS-shell detection, rendered meta extraction, TLS cert chain analysis, CDN detection, cookie security audit, broken link sampling, exposed sensitive file detection, mixed content detection, CrUX field data, LCP element ID, SHA-256 audit fingerprint, and 5-run median PSI for score stability. Managed rebuild service opened to paying customers.' },
];

export default function AboutPage() {
  return (
    <main className="min-h-screen" style={{ background: '#0d0f1a' }}>
      <Helmet>
        <title>About — ScanoraAI | Built by Imaan</title>
        <meta name="description" content="ScanoraAI is a solo-built AI website audit tool by Imaan. Real Lighthouse data, AI-ranked fixes, and managed rebuilds. Our mission: make every site fast and findable." />
        {/* Robots: emitted by RootLayout (host-aware). See index.tsx for rationale. */}
        <link rel="canonical" href="https://scanoraai.com/about" />

        <meta property="og:title" content="About — ScanoraAI | Built by Imaan" />
        <meta property="og:description" content="ScanoraAI is a solo-built AI website audit tool. Real Lighthouse data, AI-ranked fixes, and managed rebuilds. Our mission: make every site fast and findable." />
        <meta property="og:url" content="https://scanoraai.com/about" />
        <meta property="og:type" content="profile" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Imaan — founder of ScanoraAI" />
        <meta property="og:site_name" content="ScanoraAI" />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="About — ScanoraAI | Built by Imaan" />
        <meta name="twitter:description" content="Solo-built AI website audit tool. Real Lighthouse data, AI-ranked fixes, managed rebuilds." />
        <meta name="twitter:image:alt" content="Imaan — founder of ScanoraAI" />

        {/* BreadcrumbList */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://scanoraai.com/" },
            { "@type": "ListItem", "position": 2, "name": "About", "item": "https://scanoraai.com/about" }
          ]
        })}</script>

        {/* Person schema */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Person",
          "name": "Imaan",
          "jobTitle": "Founder & Lead Engineer",
          "worksFor": { "@type": "Organization", "name": "ScanoraAI", "url": "https://scanoraai.com" },
          "url": "https://scanoraai.com/about",
          "image": "https://scanoraai.com/assets/imaan.jpg",
          "description": "Solo founder and lead engineer of ScanoraAI. Building AI-powered website audit and rebuild tools."
        })}</script>

        {/* AboutPage schema */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "AboutPage",
          "name": "About ScanoraAI",
          "url": "https://scanoraai.com/about",
          "description": "ScanoraAI's mission: make every website on the internet fast, accessible, and discoverable.",
          "publisher": { "@type": "Organization", "name": "ScanoraAI", "url": "https://scanoraai.com" },
          "author": { "@type": "Person", "name": "Imaan" }
        })}</script>
      </Helmet>

      {/* ── Hero ── */}
      <section className="relative overflow-hidden py-20 text-center">
        {/* Ambient glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px]"
            style={{ background: 'radial-gradient(ellipse, rgba(99,102,241,0.16) 0%, transparent 65%)', filter: 'blur(60px)' }} />
          <div className="absolute bottom-0 right-1/4 w-[400px] h-[300px]"
            style={{ background: 'radial-gradient(ellipse, rgba(167,99,241,0.1) 0%, transparent 65%)', filter: 'blur(50px)' }} />
        </div>
        {/* Top glow line */}
        <div className="absolute inset-x-0 top-0 h-px"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(99,102,241,0.5), rgba(167,99,241,0.4), transparent)' }} />

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative z-10 max-w-3xl mx-auto"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border text-xs font-bold mb-8 shine"
            style={{
              borderColor: 'rgba(99,102,241,0.4)',
              background: 'rgba(99,102,241,0.1)',
              color: '#a5b4fc',
              boxShadow: '0 0 20px rgba(99,102,241,0.15)',
              letterSpacing: '0.02em',
            }}>
            <Globe size={11} /> Our mission
          </div>

          <h1 className="font-bold text-white mb-6 leading-tight"
            style={{ fontSize: 'clamp(2.25rem, 6vw, 3.75rem)', letterSpacing: '-0.035em' }}>
            Every website deserves to{' '}
            <span className="text-shimmer">
              perform at its best.
            </span>
          </h1>
          <p className="text-lg leading-relaxed max-w-2xl mx-auto" style={{ color: '#94a3b8' }}>
            ScanoraAI was built to close the gap between "website exists" and "website works." Most sites are losing traffic, customers, and revenue to fixable problems — we make fixing them instant.
          </p>
        </motion.div>

        {/* Architecture diagram — inline, no image */}
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="relative z-10 max-w-7xl mx-auto mt-12 rounded-2xl overflow-hidden border shine"
          style={{ borderColor: 'rgba(255,255,255,0.08)', background: 'rgba(11,13,23,0.98)' }}
        >
          {/* Header bar */}
          <div className="flex items-center gap-2 px-5 py-3.5 border-b" style={{ borderColor: 'rgba(255,255,255,0.06)', background: 'rgba(8,10,18,0.9)' }}>
            <div className="flex gap-1.5">
              <div className="w-3 h-3 rounded-full" style={{ background: 'rgba(239,68,68,0.4)' }} />
              <div className="w-3 h-3 rounded-full" style={{ background: 'rgba(245,158,11,0.4)' }} />
              <div className="w-3 h-3 rounded-full" style={{ background: 'rgba(16,185,129,0.4)' }} />
            </div>
            <span className="text-xs font-mono ml-2" style={{ color: '#64748b' }}>Scanora Engine — System Architecture</span>
          </div>

          {/* Diagram body */}
          <div className="p-8">
            {/* Input row */}
            <div className="flex justify-center mb-6">
              <div className="px-5 py-2.5 rounded-lg border text-sm font-mono font-semibold" style={{ background: 'rgba(99,102,241,0.08)', borderColor: 'rgba(99,102,241,0.3)', color: '#a5b4fc' }}>
                URL Input
              </div>
            </div>
            {/* Arrow down */}
            <div className="flex justify-center mb-6">
              <div className="w-px h-6" style={{ background: 'rgba(99,102,241,0.3)' }} />
            </div>
            {/* Central engine */}
            <div className="flex justify-center mb-6">
              <div className="px-8 py-4 rounded-xl border-2 text-center" style={{ background: 'rgba(99,102,241,0.1)', borderColor: 'rgba(99,102,241,0.4)' }}>
                <div className="text-base font-bold text-white mb-0.5">Scanora Engine</div>
                <div className="text-[10px] font-mono" style={{ color: '#6366F1' }}>Orchestrator · Job Queue · Aggregator</div>
              </div>
            </div>
            {/* Spokes */}
            <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mb-6">
              {[
                { label: 'PageSpeed API', sub: 'Google PSI v5', color: '#6366F1' },
                { label: 'Lighthouse', sub: 'Core Web Vitals', color: '#a763f1' },
                { label: 'HTML Parser', sub: 'DOM analysis', color: '#6366F1' },
                { label: 'SEO Analyzer', sub: 'Meta · Schema', color: '#a763f1' },
                { label: 'A11y Checker', sub: 'WCAG 2.1', color: '#6366F1' },
                { label: 'Perf Monitor', sub: 'LCP · CLS · INP', color: '#a763f1' },
              ].map(n => (
                <div key={n.label} className="rounded-lg border p-3 text-center" style={{ background: 'rgba(255,255,255,0.025)', borderColor: 'rgba(255,255,255,0.07)' }}>
                  <div className="text-[11px] font-semibold mb-0.5" style={{ color: n.color }}>{n.label}</div>
                  <div className="text-[9px]" style={{ color: '#475569' }}>{n.sub}</div>
                </div>
              ))}
            </div>
            {/* Arrow down */}
            <div className="flex justify-center mb-6">
              <div className="w-px h-6" style={{ background: 'rgba(99,102,241,0.3)' }} />
            </div>
            {/* Output row */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Audit Report', color: '#10b981', bg: 'rgba(16,185,129,0.08)', border: 'rgba(16,185,129,0.25)' },
                { label: 'Fix Roadmap', color: '#f59e0b', bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.25)' },
                { label: 'Score Tracking', color: '#6366F1', bg: 'rgba(99,102,241,0.08)', border: 'rgba(99,102,241,0.25)' },
              ].map(o => (
                <div key={o.label} className="rounded-lg border py-3 text-center text-sm font-semibold" style={{ background: o.bg, borderColor: o.border, color: o.color }}>
                  {o.label}
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </section>

      {/* ── Stats ── */}
      <section className="px-4 pb-16">
        <div className="max-w-3xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="rounded-2xl border p-6 text-center group card-lift shine"
              style={{
                borderColor: 'rgba(255,255,255,0.07)',
                background: 'rgba(10,12,22,0.7)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
              }}
            >
              <div className="w-9 h-9 rounded-lg flex items-center justify-center mx-auto mb-4"
                style={{
                  background: 'rgba(99,102,241,0.08)',
                  border: '1px solid rgba(99,102,241,0.18)',
                }}>
                <s.icon size={15} style={{ color: '#818cf8' }} />
              </div>
              <div className="text-xl font-bold text-white mb-1" style={{ letterSpacing: '-0.02em' }}>{s.value}</div>
              <div className="text-xs text-muted-foreground leading-snug">{s.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Story ── */}
      <section className="px-4 pb-16 max-w-2xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="rounded-2xl border p-8 shine"
          style={{
            borderColor: 'rgba(255,255,255,0.07)',
            background: 'rgba(10,12,22,0.7)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
          }}
        >
          <div className="flex items-center gap-2.5 mb-6">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}>
              <Zap size={13} style={{ color: '#818cf8' }} />
            </div>
            <span className="text-xs font-bold uppercase tracking-widest" style={{ color: '#818cf8' }}>Our Story</span>
          </div>
          <p className="text-foreground leading-relaxed mb-4 text-base">
            ScanoraAI started with a simple observation: most small business websites have the same 10–15 fixable problems, yet owners have no idea they exist. A missing meta description, an uncompressed image, a broken mobile layout — each one quietly costs customers every day.
          </p>
          <p className="leading-relaxed mb-4" style={{ color: '#94a3b8' }}>
            We built an independent AI engine that detects these issues in seconds, explains them in plain language, and delivers a prioritized fix plan — so owners can act immediately, with or without a developer.
          </p>
          <p className="leading-relaxed" style={{ color: '#94a3b8' }}>
            ScanoraAI is built to help businesses of all sizes understand what&apos;s holding their site back — and take action immediately, without needing a developer.
          </p>
        </motion.div>
      </section>

      {/* ── Timeline ── */}
      <section className="px-4 pb-16 max-w-2xl mx-auto">
        <motion.h2
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="section-heading text-center mb-12"
        >
          How we got here
        </motion.h2>
        <div className="relative">
          {/* Vertical line */}
          <div className="absolute left-[60px] top-0 bottom-0 w-px"
            style={{ background: 'linear-gradient(to bottom, rgba(99,102,241,0.5), rgba(99,102,241,0.05))' }} />

          <div className="flex flex-col gap-8">
            {timeline.map((item, i) => (
              <motion.div
                key={item.year}
                initial={{ opacity: 0, x: -16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="flex items-start gap-5"
              >
                <div className="flex-shrink-0 w-[60px] text-right">
                  <span className="text-xs font-bold tabular-nums" style={{ color: '#6366F1', textShadow: '0 0 8px rgba(99,102,241,0.5)' }}>{item.year}</span>
                </div>
                {/* Dot */}
                <div className="flex-shrink-0 w-3 h-3 rounded-full mt-1 ring-2 ring-indigo-500/30 ring-offset-2 ring-offset-[#0d0f1a]"
                  style={{ background: '#6366F1', boxShadow: '0 0 8px rgba(99,102,241,0.6)' }} />
                <p className="text-sm leading-relaxed" style={{ color: '#94a3b8' }}>{item.event}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Values ── */}
      <section className="px-4 pb-16 max-w-3xl mx-auto">
        <motion.h2
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="section-heading text-center mb-12"
        >
          What we believe
        </motion.h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {values.map((v, i) => (
            <motion.div
              key={v.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="rounded-2xl border p-6 group card-lift shine"
              style={{
                borderColor: `${v.color}20`,
                background: 'rgba(10,12,22,0.7)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
                boxShadow: '0 4px 24px rgba(0,0,0,0.25)',
                transition: 'border-color 0.3s, box-shadow 0.3s, transform 0.2s',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.borderColor = `${v.color}45`;
                (e.currentTarget as HTMLElement).style.boxShadow = `0 8px 40px rgba(0,0,0,0.35), 0 0 20px ${v.color}15`;
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.borderColor = `${v.color}20`;
                (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 24px rgba(0,0,0,0.25)';
              }}
            >
              <div className="w-11 h-11 rounded-xl flex items-center justify-center mb-4"
                style={{
                  background: `${v.color}15`,
                  border: `1px solid ${v.color}30`,
                  boxShadow: `0 0 16px ${v.color}20`,
                }}>
                <v.icon size={18} style={{ color: v.color }} />
              </div>
              <h3 className="font-bold text-white mb-2 text-base">{v.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: '#94a3b8' }}>{v.description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Team ── */}
      <section className="px-4 pb-16 max-w-3xl mx-auto">
        <motion.h2
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="section-heading text-center mb-4"
        >
          Built by
        </motion.h2>
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="text-center text-base mb-12"
          style={{ color: '#94a3b8' }}
        >
          ScanoraAI was built by one developer obsessed with website performance — turning complex audits into clear, actionable fixes.
        </motion.p>
        <div className="flex justify-center">
          {team.map((member, i) => (
            <motion.div
              key={member.name}
              initial={{ opacity: 0, scale: 0.92 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              whileHover={{ y: -8, transition: { duration: 0.22 } }}
              className="rounded-3xl border p-10 text-center card-lift shine relative overflow-hidden"
              style={{
                borderColor: 'rgba(99,102,241,0.35)',
                background: 'linear-gradient(145deg, rgba(8,9,24,0.97) 0%, rgba(12,10,30,0.97) 100%)',
                backdropFilter: 'blur(24px)',
                WebkitBackdropFilter: 'blur(24px)',
                boxShadow: '0 0 120px rgba(99,102,241,0.15), 0 0 60px rgba(167,99,241,0.08), 0 32px 80px rgba(0,0,0,0.5)',
                minWidth: 260,
                maxWidth: 460,
              }}
            >
              {/* Top neon accent line */}
              <div className="absolute top-0 left-0 right-0 h-0.5 rounded-t-3xl"
                style={{ background: 'linear-gradient(90deg, rgba(99,102,241,0.8), rgba(167,99,241,0.9), rgba(99,102,241,0.8))' }} />
              {/* Ambient glow */}
              <div className="absolute inset-0 pointer-events-none"
                style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 0%, rgba(99,102,241,0.12) 0%, transparent 70%)' }} />
              {/* Avatar — ScanoraAI logo on gradient background */}
              <div className="relative w-28 h-28 rounded-2xl mx-auto mb-5 flex items-center justify-center"
                style={{
                  boxShadow: '0 0 0 2px rgba(99,102,241,0.5), 0 0 40px rgba(99,102,241,0.35), 0 0 80px rgba(167,99,241,0.2)',
                  background: member.bg,
                }}>
                <Logo iconOnly size="lg" className="text-white" />
                {/* Subtle inner vignette */}
                <div className="absolute inset-0 pointer-events-none rounded-2xl"
                  style={{ boxShadow: 'inset 0 0 20px rgba(0,0,0,0.3)' }} />
              </div>
              <p className="relative text-lg font-black text-white leading-tight mb-1.5" style={{ letterSpacing: '-0.02em' }}>{member.name}</p>
              <p className="relative text-sm font-medium mb-4" style={{ color: '#818cf8' }}>{member.role}</p>
              {/* Founder bio — real human accountability for managed-rebuild buyers */}
              <p className="relative text-sm leading-relaxed text-left" style={{ color: 'rgba(203,213,225,0.85)' }}>
                {member.bio}
              </p>
              {/* Phone contact chip */}
              <div className="relative mt-4 flex justify-start">
                <a
                  href="tel:+919419850262"
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors"
                  style={{
                    background: 'rgba(99,102,241,0.08)',
                    border: '1px solid rgba(99,102,241,0.25)',
                    color: '#a5b4fc',
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background = 'rgba(99,102,241,0.15)';
                    e.currentTarget.style.borderColor = 'rgba(99,102,241,0.45)';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background = 'rgba(99,102,241,0.08)';
                    e.currentTarget.style.borderColor = 'rgba(99,102,241,0.25)';
                  }}
                >
                  <Phone size={11} />
                  +91 94198 50262
                </a>
              </div>
              {/* Social proof micro-strip */}
              <div className="relative flex items-center justify-center gap-3 mt-5 pt-5"
                style={{ borderTop: '1px solid rgba(99,102,241,0.15)' }}>
                {[
                  { val: '2025', label: 'Founded' },
                  { val: 'v10.0', label: 'Engine version' },
                  { val: '100%', label: 'Indie-built' },
                ].map(s => (
                  <div key={s.label} className="text-center">
                    <div className="text-sm font-black tabular-nums" style={{ color: '#a5b4fc' }}>{s.val}</div>
                    <div className="text-[10px]" style={{ color: 'rgba(148,163,184,0.4)' }}>{s.label}</div>
                  </div>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── AI guardrails / managed-rebuild workflow ──
          Claude audit response: $1,499 buyers need to see explicit human
          accountability before AI changes ever reach their site.
          NOTE: All motion below uses `initial={false}` so SSR HTML renders
          fully visible — crawlers and slow-JS users still see the content. */}
      <section className="px-4 pb-16 max-w-3xl mx-auto">
        <motion.h2
          initial={false}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="section-heading text-center mb-3"
        >
          How AI changes reach your site
        </motion.h2>
        <motion.p
          initial={false}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="text-center text-base mb-10 max-w-2xl mx-auto"
          style={{ color: '#94a3b8' }}
        >
          Every managed-rebuild change goes through the same four-stage workflow before it touches your production site. AI never deploys directly &mdash; a human reviews, regression-tests, and signs off on every change.
        </motion.p>

        <ol className="grid gap-4 sm:grid-cols-2">
          {[
            {
              step: '01',
              title: 'Staging build',
              body: 'AI generates fix code on a fresh staging environment that mirrors your stack. Your live site is never touched at this stage.',
            },
            {
              step: '02',
              title: 'Human review',
              body: 'Imaan personally reviews every AI-proposed change line-by-line — checks for regressions, accessibility breaks, copy mistakes, and brand fit before approving.',
            },
            {
              step: '03',
              title: 'Regression test',
              body: `Re-audit the staging build with the same ${SOURCE_ENGINE_LABEL}. Compare before/after Lighthouse, axe-core, schema, and link-graph results. Fix anything that worsened.`,
            },
            {
              step: '04',
              title: 'Production deploy',
              body: 'Only after the staging audit shows a clean improvement on every category does the change ship to your production site. You receive a delivery report with before/after numbers.',
            },
          ].map((s, i) => (
            <motion.li
              key={s.step}
              initial={false}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className="rounded-2xl border p-6 relative"
              style={{
                borderColor: 'rgba(99,102,241,0.25)',
                background: 'linear-gradient(145deg, rgba(8,9,24,0.97), rgba(12,10,30,0.97))',
                boxShadow: '0 0 40px rgba(99,102,241,0.08)',
              }}
            >
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-9 h-9 rounded-lg flex items-center justify-center text-xs font-black"
                  style={{
                    background: 'linear-gradient(135deg, rgba(99,102,241,0.18), rgba(167,99,241,0.12))',
                    border: '1px solid rgba(99,102,241,0.4)',
                    color: '#a5b4fc',
                    letterSpacing: '0.05em',
                  }}>
                  {s.step}
                </div>
                <div className="flex-1">
                  <h3 className="text-base font-bold text-white mb-1.5 flex items-center gap-2">
                    {s.title}
                    {i === 1 && <Shield size={13} style={{ color: '#a5b4fc' }} />}
                  </h3>
                  <p className="text-sm leading-relaxed" style={{ color: 'rgba(203,213,225,0.78)' }}>{s.body}</p>
                </div>
              </div>
            </motion.li>
          ))}
        </ol>

        <motion.p
          initial={false}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="text-xs text-center mt-6"
          style={{ color: 'rgba(148,163,184,0.6)' }}
        >
          Every managed rebuild also includes the <Link to="/guarantee" className="underline" style={{ color: '#a5b4fc' }}>+30pt score lift guarantee</Link> &mdash; if your Lighthouse score doesn&apos;t improve by at least 30 points within 30 days, we redo it free.
        </motion.p>
      </section>

      {/* ── ScanoraAI callout ── */}
      <section className="px-4 pb-16 max-w-2xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="rounded-2xl border p-8 text-center shine"
          style={{
            borderColor: 'rgba(99,102,241,0.3)',
            background: 'linear-gradient(135deg, rgba(99,102,241,0.1), rgba(167,99,241,0.07))',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            boxShadow: '0 0 60px rgba(99,102,241,0.1), inset 0 1px 0 rgba(255,255,255,0.05)',
          }}
        >
          <div className="flex items-center justify-center gap-2.5 mb-4">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)', boxShadow: '0 0 16px rgba(99,102,241,0.4)' }}>
              <Zap size={15} className="text-white" fill="white" />
            </div>
            <span className="font-bold text-white text-base">Powered by ScanoraAI</span>
          </div>
          <p className="text-sm leading-relaxed mb-6" style={{ color: '#94a3b8' }}>
            ScanoraAI is an independent platform — not a reseller, not a frontend for another tool. Our AI engine runs real Lighthouse audits, generates prioritized fix plans, and delivers optional managed rebuilds entirely in-house. When a managed rebuild is requested, our team handles everything from audit to launch.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            {['Real Lighthouse data', 'AI-generated fix plans', 'Managed rebuilds', 'No developer needed'].map(f => (
              <span key={f} className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: '#10b981' }}>
                <CheckCircle2 size={12} style={{ filter: 'drop-shadow(0 0 4px rgba(16,185,129,0.5))' }} /> {f}
              </span>
            ))}
          </div>
        </motion.div>
      </section>

      {/* ── CTA ── */}
      <section className="px-4 pb-20 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="section-heading mb-4">Start with a free audit today</h2>
          <p className="section-sub mb-10">Free audit. No signup. No account required.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/"
              className="btn-shimmer shine inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-base font-bold text-white"
              style={{
                background: 'linear-gradient(135deg, #6366F1, #a763f1)',
                boxShadow: '0 0 32px rgba(99,102,241,0.45), inset 0 1px 0 rgba(255,255,255,0.18)',
                transition: 'box-shadow 0.2s ease, transform 0.15s ease',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.boxShadow = '0 0 52px rgba(99,102,241,0.7), inset 0 1px 0 rgba(255,255,255,0.2)';
                e.currentTarget.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.boxShadow = '0 0 32px rgba(99,102,241,0.45), inset 0 1px 0 rgba(255,255,255,0.18)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              Audit My Site Free <ArrowRight size={15} />
            </Link>
            <Link
              to="/pricing"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-base font-semibold border transition-colors"
              style={{
                borderColor: 'rgba(99,102,241,0.3)',
                color: '#818cf8',
                background: 'rgba(99,102,241,0.06)',
                transition: 'border-color 0.15s ease, background 0.15s ease',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = 'rgba(99,102,241,0.55)';
                e.currentTarget.style.background = 'rgba(99,102,241,0.12)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = 'rgba(99,102,241,0.3)';
                e.currentTarget.style.background = 'rgba(99,102,241,0.06)';
              }}
            >
              <TrendingUp size={15} /> View Pricing
            </Link>
          </div>
        </motion.div>
      </section>
    </main>
  );
}
