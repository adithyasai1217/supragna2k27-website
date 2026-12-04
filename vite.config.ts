import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const pages = process.env.GITHUB_PAGES === 'true';
const base = pages ? '/supragna2k27-website/' : '/';
const productionCsp = "default-src 'self'; script-src 'self' https://www.youtube.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; media-src 'self'; frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'";

// https://vite.dev/config/
export default defineConfig({
  base,
  plugins: [react(), {
    name: 'production-content-security-policy',
    apply: 'build',
    transformIndexHtml() {
      return [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: productionCsp }, injectTo: 'head-prepend' }];
    },
  }, {
    name: 'github-pages-public-assets',
    apply: 'build',
    renderChunk(code) {
      if (!pages) return null;
      // Public asset strings in Three.js and JSX are not rewritten by Vite's HTML/CSS handling.
      return {
        code: code.replace(/(["'`])\/(images|models|fonts|sounds|videos|svgs|assets)\//g, `$1${base}$2/`)
          .replace(/(["'`])\/(logo2?\.png)/g, `$1${base}$2`),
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
