/** Sitewide sale promo windows in Eastern Time.
 *  December Sale stays through December 31, 2026.
 *  January promotion runs from midnight Eastern on January 1, 2027
 *  until midnight Eastern on February 1, 2027.
 *  After that the banner falls back to a showroom visit invitation.
 *  `?promo=december`, `?promo=january`, and `?promo=ended` force a state
 *  for preview without waiting for the cutoff. */

export const DECEMBER_ENDS_AT = '2027-01-01T00:00:00-05:00';
export const JANUARY_ENDS_AT = '2027-02-01T00:00:00-05:00';
export const DECEMBER_PATH = '/pages/december-sale';
export const JANUARY_PATH = '/pages/january-sale';
export const BOOK_PATH = '/pages/book';

const DECEMBER_END_MS = Date.parse(DECEMBER_ENDS_AT);
const JANUARY_END_MS = Date.parse(JANUARY_ENDS_AT);
const OVERRIDE_STATES = new Set(['december', 'january', 'ended']);

export const DECEMBER_ANNOUNCE = {
  show: true,
  label: 'December Sale: 20% off storewide. Through December 31.',
  short: 'December Sale: 20% off',
  href: DECEMBER_PATH,
};

export const JANUARY_ANNOUNCE = {
  show: true,
  label: 'January: Buy more, save more. Plus 30% to 50% off select pieces.',
  short: 'January: Buy more, save more',
  href: JANUARY_PATH,
};

export const ENDED_ANNOUNCE = {
  show: true,
  label: 'Landrum showroom: Monday to Saturday, 10 a.m. to 5 p.m. Book a visit',
  short: 'Book a showroom visit',
  href: BOOK_PATH,
};

export const PROMO_ANNOUNCE = {
  december: DECEMBER_ANNOUNCE,
  january: JANUARY_ANNOUNCE,
  ended: ENDED_ANNOUNCE,
};

export const JANUARY_COPY = {
  eyebrow: 'January Sale',
  heading: 'New year, bigger savings.',
  when: 'Through January 31, 2027',
  body: 'This January, the more you buy, the more you save. Plus, enjoy 30% to 50% off select pieces during our Inventory Reduction Sale, through January 31, 2027. Visit our showroom in Landrum, SC or book a visit.',
  fine: 'See showroom for details.',
  facts: ['Buy more, save more', '30% to 50% off select pieces', 'Through January 31, 2027'],
  title: 'January sale',
  description: 'Visit our Landrum, SC showroom this January. Buy more, save more, plus 30% to 50% off select pieces through January 31, 2027. Book a visit.',
  eventName: 'January Sale: Buy more, save more',
  eventDescription: 'Buy more, save more, plus 30% to 50% off select pieces, through January 31, 2027 at the Landrum, South Carolina showroom.',
};

export const JANUARY_ENDED_COPY = {
  eyebrow: 'January Sale',
  heading: 'This promotion has ended.',
  when: 'The January promotion ended January 31, 2027',
  body: 'Visit our showroom in Landrum, SC or book a visit. Our team can help you see the wood and the finishes in person.',
  title: 'January sale ended',
  description: 'The January promotion at Foothills Amish Furniture has ended. Visit our Landrum, SC showroom or book a visit.',
};

export const DECEMBER_ENDED_COPY = {
  eyebrow: 'December Sale',
  heading: 'The December Sale has ended.',
  body: 'Visit our showroom in Landrum, SC or book a visit.',
  januaryLink: 'See the January sale',
  title: 'December sale ended',
  description: 'The December Sale at Foothills Amish Furniture has ended. Visit our Landrum, SC showroom or book a visit.',
};

export function promoQueryOverride(search = '') {
  const raw = String(search ?? '');
  const query = raw.startsWith('?') ? raw.slice(1) : raw;
  const value = new URLSearchParams(query).get('promo');
  return OVERRIDE_STATES.has(value) ? value : null;
}

export function promoState(now = new Date(), search = '') {
  const override = promoQueryOverride(search);
  if (override) return override;
  const t = now instanceof Date ? now.getTime() : Date.parse(now);
  if (!Number.isFinite(t)) return 'december';
  if (t < DECEMBER_END_MS) return 'december';
  if (t < JANUARY_END_MS) return 'january';
  return 'ended';
}

