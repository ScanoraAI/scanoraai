import { motion, AnimatePresence } from 'motion/react';
import { X, Zap, Mail, Shield, FileText, Users } from 'lucide-react';

type InfoPage = 'about' | 'contact' | 'privacy' | 'terms' | null;

interface InfoModalProps {
  page: InfoPage;
  onClose: () => void;
}

const CONTENT: Record<NonNullable<InfoPage>, { icon: React.ElementType; title: string; body: React.ReactNode }> = {
  about: {
    icon: Users,
    title: 'About ScanoraAI',
    body: (
      <div className="space-y-4 text-sm text-muted-foreground leading-relaxed">
        <p>
          <span className="text-foreground font-semibold">ScanoraAI</span> is an intelligent website analysis tool. It scans any public website and returns a scored audit across four dimensions: Design, SEO, UX, and Performance.
        </p>
        <p>
          The engine performs live HTTP probing, integrates real Lighthouse / PageSpeed data, and evaluates dozens of technical signals — from Core Web Vitals and meta tag completeness to mobile responsiveness and WCAG accessibility compliance. Every score is derived from the actual issues found, not generic benchmarks. Findings are labeled <strong style={{ color: '#10b981' }}>Verified</strong> when measured directly by Lighthouse, or <strong style={{ color: '#818cf8' }}>Estimated</strong> when derived from structural analysis.
        </p>
        <p>
          After the audit, you can choose our done-for-you service: <strong style={{ color: '#e2e8f0' }}>$499 Site Optimization</strong> (we fix the top issues on your existing site) or <strong style={{ color: '#e2e8f0' }}>$1,499 Full Rebuild</strong> (we rebuild from scratch, every issue resolved).
        </p>
        <div className="rounded-xl border p-4 mt-4" style={{ background: 'rgba(99,102,241,0.05)', borderColor: 'rgba(99,102,241,0.15)' }}>
          <div className="flex items-center gap-2 mb-2">
            <Zap size={13} style={{ color: '#6366F1' }} fill="currentColor" />
            <span className="text-xs font-semibold" style={{ color: '#818cf8' }}>Powered by ScanoraAI</span>
          </div>
          <p className="text-xs text-muted-foreground">
            ScanoraAI is an AI-native website audit and rebuild platform — designed to surface issues, prioritize fixes, and help you launch a faster, better-ranking site.
          </p>
        </div>
      </div>
    ),
  },
  contact: {
    icon: Mail,
    title: 'Contact',
    body: (
      <div className="space-y-5 text-sm text-muted-foreground leading-relaxed">
        <p>
          Have a question, found a bug, or want to partner with us? We'd love to hear from you.
        </p>
        <div className="space-y-3">
          {[
            { label: 'General Inquiries', value: 'admin@scanoraai.com' },
            { label: 'Technical Support', value: 'admin@scanoraai.com' },
            { label: 'Partnerships', value: 'admin@scanoraai.com' },
          ].map((c) => (
            <div key={c.label} className="flex items-center justify-between rounded-xl border px-4 py-3"
              style={{ background: 'rgba(255,255,255,0.02)', borderColor: 'rgba(99,102,241,0.1)' }}>
              <span className="text-xs text-muted-foreground">{c.label}</span>
              <span className="text-xs font-semibold" style={{ color: '#818cf8' }}>{c.value}</span>
            </div>
          ))}
        </div>
        <p className="text-xs" style={{ color: '#6b7280' }}>
          We typically respond within 1 business day. For urgent issues, please include "URGENT" in your subject line.
        </p>
      </div>
    ),
  },
  privacy: {
    icon: Shield,
    title: 'Privacy Policy',
    body: (
      <div className="space-y-4 text-sm text-muted-foreground leading-relaxed">
        {[
          {
            heading: 'What we collect',
            text: 'When you run an audit, we process the URL you submit and the publicly accessible content of that page. We do not collect personal information, require account creation, or store audit results beyond the current session.',
          },
          {
            heading: 'How we use it',
            text: 'URLs are used solely to perform the audit analysis. We do not sell, share, or use your data for advertising. Aggregate, anonymized usage statistics may be used to improve the product.',
          },
          {
            heading: 'Cookies',
            text: 'We use localStorage for dashboard history and your consent choice. Optional analytics cookies load only after you click Accept — no tracking before consent.',
          },
          {
            heading: 'Third-party services',
            text: 'This product is powered by ScanoraAI. See our privacy policy for details.',
          },
          {
            heading: 'Contact',
            text: 'For privacy-related questions, contact admin@scanoraai.com.',
          },
        ].map((s) => (
          <div key={s.heading}>
            <p className="text-foreground font-semibold text-xs uppercase tracking-wide mb-1">{s.heading}</p>
            <p>{s.text}</p>
          </div>
        ))}
        <p className="text-xs" style={{ color: '#6b7280' }}>Last updated: December 2026</p>
      </div>
    ),
  },
  terms: {
    icon: FileText,
    title: 'Terms of Service',
    body: (
      <div className="space-y-4 text-sm text-muted-foreground leading-relaxed">
        {[
          {
            heading: 'Acceptable use',
            text: 'You may use ScanoraAI to analyze websites you own or have permission to audit. You may not use this service to scrape, attack, or overload third-party websites.',
          },
          {
            heading: 'Accuracy',
            text: 'Audit results are generated by AI and are provided for informational purposes. They do not constitute professional SEO, legal, or technical advice. Scores and recommendations may not reflect every issue on a given site.',
          },
          {
            heading: 'No warranty',
            text: 'This service is provided "as is" without warranty of any kind. We do not guarantee uptime, accuracy, or fitness for a particular purpose.',
          },
          {
            heading: 'Limitation of liability',
            text: 'ScanoraAI is not liable for any damages arising from your use of this service or reliance on audit results.',
          },
          {
            heading: 'Changes',
            text: 'We may update these terms at any time. Continued use of the service constitutes acceptance of the updated terms.',
          },
        ].map((s) => (
          <div key={s.heading}>
            <p className="text-foreground font-semibold text-xs uppercase tracking-wide mb-1">{s.heading}</p>
            <p>{s.text}</p>
          </div>
        ))}
        <p className="text-xs" style={{ color: '#6b7280' }}>Last updated: December 2026</p>
      </div>
    ),
  },
};

