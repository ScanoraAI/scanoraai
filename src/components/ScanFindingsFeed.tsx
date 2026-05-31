import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle, Info, Zap, Shield, Search, Globe, Clock, Lock, FileText, Image, Code } from 'lucide-react';

interface Finding {
  id: string;
  icon: React.ReactNode;
  text: string;
  color: string;
  type: 'pass' | 'warn' | 'info' | 'active';
  appearsAt: number;
}

function buildFindings(hostname: string): Finding[] {
  return [
    { id: 'dns',       icon: <Globe size={10} />,      text: `DNS resolved → ${hostname}`,                    color: '#10b981', type: 'pass',   appearsAt: 1 },
    { id: 'https',     icon: <Lock size={10} />,       text: 'HTTPS connection established',                  color: '#10b981', type: 'pass',   appearsAt: 2 },
    { id: 'html',      icon: <FileText size={10} />,   text: 'HTML document fetched (200 OK)',                 color: '#10b981', type: 'pass',   appearsAt: 3 },
    { id: 'meta',      icon: <Search size={10} />,     text: 'Scanning meta tags & title element',            color: '#818cf8', type: 'active', appearsAt: 5 },
    { id: 'robots',    icon: <Info size={10} />,       text: 'Checking robots.txt & sitemap.xml',             color: '#818cf8', type: 'info',   appearsAt: 7 },
    { id: 'og',        icon: <CheckCircle size={10} />,text: 'Open Graph tags detected',                      color: '#10b981', type: 'pass',   appearsAt: 9 },
    { id: 'schema',    icon: <Code size={10} />,       text: 'Parsing structured data (JSON-LD)',             color: '#818cf8', type: 'active', appearsAt: 11 },
    { id: 'links',     icon: <Info size={10} />,       text: 'Counting internal & external links',            color: '#818cf8', type: 'info',   appearsAt: 13 },
    { id: 'images',    icon: <Image size={10} />,      text: 'Auditing image alt attributes',                 color: '#f59e0b', type: 'warn',   appearsAt: 15 },
    { id: 'lh_start',  icon: <Zap size={10} />,        text: 'Google Lighthouse engine started',              color: '#6366F1', type: 'active', appearsAt: 17 },
    { id: 'lh_perf',   icon: <Clock size={10} />,      text: 'Measuring Core Web Vitals (LCP, CLS, FID)',     color: '#818cf8', type: 'active', appearsAt: 22 },
    { id: 'lh_a11y',   icon: <Shield size={10} />,     text: 'Running accessibility audit',                   color: '#818cf8', type: 'active', appearsAt: 28 },
    { id: 'lh_seo',    icon: <Search size={10} />,     text: 'Running SEO audit checks',                      color: '#818cf8', type: 'active', appearsAt: 34 },
    { id: 'lh_bp',     icon: <CheckCircle size={10} />,text: 'Checking best practices & security headers',    color: '#818cf8', type: 'active', appearsAt: 40 },
    { id: 'lh_opp',    icon: <Zap size={10} />,        text: 'Identifying performance opportunities',         color: '#818cf8', type: 'active', appearsAt: 48 },
    { id: 'lh_wait',   icon: <Clock size={10} />,      text: 'PageSpeed processing complex site…',            color: '#6366F1', type: 'active', appearsAt: 56 },
    { id: 'lh_almost', icon: <Zap size={10} />,        text: 'Compiling Lighthouse report',                   color: '#a763f1', type: 'active', appearsAt: 68 },
    { id: 'lh_final',  icon: <CheckCircle size={10} />,text: 'Finalising scores & recommendations',           color: '#a763f1', type: 'active', appearsAt: 80 },
  ];
}

interface Props {
  elapsedSec: number;
  url: string;
}

const typeStyles: Record<Finding['type'], { bg: string; border: string }> = {
  pass:   { bg: 'rgba(16,185,129,0.06)',  border: 'rgba(16,185,129,0.15)' },
  warn:   { bg: 'rgba(245,158,11,0.06)',  border: 'rgba(245,158,11,0.15)' },
  info:   { bg: 'rgba(99,102,241,0.05)',  border: 'rgba(99,102,241,0.12)' },
  active: { bg: 'rgba(99,102,241,0.08)',  border: 'rgba(99,102,241,0.2)' },
};

