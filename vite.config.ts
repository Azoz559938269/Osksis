import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  return {
    plugins: [react(), tailwindcss()],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify("AIzaSyAPUJU9bbGsnehBauCn8G-M6Ii0LMonmYU"),
      'process.env.VITE_SUPABASE_URL': JSON.stringify("https://lentvnovegtrlctfulma.supabase.co/"),
      'process.env.VITE_SUPABASE_ANON_KEY': JSON.stringify("sb_publishable_Qi_nifgrdoqhOFYlskS87Q_93mWvK-t"),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmar: process.env.DISABLE_HMR !== 'true',
    },
  };
});
