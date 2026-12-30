import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { loadServerEnv, handleApiRequest } from './server/apiHandler.mjs';

function pinAuthApiPlugin() {
  return {
    name: 'our-little-world-api',
    configureServer(server) {
      loadServerEnv(process.cwd());
      server.middlewares.use(async (req, res, next) => {
        if (req.url?.startsWith('/api/')) {
          const handled = await handleApiRequest(req, res);
          if (handled) return;
        }
        next();
      });
    },
    configurePreviewServer(server) {
      loadServerEnv(process.cwd());
      server.middlewares.use(async (req, res, next) => {
        if (req.url?.startsWith('/api/')) {
          const handled = await handleApiRequest(req, res);
          if (handled) return;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), pinAuthApiPlugin()],
});