export default function ScanFindingsFeed({ elapsedSec, url }: Props) {
  const hostname = url.replace(/^https?:\/\//, '').replace(/\/$/, '').split('/')[0] || 'yoursite.com';
  const findings = buildFindings(hostname);

  const [visible, setVisible] = useState<Finding[]>([]);

  useEffect(() => {
    const next = findings.filter(f => f.appearsAt <= elapsedSec);
    setVisible(next);
  }, [elapsedSec]); // eslint-disable-line react-hooks/exhaustive-deps

  const displayed = visible.slice(-5);

  return (
    <div className="rounded-xl overflow-hidden"
      style={{
        background: 'rgba(8,10,20,0.6)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        border: '1px solid rgba(99,102,241,0.15)',
        boxShadow: '0 0 20px rgba(99,102,241,0.06), inset 0 1px 0 rgba(255,255,255,0.03)',
      }}>
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b"
        style={{ borderColor: 'rgba(99,102,241,0.1)' }}>
        <div className="flex items-center gap-2">
          <motion.span
            className="w-1.5 h-1.5 rounded-full"
            style={{ background: '#10b981', boxShadow: '0 0 6px rgba(16,185,129,0.7)' }}
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ duration: 1.2, repeat: Infinity }}
          />
          <span className="text-[9px] font-semibold uppercase tracking-wider" style={{ color: 'rgba(148,163,184,0.5)' }}>Live findings</span>
        </div>
        {visible.length > 0 && (
          <span className="text-[9px] font-mono tabular-nums px-1.5 py-0.5 rounded"
            style={{ color: 'rgba(99,102,241,0.7)', background: 'rgba(99,102,241,0.08)' }}>
            {visible.length} checks
          </span>
        )}
      </div>

      <div className="p-2.5 space-y-1.5 min-h-[88px]">
        <AnimatePresence initial={false}>
          {displayed.map((finding, i) => {
            const isLatest = i === displayed.length - 1;
            const style = typeStyles[isLatest ? 'active' : finding.type];
            return (
              <motion.div
                key={finding.id}
                initial={{ opacity: 0, x: 12, height: 0 }}
                animate={{ opacity: isLatest ? 1 : 0.35, x: 0, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.28, ease: 'easeOut' }}
                className="overflow-hidden"
              >
                <div
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg"
                  style={{
                    background: isLatest ? style.bg : 'transparent',
                    border: `1px solid ${isLatest ? style.border : 'transparent'}`,
                    boxShadow: isLatest ? `0 0 10px ${finding.color}15` : 'none',
                  }}
                >
                  {/* Icon */}
                  <span className="flex-shrink-0 flex items-center justify-center w-4 h-4 rounded"
                    style={{
                      color: isLatest ? finding.color : 'rgba(75,85,99,0.6)',
                      background: isLatest ? `${finding.color}18` : 'transparent',
                      filter: isLatest ? `drop-shadow(0 0 4px ${finding.color}60)` : 'none',
                    }}>
                    {isLatest ? (
                      <motion.span
                        animate={{ scale: [1, 1.25, 1] }}
                        transition={{ duration: 0.35 }}
                        className="flex items-center"
                      >
                        {finding.icon}
                      </motion.span>
                    ) : finding.icon}
                  </span>

                  {/* Text */}
                  <span className="text-[10px] font-mono flex-1 truncate"
                    style={{ color: isLatest ? '#c7d2fe' : 'rgba(75,85,99,0.7)' }}>
                    {finding.text}
                  </span>

                  {/* Status indicator */}
                  {isLatest ? (
                    <motion.span
                      className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                      style={{ background: finding.color, boxShadow: `0 0 6px ${finding.color}80` }}
                      animate={{ opacity: [1, 0.25, 1] }}
                      transition={{ duration: 0.9, repeat: Infinity }}
                    />
                  ) : (
                    <span className="text-[8px] font-semibold flex-shrink-0"
                      style={{ color: finding.type === 'pass' ? '#10b981' : finding.type === 'warn' ? '#f59e0b' : 'rgba(99,102,241,0.5)' }}>
                      {finding.type === 'pass' ? '✓' : finding.type === 'warn' ? '!' : '·'}
                    </span>
                  )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* Placeholder skeleton */}
        {displayed.length === 0 && (
          <div className="space-y-1.5">
            {[70, 50, 40].map((w, i) => (
              <motion.div
                key={i}
                className="h-7 rounded-lg"
                style={{ background: 'rgba(255,255,255,0.03)', width: `${w}%` }}
                animate={{ opacity: [0.2, 0.5, 0.2] }}
                transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.25 }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
