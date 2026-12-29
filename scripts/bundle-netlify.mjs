// Packs the Netlify function and everything it needs into one file. Run "npm run build" first.
import { build } from 'esbuild'

await build({
  entryPoints: ['netlify/api.mjs'],
  outfile: 'dist-netlify/api.mjs',
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  keepNames: true,
  // Some packages are CommonJS and still call require().
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
  // Optional parts of NestJS and pg that this app does not use. They are only loaded if installed.
  external: ['@nestjs/microservices', '@nestjs/microservices/*', '@nestjs/websockets', '@nestjs/websockets/*', 'class-transformer', 'class-transformer/*', 'class-validator', 'pg-native', '@fastify/static', '@nestjs/platform-socket.io'],
  logLevel: 'warning',
})
