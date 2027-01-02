import { defineConfig, type Plugin, type ViteDevServer, type UserConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import fs from "fs";
import { createRequire } from "module";
import crypto from "crypto";
import { execFileSync } from "child_process";

function extractHostname(value: string): string {
	try {
		if (value.includes("://")) {
			return new URL(value).hostname;
		}
		return value;
	} catch {
		return value;
	}
}

function apiDevPlugin(): Plugin {
	return {
		name: "api-dev",
		apply: "serve",
		configureServer(server: ViteDevServer) {
			server.middlewares.use(async (req, res, next) => {
  // Route API endpoints + a few static SEO files (sitemap, robots) and the
  // /sample-report → /self-audit 301 redirect to the Express handlers in
  // src/server/entry.ts. Without this, those URLs fall through to Vite's
  // SPA fallback and return index.html.
  const url = req.url ?? "";
  const isServerHandled =
    url.startsWith("/api") ||
    url === "/sitemap.xml" ||
    url === "/robots.txt" ||
    url === "/sample-report" ||
    url.startsWith("/sitemap.xml?") ||
    url.startsWith("/robots.txt?") ||
    url.startsWith("/sample-report?");
  if (!isServerHandled) return next();

  const start = Date.now();

  try {
    // Invalidate the entry module so Vite re-evaluates it and picks up any
    // changed sub-modules (e.g. API handler files) on every request.
    const entryMod = server.moduleGraph.getModuleById(
      server.config.root + "/src/server/entry.ts"
    );
    if (entryMod) server.moduleGraph.invalidateModule(entryMod);

    const mod = await server.ssrLoadModule("/src/server/entry.ts");
    const handler = mod.default;

    handler(req, res, () => {
      const duration = Date.now() - start;

      console.log(
        `[AI-AUDIT] ${req.method} ${req.url} completed in ${duration}ms`
      );

      next();
    });
  } catch (err) {
    if (err instanceof Error) server.ssrFixStacktrace(err);
    next(err);
  }
});
		},
	};
}

const allowedHosts: string[] = [];
const corsOrigins: string[] = [];

if (process.env.FRONTEND_DOMAIN) {
	const frontendHost = extractHostname(process.env.FRONTEND_DOMAIN);
	allowedHosts.push(frontendHost);
	corsOrigins.push(`http://${frontendHost}`, `https://${frontendHost}`);
}
if (process.env.ALLOWED_ORIGINS) {
	const origins = process.env.ALLOWED_ORIGINS.split(",");
	allowedHosts.push(...origins.map(extractHostname));
	corsOrigins.push(...origins);
}
if (process.env.VITE_PARENT_ORIGIN) {
	allowedHosts.push(extractHostname(process.env.VITE_PARENT_ORIGIN));
	corsOrigins.push(process.env.VITE_PARENT_ORIGIN);
}
if (allowedHosts.length === 0) {
	allowedHosts.push("*");
}
if (corsOrigins.length === 0) {
	corsOrigins.push("*");
}

/**
 * Writes dist/build-info.json at the end of the SSR build.
 *
 * /api/health used to derive commitSha from the checkout's current HEAD and
 * buildTime from the ref file's mtime, which meant any commit - including one
 * that is not deployed - renamed the running artifact, and the "build time" was
 * really a commit time. The stamp records what was actually built: the commit,
 * the build time, and the sha256 of the server bundle that came out of it.
 */
function buildStampPlugin(): Plugin {
	return {
		name: "build-stamp",
		apply: "build",
		closeBundle() {
			try {
				const dist = path.resolve(__dirname, "dist");
				const bundlePath = path.join(dist, "server.bundle.mjs");
				if (!fs.existsSync(bundlePath)) return;
				const bytes = fs.readFileSync(bundlePath);
				// The stamp has to name the artifact *and* the source it came from:
				// commit, the tree that commit resolves to, and the ref it was on.
				// A commit alone does not prove which tree was built (a branch can be
				// moved after the build) and a ref alone proves nothing at all.
				let commitSha = "unknown";
				let treeSha = "unknown";
				let ref = "unknown";
				const git = (...args: string[]): string =>
					execFileSync("git", args, { cwd: __dirname }).toString().trim();
				try {
					commitSha = git("rev-parse", "HEAD");
				} catch {
					/* not a git checkout: the stamp still carries the bundle identity */
				}
				try {
					treeSha = git("rev-parse", "HEAD^{tree}");
				} catch {
					/* older git or no objects: leave it unknown rather than guess */
				}
				try {
					ref = git("rev-parse", "--abbrev-ref", "HEAD");
				} catch {
					/* detached or no git: "HEAD" is the honest answer when it resolves */
				}
				const stamp = {
					commitSha,
					treeSha,
					ref,
					buildTime: new Date().toISOString(),
					bundleSha256: crypto.createHash("sha256").update(bytes).digest("hex"),
					bundleBytes: bytes.length,
				};
				fs.writeFileSync(path.join(dist, "build-info.json"), `${JSON.stringify(stamp, null, 2)}\n`);
				console.log(
					`build-stamp: ${stamp.commitSha.slice(0, 8)} tree=${stamp.treeSha.slice(0, 8)} ${stamp.bundleSha256.slice(0, 12)} ${stamp.bundleBytes}B ref=${stamp.ref}`,
				);
			} catch {
				/* a missing stamp must never fail the build */
			}
		},
	};
}

export default defineConfig((env) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mode = (env as any).mode as string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const isSsrBuild = (env as any).isSsrBuild as boolean | undefined;
  const isDev = mode === "development";

  // Dev-only plugins live in a separate file (vite.dev-plugins.ts) so the
  // static imports they need (source-mapper, dev-tools, fullstory-plugin)
  // are NOT seen by esbuild when it bundles vite.config.ts for production
  // builds — those folders aren't included in the deploy artifact and would
  // otherwise cause "Could not resolve" errors. Loaded via createRequire so
  // the path is opaque to the static analyzer.
  let devPlugins: Plugin[] = [];
  let sourceMapperBabelPlugin: unknown = null;
  if (isDev) {
    const devPluginsPath = path.resolve(__dirname, "./vite.dev-plugins.ts");
    if (fs.existsSync(devPluginsPath)) {
      try {
        const req = createRequire(import.meta.url);
        const mod = req("./vite.dev-plugins.ts") as typeof import("./vite.dev-plugins");
        const loaded = mod.loadDevPlugins();
        sourceMapperBabelPlugin = loaded.babelPlugin;
        devPlugins = loaded.vitePlugins;
      } catch (e) {
        console.warn("[vite.config] dev plugins unavailable:", (e as Error).message);
      }
    }
  }

  const config: UserConfig = {
	envPrefix: ["VITE_", "SITE_"],

	plugins: [
		react({
			// Explicitly force production JSX runtime in non-dev builds.
			// Without this, @vitejs/plugin-react may run Babel with development:true
			// which emits jsxDEV calls. react/jsx-dev-runtime.production.js stubs
			// jsxDEV = void 0, crashing SSR when NODE_ENV=production at runtime.
			jsxRuntime: "automatic",
			babel: isDev
				? { plugins: sourceMapperBabelPlugin ? [sourceMapperBabelPlugin] : [] }
				: { configFile: false, babelrc: false },
		}),
		apiDevPlugin(),
		...(isSsrBuild ? [buildStampPlugin()] : []),
		{
			name: 'trace-transform',
			transform(code, id) {
				console.log('Transforming:', id);
				return null;
			}
		},
		...devPlugins,
	],

	resolve: {
		dedupe: ["react", "react-dom", "react-router-dom"],
		alias: {
			nothing: "/src/fallbacks/missingModule.ts",
			"@/api": path.resolve(__dirname, "./src/server/api"),
			"@": path.resolve(__dirname, "./src"),
			// `#airo/secrets` is normally resolved via Node's `imports` field in
			// package.json (-> ./airo-secrets/src/index.ts), but Rollup does not
			// honor that for .ts targets during SSR builds, AND the airo-secrets/
			// folder isn't always present in the deploy artifact. Resolve it
			// explicitly: real folder if it exists, otherwise a process.env stub.
			"#airo/secrets": fs.existsSync(path.resolve(__dirname, "./airo-secrets/src/index.ts"))
				? path.resolve(__dirname, "./airo-secrets/src/index.ts")
				: path.resolve(__dirname, "./src/fallbacks/secretsStub.ts"),
			// In production builds, redirect dev-only imports (AiroErrorBoundary,
			// PageNotFound, etc.) to a no-op stub so Rollup can resolve them.
			// The call sites are already guarded by `import.meta.env.MODE === 'development'`,
			// so the stub is never actually rendered in production.
			...(isDev
				? {}
				: {
					"../dev-tools/src/AiroErrorBoundary": path.resolve(__dirname, "./src/fallbacks/devToolsStub.tsx"),
					"../dev-tools/src/PageNotFound": path.resolve(__dirname, "./src/fallbacks/devToolsStub.tsx"),
				}),
		},
	},

	optimizeDeps: {
		include: ["react", "react-dom", "react-router-dom"],
		exclude: ["ai"],
	},

	// SSR build: externalize ONLY the heavy provider deps that AST-parse to
	// ~hundreds of MB and OOM the SSR build. Everything else is bundled so
	// the production deploy archive is self-contained — the deploy pipeline
	// uses a "fast path" that ships only dist/ + package.json (no
	// node_modules) and does NOT run `npm install` when a pre-built bundle
	// is detected. Any externalized package therefore must either be (a)
	// guaranteed installed by the platform image, or (b) inlined.
	//
	// The packages below are TOO LARGE to inline (they kill the build at
	// >1GB heap during AST parsing) — we accept that they will fail at
	// runtime if a future deploy pipeline change drops them. They are all
	// optional code paths (third-party providers, dev-only tooling).
	//
	// AI SDK packages (@ai-sdk/google, @ai-sdk/openai, ai) and nodemailer
	// MUST stay bundled — they are imported by always-on routes (chat,
	// contact form) and have no OOM concern.
	ssr: isSsrBuild
		? {
			noExternal: true,
			external: [
				'simple-wappalyzer',  // 3,000-tech regex DB — ~30MB AST
				'jsdom',              // full HTML parser + DOM — ~50MB
				'axe-core',           // accessibility ruleset — ~10MB
				'@babel/core',
				'@babel/parser',
				'@babel/traverse',
				'@babel/generator',
				'@babel/types',
				'playwright',
				'playwright-core',
				'@playwright/browser-chromium',
				'@playwright/test',
				'better-auth',
				'kysely',
			],
		}
		: {
			external: ['ai'],
		},

	server: {
		host: process.env.HOST || "0.0.0.0",
		port: parseInt(process.env.PORT || "5173"),
		strictPort: !!process.env.PORT,
		allowedHosts,
		cors: {
			origin: corsOrigins,
			credentials: true,
			methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
			allowedHeaders: ["Content-Type", "Authorization", "Accept", "User-Agent"],
		},
		hmr: {
			overlay: false,
		},
		watch: {
			ignored: ["**/dist/**"],
		},
		fs: {
			// Allow serving from project root. Without this, Vite's strict file
			// access check rejects requests whose query string contains URL-like
			// values (e.g. /?url=https%3A%2F%2Fweb.dev) by misreading them as
			// filesystem paths outside the allow list and returning a 403/500.
			// The audit form submits ?url=<target-site> on the homepage, which
			// was triggering this false positive.
			strict: false,
			allow: [process.cwd()],
		},
	},

	preview: {
		host: process.env.HOST || "0.0.0.0",
		port: parseInt(process.env.PORT || "5173"),
		strictPort: !!process.env.PORT,
		allowedHosts,
		cors: {
			origin: corsOrigins,
			credentials: true,
			methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
			allowedHeaders: ["Content-Type", "Authorization", "Accept", "User-Agent"],
		},
	},

	build: isSsrBuild
		? {
				outDir: "dist",
				emptyOutDir: false,
				copyPublicDir: false,
				minify: false,
				ssr: "src/server/entry.ts",
				rollupOptions: {
					output: {
						format: "es",
						entryFileNames: "server.bundle.mjs",
						chunkFileNames: "bin/[name]-[hash].js",
						// Banner only on the entry chunk. Rollup inserts its own
						// `createRequire` import into each chunk that imports a
						// CommonJS dep (e.g. externalized providers), so a global
						// banner produces "symbol already declared" errors on
						// child chunks. Scoping by entry vs chunk avoids that.
						banner: (chunk) => {
							if (!chunk.isEntry) return "";
							return [
								"import { createRequire as ___createRequire } from 'module';",
								"const require = ___createRequire(import.meta.url);",
								"// Ensure NODE_ENV=production so React uses its production JSX runtime.",
								"// The hosting platform may start the bundle without setting NODE_ENV,",
								"// which causes react/jsx-dev-runtime to export undefined jsxDEV and",
								"// crash on the first SSR render.",
								"if (!process.env.NODE_ENV || process.env.NODE_ENV === 'development') {",
								"  process.env.NODE_ENV = 'production';",
								"}",
							].join("\n");
						},
					},
				},
			}
		: {
				outDir: "dist/client",
				emptyOutDir: true,
				copyPublicDir: true,
				// Inline small assets (< 8KB) as base64 to save round-trips
				assetsInlineLimit: 8192,
				rollupOptions: {
					output: {
						manualChunks: {
						// react / react-dom are deduped (see resolve.dedupe above) and end
						// up inlined into the entry chunk by Rollup, leaving a 1-byte
						// "react-vendor" chunk if listed here. We omit them and let Rollup
						// handle vendor splitting automatically.
						"motion": ["motion/react"],
						"lucide": ["lucide-react"],
							"radix-ui": [
								"@radix-ui/react-accordion",
								"@radix-ui/react-alert-dialog",
								"@radix-ui/react-aspect-ratio",
								"@radix-ui/react-avatar",
								"@radix-ui/react-checkbox",
								"@radix-ui/react-collapsible",
								"@radix-ui/react-context-menu",
								"@radix-ui/react-dialog",
								"@radix-ui/react-dropdown-menu",
								"@radix-ui/react-hover-card",
								"@radix-ui/react-label",
								"@radix-ui/react-menubar",
								"@radix-ui/react-navigation-menu",
								"@radix-ui/react-popover",
								"@radix-ui/react-progress",
								"@radix-ui/react-scroll-area",
								"@radix-ui/react-select",
								"@radix-ui/react-separator",
								"@radix-ui/react-slider",
								"@radix-ui/react-slot",
								"@radix-ui/react-switch",
								"@radix-ui/react-tabs",
								"@radix-ui/react-toast",
								"@radix-ui/react-toggle",
								"@radix-ui/react-toggle-group",
								"@radix-ui/react-tooltip",
							],
							query: ["@tanstack/react-query"],
						},
					},
				},
			},
  };
  return config;
});
