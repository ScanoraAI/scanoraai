import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router-dom';
import { BLOG_POSTS, formatDate } from '@/data/blog-posts';

export default function BlogIndexPage() {
  return (
    <>
      <Helmet>
        <title>Blog — SEO &amp; Web Performance | ScanoraAI</title>
        <meta name="description" content="Practical guides on Core Web Vitals, page speed, technical SEO, and conversion rate optimisation. Written by the ScanoraAI team." />
        <link rel="canonical" href="https://scanoraai.com/blog" />
        <meta property="og:title" content="Blog — SEO &amp; Web Performance | ScanoraAI" />
        <meta property="og:description" content="Practical guides on Core Web Vitals, page speed, technical SEO, and conversion rate optimisation." />
        <meta property="og:url" content="https://scanoraai.com/blog" />
        <meta property="og:type" content="website" />
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Blog",
          "name": "ScanoraAI Blog",
          "description": "Practical guides on Core Web Vitals, page speed, technical SEO, and conversion rate optimisation.",
          "url": "https://scanoraai.com/blog",
          "publisher": {
            "@type": "Organization",
            "name": "ScanoraAI",
            "url": "https://scanoraai.com"
          }
        })}</script>
      </Helmet>

      <div className="min-h-screen bg-gray-950 text-gray-100">
        {/* Header */}
        <div className="border-b border-white/5 bg-gray-950/80 backdrop-blur-sm">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
            <Link to="/" className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors mb-6 inline-block">
              ← Back to ScanoraAI
            </Link>
            <h1 className="text-3xl sm:text-4xl font-bold text-white mb-3">Blog</h1>
            <p className="text-gray-400 text-base sm:text-lg max-w-xl">
              Practical guides on Core Web Vitals, technical SEO, and page speed — written by the ScanoraAI team.
            </p>
          </div>
        </div>

        {/* Post list */}
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <div className="space-y-6">
            {BLOG_POSTS.map((post) => (
              <Link
                key={post.slug}
                to={'/blog/' + post.slug}
                className="block group rounded-xl border border-white/6 bg-white/[0.02] hover:bg-white/[0.04] hover:border-indigo-500/30 transition-all duration-200 p-6 sm:p-7"
              >
                <div className="flex flex-wrap gap-2 mb-3">
                  {post.tags.map(tag => (
                    <span key={tag} className="text-xs px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      {tag}
                    </span>
                  ))}
                </div>
                <h2 className="text-lg sm:text-xl font-semibold text-white group-hover:text-indigo-300 transition-colors mb-2 leading-snug">
                  {post.title}
                </h2>
                <p className="text-gray-400 text-sm leading-relaxed mb-4">
                  {post.description}
                </p>
                <div className="flex items-center gap-3 text-xs text-gray-500">
                  <span>{formatDate(post.date)}</span>
                  <span>·</span>
                  <span>{post.readingTime} min read</span>
                  <span className="ml-auto text-indigo-400 group-hover:translate-x-1 transition-transform duration-150 text-sm">→</span>
                </div>
              </Link>
            ))}
          </div>

          {/* CTA */}
          <div className="mt-14 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 p-7 sm:p-8 text-center">
            <h2 className="text-lg sm:text-xl font-semibold text-white mb-2">See how your site scores right now</h2>
            <p className="text-gray-400 text-sm mb-5 max-w-md mx-auto">
              Free audit in 60 seconds — LCP, INP, CLS, mobile, structured data, and more.
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors"
            >
              Run a Free Audit →
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
