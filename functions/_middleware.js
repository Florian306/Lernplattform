import { addThreatScore } from './api/_security.js';

const HONEYPOT_PATHS = new Set([
  '/wp-login.php',
  '/wp-admin',
  '/wp-admin/',
  '/phpmyadmin',
  '/phpmyadmin/',
  '/.env',
  '/backup.sql',
  '/api/env',
  '/api/backup',
  '/api/wp-login'
]);

// Global security headers, CSP & Smart Shield Honeypot middleware
export async function onRequest(context) {
  const { request, env } = context;
  const pathname = new URL(request.url).pathname.toLowerCase();

  if (HONEYPOT_PATHS.has(pathname)) {
    await addThreatScore(request, env, 100, `Honeypot ausgelöst: ${pathname}`);
    return new Response('Not Found', { status: 404 });
  }

  const response = await context.next();
  const headers = new Headers(response.headers);

  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  headers.set(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://cdnjs.cloudflare.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net",
      "media-src 'self' data: blob: https:",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'"
    ].join('; ')
  );

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}
