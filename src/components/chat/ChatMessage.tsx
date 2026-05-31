/**
 * ChatMessage — renders a single chat bubble with full markdown support.
 *
 * Features:
 *  - Code blocks with syntax highlighting (via CSS) + one-click copy button
 *  - Inline code, bold, italic, headers, bullet lists
 *  - Streaming cursor animation while the message is being written
 *  - User vs assistant visual distinction
 */

import { useState, useCallback } from 'react';
import { Copy, Check, Bot, User } from 'lucide-react';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isStreaming?: boolean;
}

// ─── Code block copy button ───────────────────────────────────────────────────
function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback for older browsers
      const el = document.createElement('textarea');
      el.value = text;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [text]);

  return (
    <button
      onClick={handleCopy}
      title={copied ? 'Copied!' : 'Copy code'}
      aria-label={copied ? 'Code copied to clipboard' : 'Copy code to clipboard'}
      className="flex items-center gap-1 px-2 py-1 rounded text-[10px] font-medium transition-all duration-200"
      style={{
        background: copied ? 'rgba(16,185,129,0.15)' : 'rgba(255,255,255,0.06)',
        color: copied ? '#10b981' : 'rgba(148,163,184,0.7)',
        border: `1px solid ${copied ? 'rgba(16,185,129,0.3)' : 'rgba(255,255,255,0.08)'}`,
      }}
    >
      {copied ? <Check size={9} /> : <Copy size={9} />}
      {copied ? 'Copied!' : 'Copy'}
    </button>
  );
}

