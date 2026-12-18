import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { campaignsPlugin } from './vite/campaignsPlugin.ts';

export default defineConfig({
  plugins: [react(), campaignsPlugin()],
  test: { environment: 'jsdom', setupFiles: './src/test/setup.ts' },
});
