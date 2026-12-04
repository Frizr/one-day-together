import { existsSync, openSync, readSync, closeSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  base: process.env.GAME_BASE || './',
  build: { outDir: mode === 'private' ? 'dist-private' : 'dist' },
  server: {
    fs: {
      deny: [
        '.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.asset-staging/**',
        ...(mode === 'private' ? [] : ['**/couple.local.json', '**/src/content/private/**']),
      ],
    },
  },
  plugins: [{
    name: 'isolated-personal-content',
    resolveId(id) {
      if (id === 'virtual:couple-local') return '\0' + id;
    },
    load(id) {
      if (id !== '\0virtual:couple-local') return;
      const local = resolve('src/content/couple.local.json');
      const useLocal = mode === 'private' && existsSync(local);
      const privateMedia = (binding: string, name: string) => {
        const file = resolve('src/content/private', name);
        if (mode !== 'private' || !existsSync(file)) return `export const ${binding} = "";`;
        if (name.endsWith('.png')) {
          const header = Buffer.alloc(24);
          const source = openSync(file, 'r');
          try {
            readSync(source, header, 0, header.length, 0);
          } finally {
            closeSync(source);
          }
          if (header.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' ||
              header.readUInt32BE(16) !== 64 || header.readUInt32BE(20) !== 64) {
            throw new Error(`Private sprite ${name} must be a 64×64 PNG with four 16×16 frames per row`);
          }
        }
        return `export { default as ${binding} } from ${JSON.stringify(file.replaceAll('\\', '/') + '?url&no-inline')};`;
      };
      return [
        useLocal
          ? `export { default as profile } from ${JSON.stringify(local.replaceAll('\\', '/'))};`
          : 'export const profile = {};',
        privateMedia('voiceUrl', 'voice.mp3'),
        privateMedia('playerSpriteUrl', 'player.png'),
        privateMedia('partnerSpriteUrl', 'partner.png'),
      ].join('\n');
    },
  }],
}));
