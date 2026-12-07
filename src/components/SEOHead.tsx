import { useEffect } from 'react';
import { BRAND } from '@/lib/constants';

interface SEOHeadProps {
  title?: string;
  description?: string;
  canonicalPath?: string;
  ogType?: 'website' | 'article';
  ogImage?: string;
  noIndex?: boolean;
  publishedTime?: string | null;
  modifiedTime?: string | null;
  authorName?: string;
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
}

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function SEOHead({
  title,
  description,
  canonicalPath,
  ogType = 'website',
  ogImage = '/images/editorial-tv-serial.svg',
  noIndex = false,
  publishedTime,
  modifiedTime,
  authorName,
  jsonLd,
}: SEOHeadProps) {
  useEffect(() => {
    const fullTitle = title
      ? `${title} | ${BRAND.name}`
      : `${BRAND.name} | ${BRAND.tagline}`;
    document.title = fullTitle;

    const desc =
      description ||
      `${BRAND.name} — ${BRAND.tagline} Indian TV Serials, Upcoming Episodes, Exclusive BTS, Celebrity Interviews & Bollywood News.`;

    const origin = window.location.origin;
    const canonicalUrl = canonicalPath
      ? canonicalPath.startsWith('http')
        ? canonicalPath
        : `${origin}${canonicalPath}`
      : `${origin}${window.location.pathname}`;
    const resolvedImage = ogImage.startsWith('http') ? ogImage : `${origin}${ogImage}`;

    setMeta('name', 'description', desc);
    setMeta('name', 'robots', noIndex ? 'noindex, nofollow, noarchive' : 'index, follow');

    setMeta('property', 'og:site_name', BRAND.name);
    setMeta('property', 'og:type', ogType);
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'og:url', canonicalUrl);
    setMeta('property', 'og:image', resolvedImage);

    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', fullTitle);
    setMeta('name', 'twitter:description', desc);
    setMeta('name', 'twitter:image', resolvedImage);

    if (publishedTime) setMeta('property', 'article:published_time', publishedTime);
    if (modifiedTime) setMeta('property', 'article:modified_time', modifiedTime);
    if (authorName) setMeta('property', 'article:author', authorName);

    let canonicalLink = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl);

    const existingLd = document.getElementById('ts-json-ld');
    if (existingLd) existingLd.remove();

    if (jsonLd) {
      const script = document.createElement('script');
      script.id = 'ts-json-ld';
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }
  }, [
    title,
    description,
    canonicalPath,
    ogType,
    ogImage,
    noIndex,
    publishedTime,
    modifiedTime,
    authorName,
    jsonLd,
  ]);

  return null;
}
