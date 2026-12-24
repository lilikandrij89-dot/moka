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
        source: [
          '/*',
          '  X-Robots-Tag: noindex, nofollow, noarchive',
          '  X-Frame-Options: DENY',
          '  X-Content-Type-Options: nosniff',
          '  Referrer-Policy: no-referrer',
          '',
        ].join('\n'),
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
      fs.writeFileSync(
        path.join(adminDir, '_headers'),
        [
          '/*',
          '  X-Robots-Tag: noindex, nofollow, noarchive',
          '  X-Frame-Options: DENY',
          '  X-Content-Type-Options: nosniff',
          '  Referrer-Policy: no-referrer',
          '',
        ].join('\n'),
        'utf8'
      )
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
              registerType: 'autoUpdate',
              includeAssets: ['favicon.png', 'favicon2.png', 'favicon3.png', 'favicon5.png'],
              manifest: {
                name: 'MOKA Complex',
                short_name: 'MOKA',
                description: 'Ресторан та Кінотеатр MOKA у Маршинцях',
                theme_color: '#232521',
                background_color: '#DFDACF',
                display: 'standalone',
                start_url: '/',
                icons: [
                  {
                    src: '/favicon3.png',
                    sizes: '96x96',
                    type: 'image/png',
                  },
                  {
                    src: '/favicon5.png',
                    sizes: '180x180',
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
