import {
  JANUARY_COPY,
  JANUARY_ENDED_COPY,
  januaryTitle,
  promoPhase,
  rewriteSitemap,
  saleRedirect,
} from './promo.js';

const PAGE_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  'Cache-Control': 'public, max-age=0, must-revalidate',
};

function withQuery(target, url) {
  const next = new URL(target, url.origin);
  next.search = url.search;
  return next.toString();
}

function barePath(pathname) {
  return String(pathname || '').replace(/\.html$/, '').replace(/\/$/, '') || '/';
}

function requestNow(context) {
  return context && context.now instanceof Date ? context.now : new Date();
}

function applyPageHeaders(response) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(PAGE_HEADERS)) {
    if (!headers.has(name)) headers.set(name, value);
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

function robotsFor(phase, siteRobots) {
  if (phase === 'december') return 'noindex,nofollow';
  return siteRobots || '';
}

export function rewriteJanuaryHtmlString(html, phase) {
  const copy = phase === 'neutral' ? JANUARY_ENDED_COPY : JANUARY_COPY;
  const title = januaryTitle(phase);
  const siteRobots = (html.match(/data-robots="([^"]*)"/) || [])[1] || '';
  const robots = robotsFor(phase, siteRobots);
  return String(html)
    .replace(/data-promo="[^"]*"/, `data-promo="${phase}"`)
    .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(/<meta name="description" content="[^"]*"/, `<meta name="description" content="${copy.description}"`)
    .replace(/<meta property="og:description" content="[^"]*"/, `<meta property="og:description" content="${copy.description}"`)
    .replace(/<meta property="og:title" content="[^"]*"/, `<meta property="og:title" content="${title}"`)
    .replace(/<meta name="twitter:description" content="[^"]*"/, `<meta name="twitter:description" content="${copy.description}"`)
    .replace(/<meta name="twitter:title" content="[^"]*"/, `<meta name="twitter:title" content="${title}"`)
    .replace(/<meta name="robots" content="[^"]*"/, robots ? `<meta name="robots" content="${robots}"` : '<meta name="robots" content="noindex,nofollow"');
}

function rewriteJanuaryHtml(response, phase) {
  if (typeof HTMLRewriter !== 'function') {
    return response.text().then((html) => new Response(rewriteJanuaryHtmlString(html, phase), {
      status: response.status,
      headers: response.headers,
    }));
  }

  const copy = phase === 'neutral' ? JANUARY_ENDED_COPY : JANUARY_COPY;
  const title = januaryTitle(phase);
  let siteRobots = '';

  return new HTMLRewriter()
    .on('html', {
      element(el) {
        el.setAttribute('data-promo', phase);
        siteRobots = el.getAttribute('data-robots') || '';
      },
    })
    .on('[data-promo-show]', {
      element(el) {
        if (el.getAttribute('data-promo-show') !== phase) el.remove();
      },
    })
    .on('title', {
      element(el) {
        el.setInnerContent(title);
      },
    })
    .on('meta[name="description"]', {
      element(el) {
        el.setAttribute('content', copy.description);
      },
    })
    .on('meta[property="og:description"]', {
      element(el) {
        el.setAttribute('content', copy.description);
      },
    })
    .on('meta[property="og:title"]', {
      element(el) {
        el.setAttribute('content', title);
      },
    })
    .on('meta[name="twitter:description"]', {
      element(el) {
        el.setAttribute('content', copy.description);
      },
    })
    .on('meta[name="twitter:title"]', {
      element(el) {
        el.setAttribute('content', title);
      },
    })
    .on('meta[name="robots"]', {
      element(el) {
        const robots = robotsFor(phase, siteRobots);
        if (robots) el.setAttribute('content', robots);
      },
    })
    .transform(response);
}

async function failOpen(context, url) {
  const path = barePath(url.pathname);
  if (path === '/pages/21st-anniversary-sale' || path === '/pages/promotions') {
    return Response.redirect(withQuery('/pages/december-sale', url), 302);
  }
  try {
    return await context.next();
  } catch {
    return new Response('Sale page unavailable', { status: 503 });
  }
}

export async function handleSaleRequest(context) {
  const url = new URL(context.request.url);
  try {
    const phase = promoPhase(requestNow(context), url.search, url.hostname);
    const redirectTo = saleRedirect(url.pathname, phase, url.search, url.hostname);
    if (redirectTo) {
      return applyPageHeaders(Response.redirect(withQuery(redirectTo, url), 302));
    }

    const path = barePath(url.pathname);
    if (path === '/pages/21st-anniversary-sale' || path === '/pages/promotions') {
      return applyPageHeaders(Response.redirect(withQuery('/pages/december-sale', url), 302));
    }

    const response = await context.next();
    try {
      const type = response.headers.get('content-type') || '';
      if (path === '/pages/january-sale' && type.includes('text/html')) {
        return applyPageHeaders(await rewriteJanuaryHtml(response, phase));
      }
      return applyPageHeaders(response);
    } catch {
      return failOpen(context, url);
    }
  } catch {
    return failOpen(context, url);
  }
}

export async function handleSitemapRequest(context) {
  try {
    const url = new URL(context.request.url);
    const phase = promoPhase(requestNow(context), url.search, url.hostname);
    const response = await context.next();
    if (phase === 'december') return response;
    const xml = await response.text();
    const headers = new Headers(response.headers);
    headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
    return new Response(rewriteSitemap(xml, phase), {
      status: response.status,
      headers,
    });
  } catch {
    return context.next();
  }
}
