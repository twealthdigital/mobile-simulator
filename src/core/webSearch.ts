export interface WebSearchResultItem {
  title: string;
  snippet: string;
  url: string;
  domain: string;
  faviconUrl: string;
  thumbnail?: string;
}

export interface WebSearchImageItem {
  title: string;
  thumbUrl: string;
  fullUrl: string;
  pageUrl: string;
  domain: string;
}

export interface WebSearchResponse {
  query: string;
  results: WebSearchResultItem[];
  images: WebSearchImageItem[];
  fetchedAt: number;
}

const REQUEST_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
};

export function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) ? String.fromCharCode(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCharCode(code) : '';
    })
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isWikipediaDomain(rawUrl: string): boolean {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return (
      host === 'wikipedia.org' ||
      host.endsWith('.wikipedia.org') ||
      host === 'wikimedia.org' ||
      host.endsWith('.wikimedia.org') ||
      host === 'wikidata.org' ||
      host.endsWith('.wikidata.org') ||
      host === 'wiktionary.org' ||
      host.endsWith('.wiktionary.org')
    );
  } catch {
    return false;
  }
}

export function isHttpWebUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function formatDomain(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return 'web';
  }
}

export function buildFaviconUrl(rawUrl: string): string {
  const domain = formatDomain(rawUrl);
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;
}

export function isSafePublicProxyUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (
      !host ||
      host === 'localhost' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.localhost') ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return false;
    }

    // Block private, loopback, and link-local IPv4 ranges
    const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ipv4) {
      const a = Number(ipv4[1]);
      const b = Number(ipv4[2]);
      if (a === 0 || a === 10 || a === 127) return false;
      if (a === 169 && b === 254) return false;
      if (a === 172 && b >= 16 && b <= 31) return false;
      if (a === 192 && b === 168) return false;
      if (a >= 224) return false;
    }

    // Block IPv6 unique-local / link-local
    if (host.includes(':')) {
      if (host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80:')) {
        return false;
      }
    }

    return true;
  } catch {
    return false;
  }
}

function extractXmlTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = block.match(re);
  return match ? decodeHtmlEntities(match[1]) : '';
}

export function parseBingRssResults(
  xmlText: string,
  options: { allowWikipedia?: boolean } = {}
): WebSearchResultItem[] {
  const allowWiki = Boolean(options.allowWikipedia);
  const results: WebSearchResultItem[] = [];
  const seen = new Set<string>();
  const itemMatches = xmlText.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi);

  for (const match of itemMatches) {
    const block = match[1];
    const title = extractXmlTag(block, 'title');
    const url = extractXmlTag(block, 'link');
    const snippet = extractXmlTag(block, 'description');

    if (!title || !url || !isHttpWebUrl(url)) continue;
    if (!allowWiki && isWikipediaDomain(url)) continue;
    if (seen.has(url)) continue;
    seen.add(url);

    const domain = formatDomain(url);
    results.push({
      title,
      snippet: snippet || `Visit ${domain}`,
      url,
      domain,
      faviconUrl: buildFaviconUrl(url),
    });
  }

  return results;
}

export function parseBingImageResults(
  htmlText: string,
  options: { allowWikipedia?: boolean } = {}
): WebSearchImageItem[] {
  const allowWiki = Boolean(options.allowWikipedia);
  const images: WebSearchImageItem[] = [];
  const seen = new Set<string>();
  const matches = htmlText.matchAll(/\bm="([^"]+)"/g);

  for (const match of matches) {
    const decodedJson = match[1]
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
      .replace(/&#0*39;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>');

    try {
      const parsed = JSON.parse(decodedJson) as {
        turl?: string;
        murl?: string;
        purl?: string;
        t?: string;
      };
      const thumbUrl = parsed.turl || parsed.murl || '';
      const fullUrl = parsed.murl || parsed.turl || '';
      const pageUrl = parsed.purl || fullUrl;

      if (!isHttpWebUrl(thumbUrl) || !isHttpWebUrl(pageUrl)) continue;
      if (!allowWiki && (isWikipediaDomain(pageUrl) || isWikipediaDomain(fullUrl))) continue;
      if (seen.has(thumbUrl)) continue;
      seen.add(thumbUrl);

      images.push({
        title: decodeHtmlEntities(parsed.t || formatDomain(pageUrl)),
        thumbUrl,
        fullUrl,
        pageUrl,
        domain: formatDomain(pageUrl),
      });

      if (images.length >= 16) break;
    } catch {
      // Skip malformed metadata entry
    }
  }

  return images;
}

export async function fetchLiveWebSearch(rawQuery: string): Promise<WebSearchResponse> {
  const cleanQuery = rawQuery.trim() || 'iphone 18 pro max';
  const allowWikipedia = /\bwikiped/i.test(cleanQuery);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  let results: WebSearchResultItem[] = [];
  let images: WebSearchImageItem[] = [];

  try {
    const [rssOutcome, imgOutcome] = await Promise.allSettled([
      fetch(
        `https://www.bing.com/search?q=${encodeURIComponent(cleanQuery)}&format=rss&setlang=en`,
        {
          headers: REQUEST_HEADERS,
          signal: controller.signal,
        }
      ).then((r) => (r.ok ? r.text() : '')),
      fetch(
        `https://www.bing.com/images/async?q=${encodeURIComponent(cleanQuery)}&first=1&count=16&setlang=en`,
        {
          headers: REQUEST_HEADERS,
          signal: controller.signal,
        }
      ).then((r) => (r.ok ? r.text() : '')),
    ]);

    if (rssOutcome.status === 'fulfilled' && rssOutcome.value) {
      results = parseBingRssResults(rssOutcome.value, { allowWikipedia });
    }
    if (imgOutcome.status === 'fulfilled' && imgOutcome.value) {
      images = parseBingImageResults(imgOutcome.value, { allowWikipedia });
    }
  } finally {
    clearTimeout(timer);
  }

  // Enrich matching result cards with image thumbnails from matching domains
  if (images.length > 0 && results.length > 0) {
    const thumbByDomain = new Map<string, string>();
    for (const img of images) {
      if (!thumbByDomain.has(img.domain)) {
        thumbByDomain.set(img.domain, img.thumbUrl);
      }
    }
    results = results.map((item) => ({
      ...item,
      thumbnail: item.thumbnail || thumbByDomain.get(item.domain),
    }));
  }

  return {
    query: cleanQuery,
    results,
    images,
    fetchedAt: Date.now(),
  };
}
