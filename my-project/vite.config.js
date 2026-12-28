import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import tailwindcss from '@tailwindcss/vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function publicAnalyticsPlugin(analyticsToken) {
  return {
    name: 'moka-cloudflare-analytics',
    transformIndexHtml(html) {
      if (!analyticsToken) return html
      const safeToken = analyticsToken.replace(/[^a-zA-Z0-9_-]/g, '')
      if (!safeToken) return html
      return html.replace(
        '</head>',
        `    <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "${safeToken}"}'></script>\n  </head>`
      )
    },
  }
}

const ADMIN_HEADERS_CONTENT = [
  '/*',
  '  X-Robots-Tag: noindex, nofollow, noarchive',
  '  X-Frame-Options: DENY',
  '  X-Content-Type-Options: nosniff',
  '  Referrer-Policy: no-referrer',
  '  Permissions-Policy: camera=(self), microphone=(), geolocation=()',
  "  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' https://www.google.com https://www.gstatic.com https://www.recaptcha.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.cloudfunctions.net https://*.run.app https://*.firebaseapp.com wss://*.firebaseio.com https://www.google.com https://www.recaptcha.net; frame-src 'self' https://www.google.com https://www.recaptcha.net https://*.firebaseapp.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  '',
].join('\n')

function adminSecurityAssetsPlugin() {
  return {
    name: 'moka-admin-security-assets',
    transformIndexHtml(html) {
      return html
        .replace(/<title>.*?<\/title>/i, '<title>MOKA Staff Panel</title>')
        .replace(/<meta\s+name="(?:description|keywords|geo\.[^"]+)"[\s\S]*?\/>/gi, '')
        .replace(/<meta\s+property="og:[^"]+"[\s\S]*?\/>/gi, '')
        .replace(/<meta\s+name="twitter:[^"]+"[\s\S]*?\/>/gi, '')
        .replace(/<link\s+rel="canonical"[\s\S]*?\/>/gi, '')
        .replace(/<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/gi, '')
        .replace(
          '</head>',
          '    <meta name="robots" content="noindex, nofollow, noarchive" />\n  </head>'
        )
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: 'User-agent: *\nDisallow: /\n',
      })
      this.emitFile({
        type: 'asset',
        fileName: '_headers',
        source: ADMIN_HEADERS_CONTENT,
      })
    },
    closeBundle() {
      const adminDir = path.resolve(__dirname, 'dist-admin')
      if (!fs.existsSync(adminDir)) return
      const sitemapPath = path.join(adminDir, 'sitemap.xml')
      if (fs.existsSync(sitemapPath)) {
        fs.unlinkSync(sitemapPath)
      }
      fs.writeFileSync(path.join(adminDir, 'robots.txt'), 'User-agent: *\nDisallow: /\n', 'utf8')
      fs.writeFileSync(path.join(adminDir, '_headers'), ADMIN_HEADERS_CONTENT, 'utf8')
    },
  }
}

export default defineConfig(({ mode }) => {
  const isAdminBuild = mode === 'admin'
  const env = loadEnv(mode, __dirname, '')
  const cfAnalyticsToken = isAdminBuild ? '' : (env.VITE_CF_WEB_ANALYTICS_TOKEN || '').trim()

  return {
    resolve: {
      alias: {
        '@app-root': path.resolve(
          __dirname,
          isAdminBuild ? 'src/admin/AdminApp.jsx' : 'src/App.jsx'
        ),
      },
    },
    build: {
      outDir: isAdminBuild ? 'dist-admin' : 'dist',
      emptyOutDir: true,
      rolldownOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/firebase')) return 'firebase-vendor'
            if (
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/react-router')
            ) {
              return 'react-vendor'
            }
            return undefined
          },
        },
      },
    },
    plugins: [
      react(),
      tailwindcss(),
      ...(isAdminBuild
        ? [adminSecurityAssetsPlugin()]
        : [
            publicAnalyticsPlugin(cfAnalyticsToken),
            VitePWA({
              registerType: 'prompt',
              workbox: {
                cleanupOutdatedCaches: true,
              },
              includeAssets: ['favicon.png', 'favicon2.png', 'favicon3.png', 'favicon5.png', 'icon-192.png', 'icon-512.png'],
              manifest: {
                name: 'MOKA Complex',
                short_name: 'MOKA',
                lang: 'uk',
                description: 'Ресторан та Кінотеатр MOKA у Маршинцях',
                theme_color: '#232521',
                background_color: '#DFDACF',
                display: 'standalone',
                start_url: '/',
                icons: [
                  {
                    src: '/icon-192.png',
                    sizes: '192x192',
                    type: 'image/png',
                    purpose: 'any maskable',
                  },
                  {
                    src: '/icon-512.png',
                    sizes: '512x512',
                    type: 'image/png',
                    purpose: 'any maskable',
                  },
                ],
              },
            }),
          ]),
    ],
  }
})
