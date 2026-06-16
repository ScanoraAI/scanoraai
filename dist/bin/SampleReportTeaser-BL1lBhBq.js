import { j as jsxRuntimeExports, m as motion, G as Globe } from "./entry-server-B1nACqqX.js";
import "../server.bundle.mjs";
import "tty";
import "util";
import "os";
import "path";
import "buffer";
import "string_decoder";
import "node:zlib";
import "node:events";
import "url";
import "node:path";
import "node:fs";
import "node:http";
import "crypto";
import "fs";
import "node:querystring";
import "node:buffer";
import "node:net";
import "stream";
import "node:url";
import "node:crypto";
import "events";
import "process";
import "net";
import "tls";
import "timers";
import "zlib";
import "node:process";
import "node:fs/promises";
import "node:os";
import "http";
import "https";
import "assert";
import "http2";
import "async_hooks";
function SampleReportTeaser() {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "section",
    {
      className: "relative py-8 overflow-hidden",
      style: { background: "linear-gradient(180deg, #03040e 0%, #060818 100%)" },
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative z-10 max-w-3xl mx-auto px-6 text-center", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.div,
          {
            initial: { opacity: 0, y: 14 },
            whileInView: { opacity: 1, y: 0 },
            viewport: { once: true },
            transition: { duration: 0.45 },
            className: "inline-flex flex-col sm:flex-row items-center gap-3 px-5 py-3.5 rounded-2xl border",
            style: {
              borderColor: "rgba(99,102,241,0.22)",
              background: "rgba(99,102,241,0.06)",
              backdropFilter: "blur(8px)"
            },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    className: "w-2 h-2 rounded-full",
                    style: { background: "#10b981", boxShadow: "0 0 8px #10b981" }
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-semibold text-white", children: "Curious what a real report looks like?" })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "a",
                {
                  href: "/transparency",
                  className: "inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold transition-all",
                  style: {
                    background: "rgba(99,102,241,0.18)",
                    color: "#818cf8",
                    border: "1px solid rgba(99,102,241,0.3)"
                  },
                  onMouseEnter: (e) => {
                    e.currentTarget.style.background = "rgba(99,102,241,0.28)";
                  },
                  onMouseLeave: (e) => {
                    e.currentTarget.style.background = "rgba(99,102,241,0.18)";
                  },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Globe, { size: 11 }),
                    "See ScanoraAI's own audit →"
                  ]
                }
              )
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "p",
          {
            className: "text-xs mt-2",
            style: { color: "rgba(148,163,184,0.4)" },
            children: "We run our engine on ourselves. Updated weekly."
          }
        )
      ] })
    }
  );
}
export {
  SampleReportTeaser as default
};
