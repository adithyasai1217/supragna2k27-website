import { siteUrl } from './config/site.mjs';
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { META_CSP } from './src/security/policy';

const pages = process.env.GITHUB_PAGES === 'true';
// Repository Pages needs its prefix; a Pages custom domain needs '/'.
const base = process.env.SITE_BASE || (pages ? '/supragna2k27-website/' : '/');

// https://vite.dev/config/
export default defineConfig({
  base,
  define: { 'import.meta.env.VITE_SITE_URL': JSON.stringify(siteUrl(process.env.VITE_SITE_URL)) },
  plugins: [react(), {
    name: 'production-content-security-policy',
    apply: 'build',
    transformIndexHtml: { order: 'pre', handler(html) {
      return html.replaceAll('https://supragna2k27.in', siteUrl(process.env.VITE_SITE_URL));
    } },
  }, {
    name: 'csp', apply: 'build',
    transformIndexHtml() {
      return [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: META_CSP }, injectTo: 'head-prepend' }];
    },
  }, {
    name: 'github-pages-public-assets',
    apply: 'build',
    renderChunk(code) {
      if (!pages) return null;
      // Public asset strings in Three.js and JSX are not rewritten by Vite's HTML/CSS handling.
      return {
        code: code.replace(/(["'`])\/(images|models|fonts|sounds|videos|svgs|assets)\//g, `$1${base}$2/`)
          .replace(/(["'`])\/(logo2?\.png|favicon\.png)/g, `$1${base}$2`),
        map: null,
      };
    },
  }],
  server: {
    host: "127.0.0.1",
    fs: {
      strict: true,
      deny: ['.env', '.env.*', '*.{crt,pem,key,p12,pfx}', '**/.git/**', '**/.secrets', '**/.secrets/**', '**/.dev.vars*'],
    },
    hmr: {
      overlay: false
    },
    watch: {
      ignored: ['**/node_modules/**', '**/.git/**', '**/dist/**']
    }
  }
})
