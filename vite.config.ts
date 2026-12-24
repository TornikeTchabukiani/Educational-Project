import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// ერთი ფაილი, რომელიც სერვერის გარეშე, ორმაგი დაჭერით იხსნება
export default defineConfig({ plugins: [react(), viteSingleFile()], worker: { format: 'iife' }, build: { chunkSizeWarningLimit: 60000 } });
