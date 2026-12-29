// Junta o código e o estilo do portal em dist/equipe.
import { build } from 'esbuild';
await build({ entryPoints: ['src/equipe/portal.ts', 'src/equipe/portal.css'], outdir: 'dist/equipe', bundle: true, minify: true, format: 'iife', target: ['es2022', 'safari17'], external: ['/marca/*'], logLevel: 'warning' });
