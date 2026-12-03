import { Helmet } from 'react-helmet-async';
import { motion } from 'motion/react';
import { ArrowLeft, CheckCircle, AlertTriangle, BarChart2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import benchmarkData from '@/lib/benchmark-data.json';

export default function BenchmarkPage() {
  const { totalAudits, medianDrift, distribution, updatedAt } = benchmarkData;
  const passCount = benchmarkData['passed (delta <= 5)'];
  const failCount = benchmarkData['failed (delta > 5)'];

  const passRate = ((passCount / totalAudits) * 100).toFixed(1);

  return (
    <div className="min-h-screen bg-background flex flex-col font-sans selection:bg-indigo-500/30">
      <Helmet>
        <title>Calibration Benchmark | ScanoraAI</title>
        <meta name="description" content="Public engine calibration benchmark. We continuously test our engine against Google PageSpeed Insights across a strict corpus to ensure extreme accuracy." />
      </Helmet>

      <main className="flex-1 flex flex-col">
        {/* Hero Section */}
        <section className="relative pt-32 pb-16 overflow-hidden">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute inset-0 bg-[url('/noise.png')] opacity-[0.03] mix-blend-overlay" />
            <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-indigo-500/10 blur-[120px] rounded-full" />
          </div>

          <div className="w-full max-w-[1000px] mx-auto px-4 md:px-6 relative z-10">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-[700px]"
            >
              <Link 
                to="/" 
                className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors mb-8"
              >
                <ArrowLeft size={16} className="mr-2" />
                Back to Home
              </Link>
              
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground mb-6">
                Engine Calibration <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">Benchmark</span>
              </h1>
              <p className="text-lg text-muted-foreground leading-relaxed">
                We claim our engine scores match Google PageSpeed Insights. To prove it, we built a calibration harness that audits a fixed corpus of {totalAudits} real-world sites and publishes the variance.
              </p>
            </motion.div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="py-12 border-t border-white/5 bg-white/[0.02]">
          <div className="w-full max-w-[1000px] mx-auto px-4 md:px-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="p-6 rounded-2xl bg-white/5 border border-white/10"
              >
                <div className="flex items-center gap-3 mb-4 text-indigo-400">
                  <CheckCircle size={20} />
                  <h3 className="font-semibold text-foreground">Pass Rate (≤5 pts)</h3>
                </div>
                <div className="text-4xl font-bold text-foreground mb-2">{passRate}%</div>
                <p className="text-sm text-muted-foreground">
                  {passCount} out of {totalAudits} sites matched PSI within the 5-point variance limit.
                </p>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
                className="p-6 rounded-2xl bg-white/5 border border-white/10"
              >
                <div className="flex items-center gap-3 mb-4 text-cyan-400">
                  <BarChart2 size={20} />
                  <h3 className="font-semibold text-foreground">Median Drift</h3>
                </div>
                <div className="text-4xl font-bold text-foreground mb-2">±{medianDrift} pts</div>
                <p className="text-sm text-muted-foreground">
                  The median difference between ScanoraAI's mobile score and Google's raw mobile score.
                </p>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2 }}
                className="p-6 rounded-2xl bg-white/5 border border-white/10"
              >
                <div className="flex items-center gap-3 mb-4 text-amber-400">
                  <AlertTriangle size={20} />
                  <h3 className="font-semibold text-foreground">Outliers</h3>
                </div>
                <div className="text-4xl font-bold text-foreground mb-2">{failCount}</div>
                <p className="text-sm text-muted-foreground">
                  Sites exceeding 5-point drift, usually caused by heavy A/B testing or transient CDNs.
                </p>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Distribution Details */}
        <section className="py-16">
          <div className="w-full max-w-[1000px] mx-auto px-4 md:px-6">
            <h2 className="text-2xl font-bold text-foreground mb-8">Score Variance Distribution</h2>
            
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-32 text-sm text-muted-foreground">0 - 2 points</div>
                <div className="flex-1 h-8 bg-white/5 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400" 
                    style={{ width: `${(distribution.zeroToTwo / totalAudits) * 100}%` }}
                  />
                </div>
                <div className="w-12 text-right font-mono text-sm text-foreground">{distribution.zeroToTwo}</div>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-32 text-sm text-muted-foreground">3 - 5 points</div>
                <div className="flex-1 h-8 bg-white/5 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-indigo-500 to-indigo-400" 
                    style={{ width: `${(distribution.threeToFive / totalAudits) * 100}%` }}
                  />
                </div>
                <div className="w-12 text-right font-mono text-sm text-foreground">{distribution.threeToFive}</div>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-32 text-sm text-muted-foreground">6 - 10 points</div>
                <div className="flex-1 h-8 bg-white/5 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-amber-500 to-amber-400" 
                    style={{ width: `${(distribution.sixToTen / totalAudits) * 100}%` }}
                  />
                </div>
                <div className="w-12 text-right font-mono text-sm text-foreground">{distribution.sixToTen}</div>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-32 text-sm text-muted-foreground">&gt; 10 points</div>
                <div className="flex-1 h-8 bg-white/5 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-red-500 to-red-400" 
                    style={{ width: `${(distribution.overTen / totalAudits) * 100}%` }}
                  />
                </div>
                <div className="w-12 text-right font-mono text-sm text-foreground">{distribution.overTen}</div>
              </div>
            </div>

            <div className="mt-12 p-6 rounded-xl bg-white/5 border border-white/10 text-sm text-muted-foreground">
              <p>
                <strong>Methodology:</strong> This calibration runs locally during our CI pipeline. We fire simultaneous, uncached requests to our own analysis engine and the official Google PageSpeed Insights REST API. We capture the mobile performance score from both, diff them, and plot the variance above. 
                <br/><br/>
                <em>Last updated: {new Date(updatedAt).toLocaleDateString()}</em>
              </p>
            </div>

            <div className="mt-8 p-6 rounded-xl border border-cyan-500/20 bg-[#080B11] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-white">Test the engine on your own website</h3>
                <p className="text-xs text-slate-400 mt-1">Run a free 18-signal audit in seconds — no signup required.</p>
              </div>
              <Link
                to="/"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white shrink-0"
                style={{ background: 'linear-gradient(135deg, #00F2FE, #6366F1, #A855F7)' }}
              >
                Run Free Audit →
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
