import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Zap, Layers, Globe, Shield, GitCompare, Share2, Check } from 'lucide-react';

export type DomainToolId = 'audit' | 'site-audit' | 'dns' | 'ssl' | 'compare';

interface DomainToolsBarProps {
  domain: string;
  activeTool: DomainToolId;
}

export default function DomainToolsBar({ domain, activeTool }: DomainToolsBarProps) {
  const [copied, setCopied] = useState(false);

  const cleanDomain = domain.replace(/^https?:\/\//i, '').split('/')[0] ?? domain;
  const encodedUrl = encodeURIComponent(`https://${cleanDomain}`);
  const encodedDomain = encodeURIComponent(cleanDomain);

  const tabs: Array<{ id: DomainToolId; label: string; to: string; Icon: typeof Zap }> = [
    { id: 'audit', label: 'Full Audit', to: `/audit-results?url=${encodedUrl}`, Icon: Zap },
    { id: 'site-audit', label: 'Site Crawl', to: `/site-audit?url=${encodedUrl}`, Icon: Layers },
    { id: 'dns', label: 'DNS & Email', to: `/dns-check?domain=${encodedDomain}`, Icon: Globe },
    { id: 'ssl', label: 'SSL & Headers', to: `/ssl-check?domain=${encodedDomain}`, Icon: Shield },
    { id: 'compare', label: 'Compare', to: `/audit-compare?url=${encodedUrl}`, Icon: GitCompare },
  ];

  function handleShare() {
    const activeTab = tabs.find((t) => t.id === activeTool);
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://scanoraai.com';
    const shareUrl = `${origin}${activeTab?.to ?? ''}`;
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div
      className="border p-2.5 flex flex-wrap items-center justify-between gap-2"
      style={{ background: 'var(--color-paper-2)', borderColor: 'var(--color-rule)' }}
      aria-label="Domain diagnostic tools"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        {tabs.map(({ id, label, to, Icon }) => {
          const isActive = id === activeTool;
          return (
            <Link
              key={id}
              to={to}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border transition-colors"
              style={{
                background: isActive ? 'var(--color-accent)' : 'var(--color-paper)',
                borderColor: isActive ? 'var(--color-accent)' : 'var(--color-rule)',
                color: isActive ? 'var(--color-accent-ink)' : 'var(--color-ink-2)',
              }}
            >
              <Icon size={13} />
              {label}
            </Link>
          );
        })}
      </div>

      <button
        type="button"
        onClick={handleShare}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border transition-colors hover:border-[var(--color-accent)]"
        style={{
          background: 'var(--color-paper)',
          borderColor: copied ? 'var(--color-success)' : 'var(--color-rule)',
          color: copied ? 'var(--color-success)' : 'var(--color-ink)',
        }}
      >
        {copied ? <Check size={13} /> : <Share2 size={13} />}
        {copied ? 'Share Link Copied' : 'Copy Share Link'}
      </button>
    </div>
  );
}
