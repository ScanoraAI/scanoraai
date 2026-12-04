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

      <div className="min-h-screen bg-gray-950 text-gray-100">
        {/* Top nav */}
        <div className="border-b border-white/5 bg-gray-950/80 backdrop-blur-sm sticky top-[76px] md:top-[88px] z-20">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-3 text-xs text-gray-500">
            <Link to="/" className="hover:text-indigo-400 transition-colors">ScanoraAI</Link>
            <span>/</span>
            <Link to="/blog" className="hover:text-indigo-400 transition-colors">Blog</Link>
            <span>/</span>
            <span className="text-gray-400 truncate max-w-[180px] sm:max-w-none">{post.title}</span>
          </div>
        </div>

        {/* Article */}
        <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          {/* Tags */}
          <div className="flex flex-wrap gap-2 mb-5">
            {post.tags.map(tag => (
              <span key={tag} className="text-xs px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                {tag}
              </span>
            ))}
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-4 leading-tight">
            {post.title}
          </h1>

          <p className="text-gray-400 text-base sm:text-lg mb-6 leading-relaxed">
            {post.description}
          </p>

          <div className="flex items-center gap-3 text-xs text-gray-500 mb-10 pb-8 border-b border-white/6">
            <span>ScanoraAI Team</span>
            <span>·</span>
            <span>{formatDate(post.date)}</span>
            <span>·</span>
            <span>{post.readingTime} min read</span>
          </div>

          {/* Body */}
          <div
            className="prose prose-invert prose-sm sm:prose-base max-w-none
              prose-headings:text-white prose-headings:font-semibold
              prose-h2:text-xl prose-h2:mt-10 prose-h2:mb-4
              prose-h3:text-lg prose-h3:mt-7 prose-h3:mb-3
              prose-p:text-gray-300 prose-p:leading-7
              prose-li:text-gray-300 prose-li:leading-7
              prose-a:text-indigo-400 prose-a:no-underline hover:prose-a:underline
              prose-strong:text-white
              prose-code:text-emerald-400 prose-code:bg-white/5 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-sm
              prose-pre:bg-white/5 prose-pre:border prose-pre:border-white/10 prose-pre:rounded-lg
              prose-ol:text-gray-300 prose-ul:text-gray-300"
            dangerouslySetInnerHTML={{ __html: post.content }}
          />

          {/* CTA */}
          <div className="mt-14 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 p-7 text-center">
            <h2 className="text-lg font-semibold text-white mb-2">Run a free audit on your site</h2>
            <p className="text-gray-400 text-sm mb-5">
              See your LCP, INP, CLS, mobile score, structured data, and more in 60 seconds.
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors"
            >
              Run a Free Audit →
            </Link>
          </div>
        </article>

        {/* Related posts */}
        {related.length > 0 && (
          <div className="border-t border-white/5 bg-white/[0.01]">
            <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
              <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-5">Related Articles</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {related.map(p => (
                  <Link
                    key={p.slug}
                    to={'/blog/' + p.slug}
                    className="block group rounded-xl border border-white/6 bg-white/[0.02] hover:bg-white/[0.04] hover:border-indigo-500/30 transition-all duration-200 p-5"
                  >
                    <h3 className="text-sm font-semibold text-white group-hover:text-indigo-300 transition-colors mb-2 leading-snug">
                      {p.title}
                    </h3>
                    <p className="text-xs text-gray-500">{p.readingTime} min read</p>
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
