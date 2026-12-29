import {
  JANUARY_COPY,
  JANUARY_ENDED_COPY,
  promoPhase,
  saleRedirect,
  rewriteSitemap,
} from './_lib/promo.js';

function skipPath(pathname) {
  return pathname.startsWith('/api/')
    || pathname.startsWith('/_assets/')
    || pathname.startsWith('/fonts/')
    || pathname.startsWith('/catalog/')
    || pathname.startsWith('/images/')
    || /\.(?:js|css|mjs|map|png|jpe?g|webp|avif|svg|woff2|ico|txt)$/i.test(pathname);
}

function withQuery(target, url) {
  const next = new URL(target, url.origin);
  next.search = url.search;
  return next.toString();
}

function barePath(pathname) {
  return String(pathname || '').replace(/\.html$/, '').replace(/\/$/, '') || '/';
}

function rewriteHtml(response, phase, pathname) {
  const january = barePath(pathname) === '/pages/january-sale';
  const copy = phase === 'neutral' ? JANUARY_ENDED_COPY : JANUARY_COPY;
  const title = phase === 'neutral'
    ? `${JANUARY_ENDED_COPY.title} | Foothills Amish Furniture`
    : `${JANUARY_COPY.title} | Foothills`;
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
        if (january) el.setInnerContent(title);
      },
    })
    .on('meta[name="description"]', {
      element(el) {
        if (january) el.setAttribute('content', copy.description);
      },
    })
    .on('meta[property="og:description"]', {
      element(el) {
        if (january) el.setAttribute('content', copy.description);
      },
    })
    .on('meta[property="og:title"]', {
      element(el) {
        if (january) el.setAttribute('content', title);
      },
    })
    .on('meta[name="twitter:description"]', {
      element(el) {
        if (january) el.setAttribute('content', copy.description);
      },
    })
    .on('meta[name="twitter:title"]', {
      element(el) {
        if (january) el.setAttribute('content', title);
      },
    })
    .on('meta[name="robots"]', {
      element(el) {
        if (!january) return;
        if (phase === 'december') el.setAttribute('content', 'noindex,nofollow');
        else if (siteRobots) el.setAttribute('content', siteRobots);
      },
    })
    .transform(response);
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const phase = promoPhase(new Date(), url.search);
  const redirectTo = saleRedirect(url.pathname, phase, url.search);
  if (redirectTo) {
    return Response.redirect(withQuery(redirectTo, url), 302);
  }

  const response = await context.next();
  const type = response.headers.get('content-type') || '';

  if (barePath(url.pathname) === '/sitemap.xml') {
    const xml = await response.text();
    return new Response(rewriteSitemap(xml, phase), {
      status: response.status,
      headers: response.headers,
    });
  }

  if (skipPath(url.pathname) || !type.includes('text/html')) return response;
  return rewriteHtml(response, phase, url.pathname);
}
