/**
 * /credentials — Site access intake form
 * Shown after payment. Collects SFTP/WP credentials, encrypts at rest.
 */
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Helmet } from '@dr.pogodin/react-helmet';
import { motion } from 'motion/react';
import { Lock, Server, Globe, Key, CheckCircle, AlertCircle, Eye, EyeOff, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';

type Step = 'form' | 'success' | 'error';

export default function CredentialsPage() {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('order') ?? '';

  const [step, setStep] = useState<Step>('form');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showWpPassword, setShowWpPassword] = useState(false);

  const [form, setForm] = useState({
    sftpHost: '',
    sftpPort: '22',
    sftpUser: '',
    sftpPassword: '',
    sftpSshKey: '',
    wpAdminUrl: '',
    wpAppPassword: '',
    stagingUrls: '',
    permissionGranted: false,
  });

  const set = (field: string, value: string | boolean) =>
    setForm(prev => ({ ...prev, [field]: value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.permissionGranted) {
      setErrorMsg('Please confirm the permission checkbox before submitting.');
      return;
    }
    if (!orderId) {
      setErrorMsg('Missing order reference. Please use the link from your confirmation email.');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, orderId }),
      });
      const data = await res.json() as { success?: boolean; error?: string };
      if (!res.ok || !data.success) {
        setErrorMsg(data.error ?? 'Submission failed. Please try again.');
        setSubmitting(false);
        return;
      }
      setStep('success');
    } catch {
      setErrorMsg('Network error. Please check your connection and try again.');
      setSubmitting(false);
    }
  }

  if (step === 'success') {
    return (
      <div className="min-h-screen bg-[#0d0f1a] flex items-center justify-center px-4">
        <Helmet>
          <title>Credentials Received — ScanoraAI</title>
          <meta name="robots" content="noindex" />
        </Helmet>
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full text-center"
        >
          <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-green-400" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-3">Credentials received securely</h1>
          <p className="text-slate-400 mb-6">
            Your site access details have been encrypted and stored. Our team has been notified and will begin work shortly.
          </p>
          <div className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-5 text-left space-y-2 text-sm text-slate-400">
            <div className="flex items-center gap-2"><Lock className="w-4 h-4 text-indigo-400" /><span>Credentials encrypted with AES-256-GCM</span></div>
            <div className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-400" /><span>Operator notified — work begins soon</span></div>
            <div className="flex items-center gap-2"><AlertCircle className="w-4 h-4 text-amber-400" /><span>Credentials auto-expire after 90 days</span></div>
          </div>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href="/my-orders"
              className="inline-flex items-center justify-center h-11 px-6 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-colors"
            >
              Track my order →
            </a>
            <a
              href="/"
              className="inline-flex items-center justify-center h-11 px-6 rounded-lg bg-[#1a1a2e] border border-[#2d2d4e] hover:bg-[#22223a] text-slate-200 font-medium text-sm transition-colors"
            >
              Back to home
            </a>
          </div>
          <p className="mt-6 text-sm text-slate-500">
            Questions? Email <a href="mailto:admin@scanoraai.com" className="text-indigo-400 hover:underline">admin@scanoraai.com</a>
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0d0f1a] py-12 px-4">
      <Helmet>
        <title>Send Site Access — ScanoraAI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          <div className="inline-flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/20 rounded-full px-4 py-1.5 text-indigo-300 text-sm mb-4">
            <Lock className="w-3.5 h-3.5" />
            End-to-end encrypted
          </div>
          <h1 className="text-3xl font-bold text-white mb-3">Send us your site access</h1>
          <p className="text-slate-400 max-w-lg mx-auto">
            All credentials are encrypted with AES-256-GCM before storage. They are never included in emails and are only accessible to the ScanoraAI operator.
          </p>
        </motion.div>

        {/* Spam-folder advisory — shown above the form so users see it before they
            walk away expecting an email. Reduces support load and missed updates. */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="max-w-2xl mx-auto mb-6 bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 sm:p-5"
        >
          <div className="flex items-start gap-3">
            <Mail className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="text-amber-200 font-semibold mb-1">Check your spam folder for our updates</p>
              <p className="text-amber-100/80 leading-relaxed">
                We'll email you when work begins and again when your site is ready. If you don't see our message in your inbox within a few minutes, check <strong>Spam</strong> or <strong>Promotions</strong> and mark it as <strong>"Not spam"</strong> — that ensures all future order updates land in your inbox.
              </p>
            </div>
          </div>
        </motion.div>

        <motion.form
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          onSubmit={handleSubmit}
          className="space-y-6"
        >
          {/* SFTP Section */}
          <div className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-6">
            <div className="flex items-center gap-2 mb-5">
              <Server className="w-5 h-5 text-indigo-400" />
              <h2 className="text-white font-semibold">SFTP / Hosting Access</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
              <div className="sm:col-span-2 space-y-1.5">
                <Label className="text-slate-300 text-sm">Host</Label>
                <Input
                  placeholder="ftp.yourdomain.com"
                  value={form.sftpHost}
                  onChange={e => set('sftpHost', e.target.value)}
                  className="bg-[#0d0f1a] border-[#2d2d4e] text-white placeholder:text-slate-600"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-slate-300 text-sm">Port</Label>
                <Input
                  placeholder="22"
                  value={form.sftpPort}
                  onChange={e => set('sftpPort', e.target.value)}
                  className="bg-[#0d0f1a] border-[#2d2d4e] text-white placeholder:text-slate-600"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div className="space-y-1.5">
                <Label className="text-slate-300 text-sm">Username</Label>
                <Input
                  placeholder="sftp_user"
                  value={form.sftpUser}
                  onChange={e => set('sftpUser', e.target.value)}
                  className="bg-[#0d0f1a] border-[#2d2d4e] text-white placeholder:text-slate-600"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-slate-300 text-sm">Password</Label>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={form.sftpPassword}
                    onChange={e => set('sftpPassword', e.target.value)}
                    className="bg-[#0d0f1a] border-[#2d2d4e] text-white placeholder:text-slate-600 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-slate-300 text-sm">SSH Private Key <span className="text-slate-500">(optional — paste full key)</span></Label>
              <Textarea
                placeholder="-----BEGIN OPENSSH PRIVATE KEY-----&#10;..."
                value={form.sftpSshKey}
                onChange={e => set('sftpSshKey', e.target.value)}
                rows={4}
                className="bg-[#0d0f1a] border-[#2d2d4e] text-white placeholder:text-slate-600 font-mono text-xs resize-none"
              />
            </div>
          </div>

          {/* WordPress Section */}
          <div className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-6">
            <div className="flex items-center gap-2 mb-5">
              <Key className="w-5 h-5 text-purple-400" />
              <h2 className="text-white font-semibold">WordPress Access <span className="text-slate-500 font-normal text-sm">(if applicable)</span></h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-slate-300 text-sm">WP Admin URL</Label>
                <Input
                  placeholder="https://yourdomain.com/wp-admin"
                  value={form.wpAdminUrl}
                  onChange={e => set('wpAdminUrl', e.target.value)}
                  className="bg-[#0d0f1a] border-[#2d2d4e] text-white placeholder:text-slate-600"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-slate-300 text-sm">Application Password</Label>
                <div className="relative">
                  <Input
                    type={showWpPassword ? 'text' : 'password'}
                    placeholder="xxxx xxxx xxxx xxxx xxxx xxxx"
                    value={form.wpAppPassword}
                    onChange={e => set('wpAppPassword', e.target.value)}
                    className="bg-[#0d0f1a] border-[#2d2d4e] text-white placeholder:text-slate-600 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowWpPassword(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    {showWpPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Staging URLs */}
          <div className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-6">
            <div className="flex items-center gap-2 mb-5">
              <Globe className="w-5 h-5 text-cyan-400" />
              <h2 className="text-white font-semibold">Staging / Preview URLs <span className="text-slate-500 font-normal text-sm">(optional)</span></h2>
            </div>
            <Textarea
              placeholder="https://staging.yourdomain.com&#10;https://preview.yourdomain.com"
              value={form.stagingUrls}
              onChange={e => set('stagingUrls', e.target.value)}
              rows={3}
              className="bg-[#0d0f1a] border-[#2d2d4e] text-white placeholder:text-slate-600 resize-none"
            />
          </div>

          {/* Permission Checkbox */}
          <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-5">
            <div className="flex items-start gap-3">
              <Checkbox
                id="permission"
                checked={form.permissionGranted}
                onCheckedChange={v => set('permissionGranted', v === true)}
                className="mt-0.5 border-amber-500/40 data-[state=checked]:bg-indigo-600 data-[state=checked]:border-indigo-600"
              />
              <Label htmlFor="permission" className="text-slate-300 text-sm leading-relaxed cursor-pointer">
                <span className="font-semibold text-white">I authorize ScanoraAI to make changes to this site</span> — including file modifications, database updates, and plugin/theme changes — as part of the rebuild service I have purchased.
              </Label>
            </div>
          </div>

          {/* Error */}
          {errorMsg && (
            <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 text-red-400 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {errorMsg}
            </div>
          )}

          {/* Submit */}
          <Button
            type="submit"
            disabled={submitting || !form.permissionGranted}
            className="w-full h-12 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-base disabled:opacity-50"
          >
            {submitting ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Encrypting and sending…
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Lock className="w-4 h-4" />
                Send credentials securely
              </span>
            )}
          </Button>

          <p className="text-center text-xs text-slate-600">
            Credentials are encrypted with AES-256-GCM before storage and auto-expire after 90 days.
            They are never included in emails or shared with third parties.
          </p>
        </motion.form>
      </div>
    </div>
  );
}
