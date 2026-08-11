import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: '../NexoOps.Api/wwwroot',
    emptyOutDir: true,
    rollupOptions: { output: { entryFileNames: 'assets/nexoops.js', assetFileNames: 'assets/nexoops.[ext]' } }
  },
  server: { port: 5173, proxy: { '/api': 'http://localhost:5088', '/hubs': { target: 'http://localhost:5088', ws: true } } }
});
