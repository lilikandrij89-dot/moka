import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import tailwindcss from '@tailwindcss/vite' // ДОДАНО ЦЕЙ РЯДОК

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(), // ДОДАНО ЦЕЙ РЯДОК
    VitePWA({
      registerType: 'autoUpdate', 
      includeAssets: ['favicon.ico', 'apple-touch-icon.png'],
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
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      }
    })
  ]
})