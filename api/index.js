import { loadServerEnv, handleApiRequest } from '../server/apiHandler.mjs';

// Load local .env if present (Vercel injects env vars directly in process.env)
loadServerEnv(process.cwd());

export default async function handler(req, res) {
  try {
    const handled = await handleApiRequest(req, res);
    if (!handled) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify({ error: 'API endpoint not found.' }));
    }
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ error: err?.message || 'Internal server error.' }));
  }
}
