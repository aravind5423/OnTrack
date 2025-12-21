import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  // Load env file based on `mode`.
  const env = loadEnv(mode, process.cwd(), '');
  
  const define: Record<string, any> = {};
  
  // Only define process.env.API_KEY if it's actually provided in .env or system env
  // This prevents the build from hardcoding "undefined" into the source code
  if (env.API_KEY) {
    define['process.env.API_KEY'] = JSON.stringify(env.API_KEY);
  } else if (process.env.API_KEY) {
    define['process.env.API_KEY'] = JSON.stringify(process.env.API_KEY);
  }

  return {
    plugins: [react()],
    define,
    build: {
      outDir: 'dist',
      rollupOptions: {
        input: {
          main: './index.html',
        },
      },
    },
    server: {
      port: 3000,
      open: true,
    },
  };
});