import { motion, type Variants } from 'motion/react';
import { Code2, Globe, Puzzle, ArrowRight, Zap, Copy, Check } from 'lucide-react';
import { useState } from 'react';

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 22 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' as const } },
};
const stagger: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
};

const EMBED_SNIPPET = `<a href="https://scanoraai.com/?url=YOUR_URL" target="_blank"
  style="display:inline-flex;align-items:center;gap:8px;
         padding:10px 18px;border-radius:10px;font-size:13px;
         font-weight:700;background:#6366F1;color:#fff;
         text-decoration:none;">
  ⚡ Audit this site free
</a>`;

const API_SNIPPET = `// 1. Start an audit (returns 202 Accepted)
const start = await fetch('https://scanoraai.com/api/audit', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ url: 'https://yoursite.com' }),
});
const { jobId } = await start.json();

// 2. Poll until status === 'done' (typical: 30s – 5 min)
let result;
while (true) {
  const r   = await fetch(\`https://scanoraai.com/api/audit/\${jobId}\`);
  const job = await r.json();
  if (job.status === 'done')  { result = job.result; break; }
  if (job.status === 'error') throw new Error(job.error);
  await new Promise(r => setTimeout(r, 3000));
}

console.log(result.scores);  // { performance, seo, accessibility, bestPractices }`;

const CHANNELS = [
  {
    icon: Code2,
    title: 'REST API',
    badge: 'Developers',
    accent: '#6366F1',
    description: 'Integrate ScanoraAI audits directly into your own tools, dashboards, or CI/CD pipelines. POST a URL, poll for results.',
    snippet: API_SNIPPET,
    cta: 'Request API Access',
    href: '/contact',
  },
  {
    icon: Globe,
    title: 'Embeddable Badge',
    badge: 'Any Website',
    accent: '#a763f1',
    description: 'Add a one-line "Audit this site" button to any webpage. Perfect for agencies to offer instant audits to prospects.',
    snippet: EMBED_SNIPPET,
    cta: 'Get Embed Code',
    href: '/contact',
  },
  {
    icon: Puzzle,
    title: 'WordPress Plugin',
    badge: 'Free Download',
    accent: '#10b981',
    description: 'Install the ScanoraAI plugin to embed audit buttons and live score badges anywhere on your WordPress site. Two shortcodes, full settings panel, 24h caching.',
    snippet: null,
    cta: 'Download Plugin (.zip)',
    // WordPress requires plugins to be distributed as .zip archives whose
    // root contains a folder named after the plugin slug. The .zip is
    // (re)generated on every build by scripts/build-wp-plugin-zip.cjs.
    href: '/downloads/scanoraai-wp-plugin.zip',
  },
] as const;

function CodeBlock({ code, accent }: { code: string; accent: string }) {
  const [copied, setCopied] = useState(false);

  function copy() {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="relative rounded-xl overflow-hidden mt-4"
      style={{ background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.07)' }}>
      <button
        onClick={copy}
        className="absolute top-2.5 right-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-colors"
        style={{
          background: copied ? `${accent}20` : 'rgba(255,255,255,0.06)',
          color: copied ? accent : '#64748b',
          border: `1px solid ${copied ? `${accent}30` : 'rgba(255,255,255,0.08)'}`,
        }}
        aria-label="Copy code"
      >
        {copied ? <Check size={10} /> : <Copy size={10} />}
        {copied ? 'Copied!' : 'Copy'}
      </button>
      <pre className="text-[11px] leading-relaxed px-4 pt-10 pb-4 overflow-x-auto"
        style={{ color: 'rgba(148,163,184,0.8)', fontFamily: 'ui-monospace, monospace', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
        {code}
      </pre>
    </div>
  );
}

export default function ViralitySection() {
  return (
    <section
      className="py-20 px-4 relative overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #060810 0%, #080a14 100%)' }}
    >
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div style={{
          position: 'absolute', bottom: '-40px', left: '50%', transform: 'translateX(-50%)',
          width: 700, height: 300,
          background: 'radial-gradient(ellipse, rgba(167,99,241,0.06) 0%, transparent 70%)',
        }} />
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: '1px',
          background: 'linear-gradient(90deg, transparent, rgba(167,99,241,0.15), transparent)',
        }} />
      </div>

      <div className="container mx-auto max-w-6xl relative z-10">
        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
        >
          {/* Header */}
          <motion.div variants={fadeUp} className="text-center mb-14">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold mb-5"
              style={{ background: 'rgba(167,99,241,0.08)', border: '1px solid rgba(167,99,241,0.18)', color: '#c084fc' }}>
              <Zap size={10} /> Integrate anywhere
            </span>
            <h2 className="font-bold text-center tracking-tight leading-tight mb-4"
              style={{ fontSize: 'clamp(1.9rem, 4vw, 3rem)', letterSpacing: '-0.035em', color: '#f1f5f9' }}>
              Embed audits in{' '}
              <span style={{
                background: 'linear-gradient(135deg, #c084fc, #a5b4fc)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
              }}>your workflow.</span>
            </h2>
            <p className="text-base max-w-lg mx-auto" style={{ color: '#94a3b8', lineHeight: 1.7 }}>
              Agencies, developers, and WordPress users — add ScanoraAI audits to any tool, site, or dashboard in minutes.
            </p>
          </motion.div>

          {/* Cards */}
          <motion.div variants={stagger} className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {CHANNELS.map((ch) => (
              <motion.div
                key={ch.title}
                variants={fadeUp}
                className="rounded-2xl flex flex-col p-6"
                style={{
                  background: 'rgba(255,255,255,0.02)',
                  border: `1px solid ${ch.accent}20`,
                }}
              >
                {/* Icon + badge */}
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ background: `${ch.accent}12`, border: `1px solid ${ch.accent}25` }}>
                    <ch.icon size={18} style={{ color: ch.accent }} />
                  </div>
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full"
                    style={{ background: `${ch.accent}12`, color: ch.accent, border: `1px solid ${ch.accent}20` }}>
                    {ch.badge}
                  </span>
                </div>

                {/* Title + desc */}
                <h3 className="text-base font-bold mb-2" style={{ color: '#e2e8f0' }}>{ch.title}</h3>
                <p className="text-xs leading-relaxed mb-3 flex-1" style={{ color: 'rgba(148,163,184,0.7)' }}>
                  {ch.description}
                </p>

                {/* Code snippet */}
                {ch.snippet && <CodeBlock code={ch.snippet} accent={ch.accent} />}

                {/* CTA */}
                <a
                  href={ch.href}
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold"
                  style={{ color: ch.accent }}
                >
                  {ch.cta} <ArrowRight size={12} />
                </a>
              </motion.div>
            ))}
          </motion.div>

        </motion.div>
      </div>
    </section>
  );
}
