import type { APIRoute } from 'astro';
import { llmsFull } from '../data/seo.mjs';
import raw from '../data/pages.json';

const faq = (raw as { faq?: { sections?: { faq?: { q: string; a: string[] }[] }[] } }).faq?.sections?.flatMap((section) => section.faq || []) || [];

export const GET: APIRoute = () => new Response(llmsFull(faq), {
  headers: { 'Content-Type': 'text/plain; charset=utf-8' },
});
