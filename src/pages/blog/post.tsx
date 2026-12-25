import { Helmet } from 'react-helmet-async';
import { Link, useParams, Navigate } from 'react-router-dom';
import { getPost, BLOG_POSTS, formatDate } from '@/data/blog-posts';

export default function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const post = getPost(slug ?? '');

  if (!post) return <Navigate to="/blog" replace />;

  const canonical = 'https://scanoraai.com/blog/' + post.slug;
  const related = BLOG_POSTS.filter(p => p.slug !== post.slug).slice(0, 2);

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "headline": post.title,
    "description": post.description,
    "datePublished": post.date,
    "dateModified": post.date,
    "url": canonical,
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": canonical
    },
    "author": {
      "@type": "Organization",
      "name": "ScanoraAI",
      "url": "https://scanoraai.com"
    },
    "publisher": {
      "@type": "Organization",
      "name": "ScanoraAI",
      "url": "https://scanoraai.com",
      "logo": {
        "@type": "ImageObject",
        "url": "https://scanoraai.com/icons/icon-512.svg"
      }
    },
    "keywords": post.tags.join(', ')
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://scanoraai.com" },
      { "@type": "ListItem", "position": 2, "name": "Blog", "item": "https://scanoraai.com/blog" },
      { "@type": "ListItem", "position": 3, "name": post.title, "item": canonical }
    ]
  };

  return (
    <>
      <Helmet>
        <title>{post.title} | ScanoraAI Blog</title>
        <meta name="description" content={post.description} />
        <link rel="canonical" href={canonical} />
        <meta property="og:title" content={post.title} />
        <meta property="og:description" content={post.description} />
        <meta property="og:url" content={canonical} />
        <meta property="og:type" content="article" />
        <meta property="article:published_time" content={post.date} />
        <meta name="keywords" content={post.tags.join(', ')} />
        <script type="application/ld+json">{JSON.stringify(articleSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
      </Helmet>

      <div className="bx-scope bx-page bx-page--blog-post min-h-screen text-gray-100" style={{ background: 'var(--bx-bg)' }}>
        {/* Top nav */}
        <div className="border-b border-indigo-400/15 bg-[#05070f]/90 backdrop-blur-sm sticky top-[68px] md:top-[84px] z-20">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-2.5 text-xs text-[#93a3bf]">
            <Link to="/" className="hover:text-[#67e8f9] transition-colors shrink-0">ScanoraAI</Link>
            <span>/</span>
            <Link to="/blog" className="hover:text-[#67e8f9] transition-colors shrink-0">Blog</Link>
            <span>/</span>
            <span className="text-[#c7d2e8] truncate">{post.title}</span>
          </div>
        </div>

        {/* Article */}
        <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          {/* Tags */}
          <div className="flex flex-wrap gap-2 mb-5">
            {post.tags.map(tag => (
              <span key={tag} className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/12 text-[#a5b4fc] border border-indigo-400/25">
                {tag}
              </span>
            ))}
          </div>

          <h1 className="bx-display text-4xl sm:text-5xl lg:text-6xl text-white mb-4">
            {post.title}
          </h1>

          <p className="bx-hero-sub mb-6">
            {post.description}
          </p>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[#93a3bf] mb-10 pb-8 border-b border-indigo-400/15">
            <span>ScanoraAI Team</span>
            <span>·</span>
            <span>{formatDate(post.date)}</span>
            <span>·</span>
            <span>{post.readingTime} min read</span>
          </div>

          {/* Body */}
          <div
            className="bx-prose prose prose-invert prose-sm sm:prose-base max-w-none
              prose-headings:text-white prose-headings:font-semibold
              prose-h2:text-xl prose-h2:mt-10 prose-h2:mb-4
              prose-h3:text-lg prose-h3:mt-7 prose-h3:mb-3
              prose-p:text-[#c7d2e8] prose-p:leading-7
              prose-li:text-[#c7d2e8] prose-li:leading-7
              prose-a:text-[#67e8f9] prose-a:no-underline hover:prose-a:underline
              prose-strong:text-white
              prose-code:text-[#67e8f9] prose-code:bg-indigo-500/10 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-sm
              prose-pre:bg-[#040710] prose-pre:border prose-pre:border-indigo-400/20 prose-pre:rounded-xl
              prose-ol:text-[#c7d2e8] prose-ul:text-[#c7d2e8]"
            dangerouslySetInnerHTML={{ __html: post.content }}
          />

          {/* CTA */}
          <div className="mt-14 bx-panel p-7 sm:p-8 text-center">
            <h2 className="bx-section-title mb-2">Run a free audit on your site</h2>
            <p className="text-[#c7d2e8] text-sm mb-6">
              See your LCP, INP, CLS, mobile score, structured data, and more in 60 seconds.
            </p>
            <Link
              to="/"
              className="bx-btn-primary text-sm"
            >
              Run a Free Audit →
            </Link>
          </div>
        </article>

        {/* Related posts */}
        {related.length > 0 && (
          <div className="border-t border-indigo-400/15">
            <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
              <h2 className="text-xs font-semibold text-[#93a3bf] uppercase tracking-wider mb-5">Related Articles</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {related.map(p => (
                  <Link
                    key={p.slug}
                    to={'/blog/' + p.slug}
                    className="block group bx-panel p-5"
                  >
                    <h3 className="text-sm font-semibold text-white group-hover:text-[#67e8f9] transition-colors mb-2 leading-snug">
                      {p.title}
                    </h3>
                    <p className="text-xs text-[#93a3bf]">{p.readingTime} min read</p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
