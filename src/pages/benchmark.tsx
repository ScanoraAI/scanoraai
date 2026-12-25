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
    <div className="bx-scope bx-page bx-page--benchmark min-h-screen flex flex-col selection:bg-indigo-500/30" style={{ background: 'var(--bx-bg)' }}>
      <Helmet>
        <title>Calibration Benchmark | ScanoraAI</title>
        <meta name="description" content="Public engine calibration benchmark. We continuously test our engine against Google PageSpeed Insights across a strict corpus to ensure extreme accuracy." />
      </Helmet>

      <main className="flex-1 flex flex-col">
        {/* Hero Section */}
        <section className="bx-page-hero bx-page-hero-grid">
          <div className="bx-aurora" aria-hidden="true">
            <div className="bx-aurora-blob bx-aurora-1" />
          </div>

          <div className="w-full max-w-[1000px] mx-auto px-4 md:px-6 relative z-10">
            <motion.div
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-[760px]"
            >
              <Link 
                to="/" 
                className="inline-flex items-center text-sm text-[#93a3bf] hover:text-white transition-colors mb-7 min-h-[44px]"
              >
                <ArrowLeft size={16} className="mr-2" />
                Back to Home
              </Link>
              
              <h1 className="bx-display bx-hero-title mb-6">
                Engine Calibration <span className="bx-grad-shimmer">Benchmark</span>
              </h1>
              <p className="bx-hero-sub">
                We claim our engine scores match Google PageSpeed Insights. To prove it, we built a calibration harness that audits a fixed corpus of {totalAudits} real-world sites and publishes the variance.
              </p>
            </motion.div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="py-12 border-t border-indigo-400/15">
          <div className="w-full max-w-[1000px] mx-auto px-4 md:px-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <motion.div 
                initial={false}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="bx-stat-card"
              >
                <div className="flex items-center gap-3 mb-4 text-indigo-400">
                  <CheckCircle size={20} />
                  <h3 className="font-semibold text-white">Pass Rate (≤5 pts)</h3>
                </div>
                <div className="bx-stat-value mb-2">{passRate}%</div>
                <p className="text-sm text-[#93a3bf]">
                  {passCount} out of {totalAudits} sites matched PSI within the 5-point variance limit.
                </p>
              </motion.div>

              <motion.div 
                initial={false}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
                className="bx-stat-card"
              >
                <div className="flex items-center gap-3 mb-4 text-cyan-400">
                  <BarChart2 size={20} />
                  <h3 className="font-semibold text-white">Median Drift</h3>
                </div>
                <div className="bx-stat-value mb-2">±{medianDrift} pts</div>
                <p className="text-sm text-[#93a3bf]">
                  The median difference between ScanoraAI's mobile score and Google's raw mobile score.
                </p>
              </motion.div>

              <motion.div 
                initial={false}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2 }}
                className="bx-stat-card"
              >
                <div className="flex items-center gap-3 mb-4 text-amber-400">
                  <AlertTriangle size={20} />
                  <h3 className="font-semibold text-white">Outliers</h3>
                </div>
                <div className="bx-stat-value mb-2">{failCount}</div>
                <p className="text-sm text-[#93a3bf]">
                  Sites exceeding 5-point drift, usually caused by heavy A/B testing or transient CDNs.
                </p>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Distribution Details */}
        <section className="py-16">
          <div className="w-full max-w-[1000px] mx-auto px-4 md:px-6">
            <h2 className="bx-section-title mb-8">Score Variance Distribution</h2>
            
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

            <div className="mt-8 bx-panel p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-white">Test the engine on your own website</h3>
                <p className="text-xs text-[#93a3bf] mt-1">Run a free 18-signal audit in seconds — no signup required.</p>
              </div>
              <Link
                to="/"
                className="bx-btn-primary text-sm shrink-0 w-full sm:w-auto"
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