export function announceFor(state) {
  return PROMO_ANNOUNCE[state] ?? DECEMBER_ANNOUNCE;
}

export function salePathFor(state) {
  if (state === 'january') return JANUARY_PATH;
  if (state === 'ended') return BOOK_PATH;
  return DECEMBER_PATH;
}

/** Blocking head script: same cutoffs and query override as promoState. */
export function promoBootScript(base = '') {
  const root = String(base ?? '').replace(/\/$/, '');
  const janTitle = JSON.stringify('January sale | Foothills Amish Furniture');
  const janEndedTitle = JSON.stringify('January sale ended | Foothills');
  const decEndedTitle = JSON.stringify('December sale ended | Foothills');
  return `(function(){try{
var decEnd=Date.parse(${JSON.stringify(DECEMBER_ENDS_AT)});
var janEnd=Date.parse(${JSON.stringify(JANUARY_ENDS_AT)});
var q=null;try{q=new URLSearchParams(location.search).get("promo")}catch(e){}
var state=q==="december"||q==="january"||q==="ended"?q:(Date.now()<decEnd?"december":Date.now()<janEnd?"january":"ended");
var html=document.documentElement;html.setAttribute("data-promo",state);
var base=${JSON.stringify(root)};
function sitePath(p){return (base||"")+p}
function pagePath(){var p=location.pathname.replace(/\\.html$/,"");p=p.replace(/\\/+$/,"")||"/";if(base&&p.indexOf(base)===0)p=p.slice(base.length)||"/";return p.replace(/\\/+$/,"")||"/"}
var path=pagePath();var search=location.search||"";
if((path==="/pages/december-sale"||path==="/pages/promotions"||path==="/pages/21st-anniversary-sale")&&state!=="december"){location.replace(sitePath("/pages/january-sale")+search);return}
if(path==="/pages/january-sale"&&state==="december"){location.replace(sitePath("/pages/december-sale")+search);return}
function keepPromo(el){
if(state==="december")return el.classList.contains("promo-when--december");
if(state==="january")return el.classList.contains("promo-when--january")||el.classList.contains("promo-when--ended-sale");
return el.classList.contains("promo-when--ended")||el.classList.contains("promo-when--ended-sale");
}
function stripPromo(){
document.querySelectorAll(".announce__promo").forEach(function(el){if(!el.classList.contains("announce__promo--"+state))el.remove()});
document.querySelectorAll(".promo-when").forEach(function(el){if(!keepPromo(el))el.remove()});
}
function setMeta(sel,attr,val){var el=document.querySelector(sel);if(el)el.setAttribute(attr,val)}
function applySaleMeta(){
if(path!=="/pages/january-sale"&&path!=="/pages/december-sale")return;
var title,desc,robots;
if(path==="/pages/january-sale"){
if(state==="ended"){title=${janEndedTitle};desc=${JSON.stringify(JANUARY_ENDED_COPY.description)}}
else{title=${janTitle};desc=${JSON.stringify(JANUARY_COPY.description)}}
if(state==="december")robots="noindex,nofollow";
else if(!html.hasAttribute("data-demo"))robots="index,follow";
}
if(path==="/pages/december-sale"&&state!=="december"){title=${decEndedTitle};desc=${JSON.stringify(DECEMBER_ENDED_COPY.description)}}
if(title){document.title=title;setMeta('meta[property="og:title"]',"content",title);setMeta('meta[name="twitter:title"]',"content",title)}
if(desc){setMeta('meta[name="description"]',"content",desc);setMeta('meta[property="og:description"]',"content",desc);setMeta('meta[name="twitter:description"]',"content",desc)}
if(robots)setMeta('meta[name="robots"]',"content",robots);
if((path==="/pages/december-sale"&&state!=="december")||(path==="/pages/january-sale"&&state==="ended")){
document.querySelectorAll('script[type="application/ld+json"]').forEach(function(node){try{var data=JSON.parse(node.textContent||"");if(data&&data["@type"]==="SaleEvent")node.remove()}catch(e){}})
}
}
function ready(){stripPromo();applySaleMeta()}
if(document.body)ready();else document.addEventListener("DOMContentLoaded",ready)
}catch(e){}})();`;
}
