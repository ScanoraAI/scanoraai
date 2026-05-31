/**
 * SampleReportTeaser — small CTA card linking to /transparency.
 *
 * Extracted from src/pages/index.tsx as part of the parse-budget reduction
 * sweep. Self-contained — no closures over HomePage state.
 */
import { motion } from 'motion/react';
import { Globe } from 'lucide-react';

export default function SampleReportTeaser() {
  return (
    <section
      className="relative py-8 overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #03040e 0%, #060818 100%)' }}
    >
      <div className="relative z-10 max-w-3xl mx-auto px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45 }}
          className="inline-flex flex-col sm:flex-row items-center gap-3 px-5 py-3.5 rounded-2xl border"
          style={{
            borderColor: 'rgba(99,102,241,0.22)',
            background: 'rgba(99,102,241,0.06)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <div className="flex items-center gap-2">
            <div
              className="w-2 h-2 rounded-full"
              style={{ background: '#10b981', boxShadow: '0 0 8px #10b981' }}
            />
            <span className="text-sm font-semibold text-white">
              Curious what a real report looks like?
            </span>
          </div>
          <a
            href="/transparency"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold transition-all"
            style={{
              background: 'rgba(99,102,241,0.18)',
              color: '#818cf8',
              border: '1px solid rgba(99,102,241,0.3)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(99,102,241,0.28)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(99,102,241,0.18)';
            }}
          >
            <Globe size={11} />
            See ScanoraAI&apos;s own audit →
          </a>
        </motion.div>
        <p
          className="text-xs mt-2"
          style={{ color: 'rgba(148,163,184,0.4)' }}
        >
          We run our engine on ourselves. Updated weekly.
        </p>
      </div>
    </section>
  );
}
