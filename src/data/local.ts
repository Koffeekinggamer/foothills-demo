/** Older city pages now live at /amish-furniture-[town]-[state]. See src/data/towns.ts.
 *  The three previous URLs redirect so the demo does not publish two copies. */
export interface LocalPage {
  handle: string; city: string; region: string; crumb: string; h1: string; eyebrow: string; lede: string;
  seo: string; description: string; hero: [string, string]; drive: string;
  sections: { h: string; eyebrow?: string | null; paras: string[]; cards: { h: string; paras: string[] }[]; faq: { q: string; a: string[] }[] }[];
  options?: string[];
}

export const LOCAL: LocalPage[] = [];
