import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';
import {fetchLiveWebSearch, isSafePublicProxyUrl} from './src/core/webSearch';

function escapeHtmlAttr(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function injectMobileFrameBridge(html: string, finalUrl: string): string {
  const safeBase = escapeHtmlAttr(finalUrl);
  const headInjection = `
<base href="${safeBase}">
<style data-iphone-sim-scroll="true">
  html, body, * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
  ::-webkit-scrollbar { width: 0 !important; height: 0 !important; display: none !important; background: transparent !important; }
</style>
<script data-iphone-sim-nav="true">
(function () {
  try {
    var origReplace = window.history.replaceState.bind(window.history);
    var origPush = window.history.pushState.bind(window.history);
    window.history.replaceState = function (s, t, u) {
      try { return origReplace(s, t, u); } catch (_) { return undefined; }
    };
    window.history.pushState = function (s, t, u) {
      try { return origPush(s, t, u); } catch (_) { return undefined; }
    };
  } catch (_) {}
  document.addEventListener('click', function (e) {
    var el = e.target;
    while (el && el.tagName !== 'A') el = el.parentElement;
    if (!el || !el.href) return;
    if (el.href.indexOf('http://') === 0 || el.href.indexOf('https://') === 0) {
      e.preventDefault();
      window.parent.postMessage({ type: 'sim-frame-navigate', url: el.href }, '*');
    }
  }, true);
})();
</script>`;

  const sanitized = html.replace(
    /<meta[^>]+http-equiv=["']?(?:Content-Security-Policy|X-Frame-Options)["']?[^>]*>/gi,
    ''
  );

  if (/<head\b[^>]*>/i.test(sanitized)) {
    return sanitized.replace(/<head\b[^>]*>/i, (m) => `${m}\n${headInjection}`);
  }
  return `${headInjection}\n${sanitized}`;
}

function webPreviewApiPlugin(): Plugin {
  return {
    name: 'iphone-sim-web-search-and-proxy',
    configureServer(server) {
      server.middlewares.use('/api/web-search', async (req, res) => {
        try {
          const parsedReq = new URL(req.url || '/', 'http://localhost');
          const query = (parsedReq.searchParams.get('q') || '').trim();
          const payload = await fetchLiveWebSearch(query);
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify(payload));
        } catch (err) {
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(
            JSON.stringify({
              error: err instanceof Error ? err.message : 'Live web search unavailable',
              results: [],
              images: [],
            })
          );
        }
      });

      server.middlewares.use('/api/frame-proxy', async (req, res) => {
        const parsedReq = new URL(req.url || '/', 'http://localhost');
        const targetUrl = (parsedReq.searchParams.get('url') || '').trim();

        if (!isSafePublicProxyUrl(targetUrl)) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(
            '<!doctype html><html><body style="margin:0;padding:28px;background:#090a0e;color:#e4e4e7;font-family:sans-serif"><h3>Invalid or Restricted URL</h3><p>Only public http/https websites can be loaded here.</p></body></html>'
          );
          return;
        }

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8500);

        try {
          const upstream = await fetch(targetUrl, {
            redirect: 'follow',
            signal: controller.signal,
            headers: {
              'User-Agent':
                'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1',
              Accept:
                'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
              'Accept-Language': 'en-US,en;q=0.9',
            },
          });

          const finalUrl = upstream.url || targetUrl;
          if (!isSafePublicProxyUrl(finalUrl)) {
            res.statusCode = 403;
            res.end('Blocked redirect target.');
            return;
          }

          const contentType = upstream.headers.get('content-type') || 'text/html; charset=utf-8';
          if (contentType.includes('text/html') || contentType.includes('application/xhtml')) {
            const rawHtml = await upstream.text();
            const patchedHtml = injectMobileFrameBridge(rawHtml, finalUrl);
            res.statusCode = upstream.status;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            res.end(patchedHtml);
          } else {
            const buf = Buffer.from(await upstream.arrayBuffer());
            res.statusCode = upstream.status;
            res.setHeader('Content-Type', contentType);
            res.end(buf);
          }
        } catch (err) {
          const safeTarget = escapeHtmlAttr(targetUrl);
          const msg = escapeHtmlAttr(err instanceof Error ? err.message : 'Connection failed');
          res.statusCode = 502;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(`<!doctype html><html><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#090a0e;color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,sans-serif;text-align:center"><div><h3 style="margin:0 0 8px;font-size:16px">Unable to reach site in preview</h3><p style="margin:0 0 12px;font-size:12px;color:#a1a1aa">${safeTarget}<br/>${msg}</p></div></body></html>`);
        } finally {
          clearTimeout(timer);
        }
      });
    },
  };
}

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      webPreviewApiPlugin(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
