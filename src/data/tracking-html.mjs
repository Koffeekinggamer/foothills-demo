import { FAF_ADS, fafTrackAds } from './google-ads.mjs';

/** Live tag markup. The same strings Tracking.astro emits, so tests can gate them
 *  without a full site build. Vendor snippets stay in their original slots. */
export function trackingSlot(slot, { production, tags, path }) {
  const onSearch = /\/search$/.test(path || '');
  const adsId = tags.ads;
  // The Ads tag already appends gtag.js. Configure the site GA4 property on that same loader.
  const ga4Head = tags.ga4Site
    ? `function gtag(){dataLayer.push(arguments);}gtag('js', new Date());gtag('config', '${tags.ga4Site}');`
    : '';

  const headLptm = production
    ? `<script>window.dataLayer=window.dataLayer||[];${ga4Head}</script>
<!-- Google tag (gtag.js) for ${tags.ga4Site || 'the site GA4 property'} uses the gtag.js request in the Ads loader. -->
<!-- lptm.js?id=${tags.lptm} (GA4 via Launchpad) is loaded by the delayed tag loader at the end of the body. -->`
    : `<script>window.dataLayer=window.dataLayer||[];</script>
<!-- lptm.js (GA4 via Launchpad) is off until the production cutover flag is set. -->`;

  const headOmni = production
    ? `<script>window.omnisend=window.omnisend||[];omnisend.push(["brandID","${tags.omnisend}"]);</script>
<!-- Omnisend launcher-v2.js is loaded by the delayed tag loader at the end of the body. -->`
    : `<!-- Omnisend is off until the production cutover flag is set. -->`;

  const bodyStart = production
    ? `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${tags.gtm}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<noscript><img height="1" width="1" style="display:none" alt="" data-decorative="tracking-pixel" src="https://www.facebook.com/tr?id=${tags.metaPixel}&amp;ev=PageView&amp;noscript=1" /></noscript>`
    : `<!-- GTM noscript and Meta noscript pixel are off until the production cutover flag is set. -->`;

  const popup = production && !onSearch
    ? `<script>
try {
  var k = "faf_omni_popup";
  if (sessionStorage.getItem(k)) document.documentElement.classList.add("faf-omni-seen");
  sessionStorage.setItem(k, "1");
} catch (e) {}
</script>
<style>html.faf-omni-seen .omnisend-form-popup,html.faf-omni-seen #omnisend-forms-wrapper,html.faf-omni-seen #omnisend-forms-container{display:none!important}</style>`
    : '';

  const bodyEnd = production
    ? `<script>
window.dataLayer=window.dataLayer||[];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${adsId}');
window.FAF_ADS=${JSON.stringify(FAF_ADS)};
window.fafTrackAds=${fafTrackAds.toString()};
(function () {
  var loaded = false;
  var events = ["pointerdown", "keydown", "touchstart", "scroll", "mousemove"];
  function loadTags() {
    if (loaded) return;
    loaded = true;
    events.forEach(function (e) { window.removeEventListener(e, loadTags, true); });
    var lp=document.createElement("script"); lp.async=true; lp.src="https://ftlaunchpad.ai/lptm.js?id=${tags.lptm}"; document.head.appendChild(lp);
    var om=document.createElement("script"); om.async=true; om.src="https://omnisnippet1.com/inshop/launcher-v2.js"; document.head.appendChild(om);
    (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({"gtm.start":new Date().getTime(),event:"gtm.js"});var f=d.createElement(s);f.async=true;f.src="https://www.googletagmanager.com/gtm.js?id="+i;d.head.appendChild(f);})(window,document,"script","dataLayer","${tags.gtm}");
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version="2.0";n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,"script","https://connect.facebook.net/en_US/fbevents.js");
    fbq("init","${tags.metaPixel}"); fbq("track","PageView");
    var nx=document.createElement("script"); nx.async=true; nx.src="https://tag.brandcdn.com/autoscript/${tags.nexstar}/NEXSTAR.js"; document.body.appendChild(nx);
    var aw=document.createElement("script"); aw.async=true; aw.src="https://www.googletagmanager.com/gtag/js?id=${adsId}"; document.head.appendChild(aw);
  }
  events.forEach(function (e) { window.addEventListener(e, loadTags, { capture: true, passive: true }); });
  function armIdle() {
    var later = function () {
      if ("requestIdleCallback" in window) requestIdleCallback(loadTags, { timeout: 3000 });
      else setTimeout(loadTags, 1500);
    };
    setTimeout(later, 4000);
  }
  window.addEventListener("load", armIdle);
  window.addEventListener("pagehide", loadTags);
})();
</script>
${popup}`
    : `<!-- GTM, Meta Pixel, Nexstar, and the Google tag load after window "load" only when the production cutover flag is set. Podium Webchat loads on its own and never auto-opens. -->`;

  if (slot === 'head-lptm') return headLptm;
  if (slot === 'head-omni') return headOmni;
  if (slot === 'body-start') return bodyStart;
  return bodyEnd;
}
