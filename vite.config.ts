import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite configuration enabling React fast refresh and TS support
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173
  }
});