export default function InfoModal({ page, onClose }: InfoModalProps) {
  if (!page) return null;
  const { icon: Icon, title, body } = CONTENT[page];

  return (
    <AnimatePresence>
      {page && (
        <motion.div
          key="info-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(7,9,26,0.85)', backdropFilter: 'blur(6px)' }}
          onClick={onClose}
        >
          <motion.div
            key="info-modal-panel"
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-lg max-h-[80vh] overflow-y-auto rounded-2xl border"
            style={{
              background: 'linear-gradient(160deg, #0e1020 0%, #0d0f1a 100%)',
              borderColor: 'rgba(99,102,241,0.22)',
              boxShadow: '0 0 60px rgba(99,102,241,0.12), 0 24px 80px rgba(0,0,0,0.6)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b"
              style={{ background: 'rgba(13,15,26,0.98)', borderColor: 'rgba(99,102,241,0.12)', backdropFilter: 'blur(8px)' }}>
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center"
                  style={{ background: 'linear-gradient(135deg,#6366F1,#a763f1)', boxShadow: '0 0 12px rgba(99,102,241,0.35)' }}>
                  <Icon size={13} className="text-white" />
                </div>
                <span className="text-sm font-bold text-foreground">{title}</span>
              </div>
              <button
                onClick={onClose}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                style={{ background: 'rgba(255,255,255,0.04)' }}
                aria-label="Close"
              >
                <X size={14} />
              </button>
            </div>

            {/* Body */}
            <div className="px-6 py-5">
              {body}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export type { InfoPage };
