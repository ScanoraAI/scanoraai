import { Helmet } from 'react-helmet-async';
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

      <div className="bx-scope bx-page bx-page--blog min-h-screen text-gray-100" style={{ background: 'var(--bx-bg)' }}>
        {/* Header */}
        <div className="bx-page-hero bx-page-hero-grid border-b border-indigo-400/15">
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <Link to="/" className="text-xs text-[#67e8f9] hover:text-white transition-colors mb-5 inline-flex items-center min-h-[40px]">
              ← Back to ScanoraAI
            </Link>
            <h1 className="bx-display bx-hero-title mb-3">Blog</h1>
            <p className="bx-hero-sub">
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
                className="block group bx-panel p-6 sm:p-7"
              >
                <div className="flex flex-wrap gap-2 mb-3">
                  {post.tags.map(tag => (
                    <span key={tag} className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/12 text-[#a5b4fc] border border-indigo-400/25">
                      {tag}
                    </span>
                  ))}
                </div>
                <h2 className="text-lg sm:text-xl font-semibold text-white group-hover:text-[#67e8f9] transition-colors mb-2 leading-snug">
                  {post.title}
                </h2>
                <p className="text-[#c7d2e8] text-sm leading-relaxed mb-4">
                  {post.description}
                </p>
                <div className="flex items-center gap-3 text-xs text-[#93a3bf]">
                  <span>{formatDate(post.date)}</span>
                  <span>·</span>
                  <span>{post.readingTime} min read</span>
                  <span className="ml-auto text-[#22d3ee] group-hover:translate-x-1 transition-transform duration-150 text-sm">→</span>
                </div>
              </Link>
            ))}
          </div>

          {/* CTA */}
          <div className="mt-14 bx-panel p-7 sm:p-9 text-center">
            <h2 className="bx-section-title mb-2">See how your site scores right now</h2>
            <p className="text-[#c7d2e8] text-sm mb-6 max-w-md mx-auto">
              Free audit in 60 seconds — LCP, INP, CLS, mobile, structured data, and more.
            </p>
            <Link
              to="/"
              className="bx-btn-primary text-sm"
            >
              Run a Free Audit →
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
