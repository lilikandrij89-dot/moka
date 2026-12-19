import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  build: {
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
  ],
})
