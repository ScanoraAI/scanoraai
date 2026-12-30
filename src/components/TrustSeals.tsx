import type { ElementType } from 'react';
import { engineConfig } from '../lib/engine-config';
import { motion } from 'motion/react';
import {
  ShieldCheck, Lock, Zap, Clock, Globe,
  CheckCircle2, BarChart2, Award,
} from 'lucide-react';

interface Seal {
  icon: ElementType;
  title: string;
  subtitle: string;
  color: string;
  glow: string;
  bg: string;
  border: string;
}

const seals: Seal[] = [
  {
    icon: ShieldCheck,
    title: 'No Signup Required',
    subtitle: 'Run unlimited audits, no account ever',
    color: '#10b981',
    glow: 'rgba(16,185,129,0.25)',
    bg: 'rgba(16,185,129,0.06)',
    border: 'rgba(16,185,129,0.2)',
  },
  {
    icon: Lock,
    title: 'Privacy First',
    subtitle: 'No tracking before consent · 90-day reports',
    color: '#60a5fa',
    glow: 'rgba(96,165,250,0.25)',
    bg: 'rgba(96,165,250,0.06)',
    border: 'rgba(96,165,250,0.2)',
  },
  {
    icon: Zap,
    title: '18 Verified Signals',
    subtitle: 'Lighthouse · axe-core · SSL Labs · more',
    color: '#fbbf24',
    glow: 'rgba(251,191,36,0.25)',
    bg: 'rgba(251,191,36,0.06)',
    border: 'rgba(251,191,36,0.2)',
  },
  {
    icon: BarChart2,
    title: 'AI-Ranked Fix List',
    subtitle: 'Issues sorted by highest ROI impact',
    color: '#818cf8',
    glow: 'rgba(129,140,248,0.25)',
    bg: 'rgba(129,140,248,0.06)',
    border: 'rgba(129,140,248,0.2)',
  },
  {
    icon: Clock,
    title: 'Results in 30s–5 min',
    subtitle: 'Simple sites fast; complex sites up to 5 min',
    color: '#34d399',
    glow: 'rgba(52,211,153,0.25)',
    bg: 'rgba(52,211,153,0.06)',
    border: 'rgba(52,211,153,0.2)',
  },
  {
    icon: Globe,
    title: 'Any Website',
    subtitle: 'WordPress, Shopify, custom — all supported',
    color: '#00e5ff',
    glow: 'rgba(0,229,255,0.25)',
    bg: 'rgba(0,229,255,0.06)',
    border: 'rgba(0,229,255,0.2)',
  },
];

const engineFacts = [
  { label: 'PSI runs per device', value: '5', unit: 'median taken' },
  { label: 'Data sources documented per category', value: '100%', unit: 'verified flag in JSON' },
  { label: 'Shareable report retention', value: '90', unit: 'days, raw PSI included' },
];

