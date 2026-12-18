import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {buildRobotsTxt, buildSitemapXml} from './src/utils/sitemapXml';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Emits static favicon.svg, sitemap.xml, and robots.txt into dist/
      // while all article media flows strictly through Vite's hashed asset bundler.
      {
        name: 'emit-site-metadata-files',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          if (fs.existsSync(distDir)) {
            const faviconSrc = path.resolve(import.meta.dirname, 'static/favicon.svg');
            if (fs.existsSync(faviconSrc)) {
              fs.copyFileSync(faviconSrc, path.join(distDir, 'favicon.svg'));
            }
            fs.writeFileSync(path.join(distDir, 'sitemap.xml'), buildSitemapXml(), 'utf8');
            fs.writeFileSync(path.join(distDir, 'robots.txt'), buildRobotsTxt(), 'utf8');
          }
        },
      },
    ],
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'react-vendor',
                test: /node_modules\/(react|react-dom|scheduler)/,
                priority: 30,
              },
              {
                name: 'icons-vendor',
                test: /node_modules\/lucide-react/,
                priority: 25,
              },
              {
                name: 'posts-data',
                test: /src\/data\/posts\.ts/,
                priority: 20,
              },
            ],
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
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
