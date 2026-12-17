import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

// The simulator's built page (one self-contained index.html), served in dev at /osrs-boss-simulator/ so the stage
// frame is same-origin with the recap and both use one game cache store (IndexedDB is per origin). Point SIM_DIST at
// a simulator `dist` folder; without one the recap runs and the stage toggle reports that no stage is there.
const SIM_DIST = process.env.SIM_DIST ?? resolve(import.meta.dirname,'../osrs-boss-simulator/dist');

function simPage(): Plugin {
  return {
    name: 'sim-page',
    configureServer(server) {
      server.middlewares.use('/osrs-boss-simulator', (req, res, next) => {
        const path = (req.url ?? '/').split('?')[0];
        if (path !== '/' && path !== '/index.html') return next();
        const file = resolve(SIM_DIST, 'index.html');
        if (!existsSync(file)) return next();
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(readFileSync(file));
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [simPage()],
});