export default function TrustSeals() {
  return (
    <section
      className="relative py-16 overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #020308 0%, #03040e 100%)' }}
      aria-label="Trust and credibility signals"
    >
      {/* Subtle grid */}
      <div className="absolute inset-0 pointer-events-none opacity-30"
        style={{
          backgroundImage: 'linear-gradient(rgba(99,102,241,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.05) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }} />

      <div className="container mx-auto px-4 sm:px-6 relative">

        {/* Section header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-10"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold mb-4"
            style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', color: '#818cf8' }}>
            <Award size={12} />
            Why teams trust ScanoraAI
          </div>
          <h2 className="text-2xl md:text-3xl font-black mb-2" style={{ letterSpacing: '-0.035em' }}>
            Built for accuracy.{' '}
            <span style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              Designed for trust.
            </span>
          </h2>
          <p className="text-sm max-w-md mx-auto" style={{ color: '#64748b' }}>
            Measured Lighthouse data, AI-explained findings, no PII collected — everything you need to fix your site with confidence.
          </p>
        </motion.div>

        {/* Seal cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-12">
          {seals.map((seal, i) => {
            const Icon = seal.icon;
            return (
              <motion.div
                key={seal.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.07 }}
                whileHover={{ y: -3, boxShadow: `0 8px 32px ${seal.glow}` }}
                className="flex flex-col items-center text-center p-4 rounded-2xl cursor-default"
                style={{
                  background: seal.bg,
                  border: `1px solid ${seal.border}`,
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                }}
              >
                <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3 flex-shrink-0"
                  style={{ background: `${seal.color}15`, border: `1px solid ${seal.color}30` }}>
                  <Icon size={18} style={{ color: seal.color, filter: `drop-shadow(0 0 6px ${seal.glow})` }} />
                </div>
                <p className="text-xs font-bold leading-tight mb-1" style={{ color: '#e2e8f0' }}>{seal.title}</p>
                <p className="text-[10px] leading-snug" style={{ color: '#64748b' }}>{seal.subtitle}</p>
              </motion.div>
            );
          })}
        </div>

        {/* Engine fact panel — replaces unsourced rating block.
            Three falsifiable, technical claims rather than a star average.
            Anyone can verify each by reading /methodology, downloading a
            report's raw PSI JSON via /api/audit/:id/raw, or sharing a link. */}
        <div className="max-w-3xl mx-auto">
          <div className="rounded-2xl p-6 md:p-8 flex flex-col md:flex-row gap-8 items-center"
            style={{ background: 'rgba(99,102,241,0.05)', border: '1px solid rgba(99,102,241,0.12)' }}>

            {/* Methodology pointer */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="flex flex-col items-center flex-shrink-0"
            >
              <div className="text-4xl font-black mb-1" style={{ color: '#e2e8f0', letterSpacing: '-0.05em' }}>v{engineConfig.version}</div>
              <div className="flex gap-0.5 mb-2">
                <ShieldCheck size={16} style={{ color: '#10b981', filter: 'drop-shadow(0 0 4px rgba(16,185,129,0.5))' }} />
                <ShieldCheck size={16} style={{ color: '#10b981', filter: 'drop-shadow(0 0 4px rgba(16,185,129,0.5))' }} />
                <ShieldCheck size={16} style={{ color: '#10b981', filter: 'drop-shadow(0 0 4px rgba(16,185,129,0.5))' }} />
              </div>
              <p className="text-xs text-center" style={{ color: '#64748b' }}>Honesty-pass engine<br />Open methodology</p>
            </motion.div>

            {/* Divider */}
            <div className="hidden md:block w-px self-stretch" style={{ background: 'rgba(99,102,241,0.15)' }} />
            <div className="md:hidden h-px w-full" style={{ background: 'rgba(99,102,241,0.15)' }} />

            {/* Engine fact stats */}
            <div className="flex-1 w-full flex flex-col gap-4">
              {engineFacts.map((r, i) => (
                <motion.div
                  key={r.label}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: 0.1 + i * 0.1 }}
                  className="flex items-baseline justify-between gap-3"
                >
                  <span className="text-xs font-semibold" style={{ color: '#94a3b8' }}>{r.label}</span>
                  <span className="text-xs whitespace-nowrap" style={{ color: '#e2e8f0' }}>
                    <span className="text-lg font-black" style={{ background: 'linear-gradient(90deg, #6366F1, #a763f1)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                      {r.value}
                    </span>
                    <span className="ml-1.5" style={{ color: '#64748b' }}>{r.unit}</span>
                  </span>
                </motion.div>
              ))}
            </div>

            {/* Divider */}
            <div className="hidden md:block w-px self-stretch" style={{ background: 'rgba(99,102,241,0.15)' }} />
            <div className="md:hidden h-px w-full" style={{ background: 'rgba(99,102,241,0.15)' }} />

            {/* Verify-yourself badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="flex flex-col items-center text-center flex-shrink-0"
            >
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-3"
                style={{ background: 'rgba(16,185,129,0.1)', border: '2px solid rgba(16,185,129,0.3)', boxShadow: '0 0 24px rgba(16,185,129,0.15)' }}>
                <CheckCircle2 size={24} style={{ color: '#10b981', filter: 'drop-shadow(0 0 8px rgba(16,185,129,0.7))' }} />
              </div>
              <p className="text-sm font-black leading-tight mb-1" style={{ color: '#e2e8f0' }}>Verify</p>
              <p className="text-xs leading-snug" style={{ color: '#64748b' }}>Re-run any report on<br />pagespeed.web.dev</p>
            </motion.div>
          </div>
        </div>

      </div>
    </section>
  );
}