// ─── Markdown renderer ────────────────────────────────────────────────────────
function renderMarkdown(content: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let key = 0;

  // Split on fenced code blocks first
  const parts = content.split(/(```[\s\S]*?```)/g);

  for (const part of parts) {
    // Fenced code block
    const codeMatch = part.match(/^```(\w*)\n?([\s\S]*?)```$/);
    if (codeMatch) {
      const lang = codeMatch[1] || 'text';
      const code = codeMatch[2]?.trim() ?? '';
      nodes.push(
        <div key={key++} className="my-3 rounded-xl overflow-hidden"
          style={{ background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(99,102,241,0.2)' }}>
          {/* Code header */}
          <div className="flex items-center justify-between px-3 py-2"
            style={{ background: 'rgba(99,102,241,0.08)', borderBottom: '1px solid rgba(99,102,241,0.12)' }}>
            <span className="text-[10px] font-mono font-semibold" style={{ color: '#818cf8' }}>
              {lang || 'code'}
            </span>
            <CopyButton text={code} />
          </div>
          {/* Code body */}
          <pre className="px-4 py-3 overflow-x-auto text-[12px] leading-relaxed font-mono"
            style={{ color: '#e2e8f0', scrollbarWidth: 'thin' }}>
            <code>{code}</code>
          </pre>
        </div>
      );
      continue;
    }

    // Process inline markdown line by line
    const lines = part.split('\n');
    const listItems: React.ReactNode[] = [];

    const flushList = () => {
      if (listItems.length > 0) {
        nodes.push(
          <ul key={key++} className="my-2 space-y-1 pl-4">
            {listItems.splice(0)}
          </ul>
        );
      }
    };

    for (const line of lines) {
      if (!line.trim()) {
        flushList();
        nodes.push(<div key={key++} className="h-1.5" />);
        continue;
      }

      // ## Heading
      if (line.startsWith('## ')) {
        flushList();
        nodes.push(
          <h3 key={key++} className="text-sm font-bold mt-3 mb-1.5" style={{ color: '#e2e8f0' }}>
            {renderInline(line.slice(3))}
          </h3>
        );
        continue;
      }

      // ### Sub-heading
      if (line.startsWith('### ')) {
        flushList();
        nodes.push(
          <h4 key={key++} className="text-xs font-bold mt-2 mb-1" style={{ color: '#cbd5e1' }}>
            {renderInline(line.slice(4))}
          </h4>
        );
        continue;
      }

      // Bullet list
      if (line.match(/^[-*•] /)) {
        listItems.push(
          <li key={key++} className="flex items-start gap-2 text-xs leading-relaxed"
            style={{ color: 'rgba(203,213,225,0.85)' }}>
            <span className="mt-1.5 w-1 h-1 rounded-full flex-shrink-0" style={{ background: '#6366F1' }} />
            <span>{renderInline(line.slice(2))}</span>
          </li>
        );
        continue;
      }

      // Numbered list
      const numMatch = line.match(/^(\d+)\. (.+)/);
      if (numMatch) {
        listItems.push(
          <li key={key++} className="flex items-start gap-2 text-xs leading-relaxed"
            style={{ color: 'rgba(203,213,225,0.85)' }}>
            <span className="flex-shrink-0 text-[10px] font-bold tabular-nums mt-0.5" style={{ color: '#6366F1' }}>
              {numMatch[1]}.
            </span>
            <span>{renderInline(numMatch[2] ?? '')}</span>
          </li>
        );
        continue;
      }

      flushList();

      // Regular paragraph
      nodes.push(
        <p key={key++} className="text-xs leading-relaxed" style={{ color: 'rgba(203,213,225,0.85)' }}>
          {renderInline(line)}
        </p>
      );
    }

    flushList();
  }

  return nodes;
}

// Render inline markdown: **bold**, *italic*, `code`, [link](url)
function renderInline(text: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  let remaining = text;
  let key = 0;

  while (remaining.length > 0) {
    // Bold **text**
    const boldMatch = remaining.match(/^(.*?)\*\*(.+?)\*\*(.*)/s);
    if (boldMatch) {
      if (boldMatch[1]) parts.push(<span key={key++}>{renderInline(boldMatch[1])}</span>);
      parts.push(<strong key={key++} style={{ color: '#e2e8f0', fontWeight: 700 }}>{boldMatch[2]}</strong>);
      remaining = boldMatch[3] ?? '';
      continue;
    }

    // Italic *text*
    const italicMatch = remaining.match(/^(.*?)\*(.+?)\*(.*)/s);
    if (italicMatch) {
      if (italicMatch[1]) parts.push(<span key={key++}>{italicMatch[1]}</span>);
      parts.push(<em key={key++} style={{ color: '#cbd5e1' }}>{italicMatch[2]}</em>);
      remaining = italicMatch[3] ?? '';
      continue;
    }

    // Inline code `code`
    const codeMatch = remaining.match(/^(.*?)`(.+?)`(.*)/s);
    if (codeMatch) {
      if (codeMatch[1]) parts.push(<span key={key++}>{codeMatch[1]}</span>);
      parts.push(
        <code key={key++} className="px-1.5 py-0.5 rounded text-[11px] font-mono"
          style={{ background: 'rgba(99,102,241,0.15)', color: '#a5b4fc', border: '1px solid rgba(99,102,241,0.2)' }}>
          {codeMatch[2]}
        </code>
      );
      remaining = codeMatch[3] ?? '';
      continue;
    }

    // No more inline patterns
    parts.push(<span key={key++}>{remaining}</span>);
    break;
  }

  return parts.length === 1 ? parts[0] : <>{parts}</>;
}

// ─── Streaming cursor ─────────────────────────────────────────────────────────
function StreamingCursor() {
  return (
    <span
      className="inline-block w-0.5 h-3.5 ml-0.5 align-middle rounded-full"
      style={{
        background: '#6366F1',
        animation: 'scanora-blink 0.8s ease-in-out infinite',
        boxShadow: '0 0 6px rgba(99,102,241,0.8)',
      }}
    />
  );
}

// ─── Main ChatMessage component ───────────────────────────────────────────────
export default function ChatMessage({ message }: { message: Message }) {
  const isUser = message.role === 'user';

  if (isUser) {
    return (
      <div className="flex items-end justify-end gap-2.5 group">
        <div
          className="max-w-[82%] px-4 py-2.5 rounded-2xl rounded-br-sm text-xs leading-relaxed"
          style={{
            background: 'linear-gradient(135deg, #6366F1, #a763f1)',
            color: '#fff',
            boxShadow: '0 4px 20px rgba(99,102,241,0.3)',
          }}
        >
          {message.content}
        </div>
        <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mb-0.5"
          style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)' }}>
          <User size={12} style={{ color: '#818cf8' }} />
        </div>
      </div>
    );
  }

  // Assistant message
  return (
    <div className="flex items-start gap-2.5 group">
      {/* Avatar */}
      <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
        style={{
          background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(167,99,241,0.15))',
          border: '1px solid rgba(99,102,241,0.35)',
          boxShadow: '0 0 12px rgba(99,102,241,0.2)',
        }}>
        <Bot size={12} style={{ color: '#818cf8' }} />
      </div>

      {/* Bubble */}
      <div
        className="flex-1 min-w-0 px-4 py-3 rounded-2xl rounded-tl-sm"
        style={{
          background: 'rgba(255,255,255,0.03)',
          border: '1px solid rgba(99,102,241,0.15)',
        }}
      >
        {message.content
          ? renderMarkdown(message.content)
          : <div className="flex items-center gap-1.5 py-1">
              {[0, 1, 2].map(i => (
                <span key={i} className="w-1.5 h-1.5 rounded-full"
                  style={{
                    background: '#6366F1',
                    animation: `scanora-bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
                    display: 'inline-block',
                  }} />
              ))}
            </div>
        }
        {message.isStreaming && message.content && <StreamingCursor />}
      </div>
    </div>
  );
}
