import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// The page talks to itself, Google sign-in, and Drive. Pictures come straight from the papers.
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' https://accounts.google.com/gsi/client",
  // Google's script sets inline styles on what it adds.
  "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style",
  "connect-src 'self' https://www.googleapis.com https://accounts.google.com/gsi/",
  'frame-src https://accounts.google.com/gsi/',
  "img-src 'self' data: https:",
  "font-src 'self' data:",
  "base-uri 'none'",
  "form-action 'none'",
  "object-src 'none'",
].join('; ')

// Build only: the dev server needs inline scripts that this would block.
const securityHeaders: Plugin = {
  name: 'daybreak-security-headers',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: contentSecurityPolicy },
      injectTo: 'head-prepend',
    },
  ],
}

export default defineConfig({
  plugins: [react(), securityHeaders],
  // Where the Pages workflow puts the build.
  base: '/Daybreak/app/',
  // The port has to match an authorized origin of the Google web client.
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
})
