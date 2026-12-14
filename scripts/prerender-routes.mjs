import fs from 'node:fs/promises';
import path from 'node:path';
import { PUBLIC_ROUTES } from '../web/src/utils/routes.ts';

const SITE_ORIGIN = 'https://cloudchess.online';

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildRouteJsonLd(route) {
  const url = `${SITE_ORIGIN}${route.path === '/' ? '/' : route.path}`;
  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'CloudChess',
        item: `${SITE_ORIGIN}/`,
      },
      ...(route.path !== '/'
        ? [
            {
              '@type': 'ListItem',
              position: 2,
              name: route.titleTr,
              item: url,
            },
          ]
        : []),
    ],
  };

  const appSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: route.titleTr,
    url,
    applicationCategory: 'GameApplication',
    operatingSystem: 'Any',
    inLanguage: ['tr', 'en'],
    isAccessibleForFree: true,
    description: route.descTr,
  };

  return JSON.stringify([appSchema, breadcrumb]).replace(/<\/script/gi, '<\\/script');
}

function injectRouteMeta(baseHtml, route) {
  const url = `${SITE_ORIGIN}${route.path === '/' ? '/' : route.path}`;
  const safeTitle = escapeHtml(route.titleTr);
  const safeDesc = escapeHtml(route.descTr);
  const safeUrl = escapeHtml(url);

  let html = baseHtml;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${safeUrl}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${safeUrl}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );

  const jsonLdTag = `<script type="application/ld+json">${buildRouteJsonLd(route)}</script>`;
  if (/<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i.test(html)) {
    html = html.replace(/<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i, jsonLdTag);
  } else {
    html = html.replace('</head>', `    ${jsonLdTag}\n  </head>`);
  }

  return html;
}

function buildSitemapXml() {
  const today = new Date().toISOString().slice(0, 10);
  const urls = PUBLIC_ROUTES.map((route) => {
    const loc = `${SITE_ORIGIN}${route.path === '/' ? '/' : route.path}`;
    const priority = route.path === '/' ? '1.0' : '0.8';
    return `  <url>\n    <loc>${escapeHtml(loc)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

async function main() {
  const distDir = path.resolve('web/dist');
  const distIndexPath = path.join(distDir, 'index.html');
  const baseHtml = await fs.readFile(distIndexPath, 'utf8');

  let count = 0;
  for (const route of PUBLIC_ROUTES) {
    if (route.path === '/') continue;
    const relDir = route.path.replace(/^\/+/, '');
    const targetDir = path.join(distDir, relDir);
    await fs.mkdir(targetDir, { recursive: true });
    const rendered = injectRouteMeta(baseHtml, route);
    await fs.writeFile(path.join(targetDir, 'index.html'), rendered, 'utf8');
    count++;
  }

  const sitemap = buildSitemapXml();
  await fs.writeFile(path.resolve('web/public/sitemap.xml'), sitemap, 'utf8');
  await fs.writeFile(path.join(distDir, 'sitemap.xml'), sitemap, 'utf8');

  console.log(`Prerendered ${count} route HTML files and updated sitemap.xml (${PUBLIC_ROUTES.length} URLs).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
