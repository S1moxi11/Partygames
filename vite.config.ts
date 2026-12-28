import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { execSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

/**
 * GitHub Pages sert le site sous https://<compte>.github.io/<dépôt>/.
 * Le workflow transmet ce chemin via BASE_PATH (il suit donc un renommage du
 * dépôt ou un domaine personnalisé). La valeur par défaut couvre un build local.
 */
const DEFAULT_BASE = '/Partygames/'

function normalizeBase(value: string | undefined): string {
  if (value === undefined) return DEFAULT_BASE
  const trimmed = value.replace(/^\/+|\/+$/g, '')
  return trimmed ? `/${trimmed}/` : '/'
}

/** Commit et date, affichés dans les réglages : on sait quelle version tourne sur un téléphone. */
function version(): string {
  try {
    return execSync('git log -1 --format="%h du %cd" --date=format:"%d/%m/%Y"').toString().trim()
  } catch {
    return 'locale'
  }
}

export default defineConfig(({ command, isPreview }) => {
  const base = command === 'build' || isPreview ? normalizeBase(process.env.BASE_PATH) : '/'

  return {
    base,
    define: { __VERSION__: JSON.stringify(version()) },
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: { host: true },
    build: {
      target: ['es2022', 'safari16.4'],
      chunkSizeWarningLimit: 700,
    },
    test: {
      include: ['src/**/*.test.ts'],
      environment: 'node',
    },
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        // « prompt » : une nouvelle version ne coupe jamais une partie en cours.
        registerType: 'prompt',
        injectRegister: false,
        manifestFilename: 'manifest.json',
        // Déjà couvertes par globPatterns, plus bas.
        includeManifestIcons: false,
        manifest: {
          id: base,
          name: 'PartyGames, jeux de soirée',
          short_name: 'PartyGames',
          description:
            'Douze jeux de soirée en français, sur un seul téléphone ou chacun le sien. Sans compte, sans serveur.',
          lang: 'fr',
          dir: 'ltr',
          start_url: base,
          scope: base,
          display: 'standalone',
          display_override: ['standalone', 'fullscreen'],
          orientation: 'any',
          background_color: '#0b0a14',
          theme_color: '#0b0a14',
          categories: ['games', 'entertainment', 'social'],
          icons: [
            { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            {
              src: 'icons/icon-maskable-192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'maskable',
            },
            {
              src: 'icons/icon-maskable-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
            { src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          ],
          shortcuts: [
            {
              name: 'Créer un salon',
              short_name: 'Créer',
              description: 'Chacun joue sur son téléphone',
              url: `${base}#/salon/nouveau`,
              icons: [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'Rejoindre un salon',
              short_name: 'Rejoindre',
              description: 'Avec un code ou un QR code',
              url: `${base}#/rejoindre`,
              icons: [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,jpg,webp,woff2,json}'],
          navigateFallback: `${base}index.html`,
          cleanupOutdatedCaches: true,
          clientsClaim: true,
        },
      }),
    ],
  }
})
