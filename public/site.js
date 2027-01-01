/* Foothills demo runtime. Vanilla JS, no framework, deferred. */
(function () {
  var html = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.dataLayer = window.dataLayer || [];

  /* 0. Open / closed status, holiday hours, and the Today row are painted by the store-hours clock in Base.astro. */

  /* 1. Header state + 2px scroll progress + gentle parallax */
  var header = document.querySelector(".header");
  var bar = document.querySelector(".scroll-progress span");
  var parallax = reduce ? [] : Array.prototype.slice.call(document.querySelectorAll("[data-parallax]"));
  var ticking = false;
  function onScroll() {
    var y = window.scrollY, h = document.documentElement.scrollHeight - window.innerHeight;
    if (header) header.classList.toggle("is-scrolled", y > 8);
    if (bar) bar.parentNode.style.setProperty("--p", h > 0 ? (y / h).toFixed(4) : 0);
    parallax.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      var c = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
      el.style.setProperty("--py", (c * -24).toFixed(1) + "px");
    });
    ticking = false;
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* 2. Reveal on scroll. Content is never hidden without JS. */
  if (!reduce && "IntersectionObserver" in window && !html.hasAttribute("data-static")) {
    html.classList.add("motion");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    document.querySelectorAll("[data-reveal]").forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight) el.classList.add("is-in"); else io.observe(el);
    });
  }

  /* 3. Tracking: one delegated listener -> dataLayer (GTM is inert in the demo, so nothing leaves the page).
     When the production Google tag defined window.fafTrackAds, the same click also sends
     one Ads conversion. It does not push the dataLayer event a second time. tel: links wait
     for event_callback, with a short timeout so the call is not blocked. */
  document.addEventListener("click", function (ev) {
    var el = ev.target.closest("[data-track]");
    if (!el) return;
    var trackEvent = el.getAttribute("data-track");
    window.dataLayer.push({
      event: trackEvent,
      cta_location: el.getAttribute("data-cta-location") || "",
      store_location: el.getAttribute("data-store") || "landrum",
      link_url: el.href || "",
      product_handle: document.body.getAttribute("data-product") || ""
    });
    if (typeof window.fafTrackAds === "function" && window.fafTrackAds(trackEvent, el.href || "")) ev.preventDefault();
  });

  var toastEl = document.querySelector(".toast"), toastT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg; toastEl.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.hidden = true; }, 4000);
  }

  /* 4. Podium Webchat loads only after a text tap, and stays closed until that tap.
     Our Text us button stays on the page. Podium's own bubble stays hidden.
     If the widget is blocked, fall back to the showroom sms: link. */
  var SMS_FALLBACK = html.getAttribute("data-sms") || "sms:+18644572400";
  var podiumToken = html.getAttribute("data-podium-token") || "";
  function hidePodiumBubble() {
    document.querySelectorAll("#podium-bubble, iframe#podium-bubble, #podium-prompt").forEach(function (el) {
      el.style.setProperty("display", "none", "important");
      el.style.setProperty("visibility", "hidden", "important");
      el.setAttribute("aria-hidden", "true");
    });
  }
  function loadPodium(onError) {
    if (!podiumToken) { if (onError) onError(); return; }
    if (document.getElementById("podium-widget")) return;
    var s = document.createElement("script");
    s.id = "podium-widget";
    s.defer = true;
    s.setAttribute("data-api-token", podiumToken);
    s.src = "https://connect.podium.com/widget.js#API_TOKEN=" + podiumToken;
    s.onerror = function () { if (onError) onError(); };
    document.body.appendChild(s);
  }
  function podiumOpened() {
    hidePodiumBubble();
    try {
      if (window.PodiumWebChat && typeof window.PodiumWebChat.open === "function") {
        window.PodiumWebChat.open();
        return true;
      }
    } catch (_) {}
    return false;
  }
  if (window.MutationObserver) {
    var podiumWatch = new MutationObserver(hidePodiumBubble);
    podiumWatch.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(function () { podiumWatch.disconnect(); }, 45000);
  }
  function openPodium(src, fallback) {
    window.dataLayer.push({ event: "podium_open", cta_location: src || "" });
    var gaveUp = false;
    var timer;
    function fail() {
      if (gaveUp) return;
      gaveUp = true;
      clearInterval(timer);
      if (fallback) window.location.href = fallback;
    }
    loadPodium(fail);
    if (gaveUp || podiumOpened()) return;
    var waited = 0;
    timer = setInterval(function () {
      waited += 200;
      hidePodiumBubble();
      if (podiumOpened()) { clearInterval(timer); return; }
      if (waited >= 8000) fail();
    }, 200);
  }
  document.querySelectorAll("[data-podium]").forEach(function (b) {
    b.addEventListener("click", function (e) {
      e.preventDefault();
      var href = b.getAttribute("href") || b.getAttribute("data-sms") || SMS_FALLBACK;
      if (href.indexOf("sms:") !== 0) href = SMS_FALLBACK;
      openPodium(b.getAttribute("data-cta-location"), href);
    });
  });

  /* 5. Click-to-load map facades: no third-party map until asked. */
  document.querySelectorAll("[data-facade]").forEach(function (box) {
    var btn = box.querySelector("button");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var f = document.createElement("iframe");
      f.src = box.getAttribute("data-src"); f.title = box.getAttribute("data-title") || "";
      f.setAttribute("allow", "fullscreen");
      box.classList.add("is-loaded");
      box.innerHTML = ""; box.appendChild(f); f.focus();
    });
  });

  /* 5a. Booking calendars are in the page already. Drop the loading line once the frame is ready. */
  document.querySelectorAll("[data-cal]").forEach(function (box) {
    var frame = box.querySelector("iframe");
    var facade = box.querySelector(".cal-facade") || box;
    if (!frame) return;
    function done() { facade.classList.add("is-loaded"); }
    frame.addEventListener("load", done);
    try {
      if (frame.getAttribute("src") && frame.contentDocument && frame.contentDocument.readyState === "complete" && frame.contentDocument.URL !== "about:blank") done();
    } catch (_) {}
  });

  /* 5b. Booking flow on /pages/book: step 1 category, step 2 person, then that person's calendar. */
  var flow = document.querySelector("[data-book-flow]");
  if (flow) {
    var current = "category";
    function personCategory(slug) {
      var btn = flow.querySelector("[data-pick-person='" + slug + "']");
      if (!btn) return "furniture";
      var panel = btn.closest("[data-step]");
      var step = panel && panel.getAttribute("data-step") || "";
      return step.indexOf("people-") === 0 ? step.slice(7) : "furniture";
    }
    function stepFromHash(h) {
      var key = (h || "").replace(/^#/, "");
      if (key && flow.querySelector('[data-step="cal-' + key + '"]')) return "cal-" + key;
      if (key && flow.querySelector('[data-step="people-' + key + '"]')) return "people-" + key;
      return "category";
    }
    function hashForStep(name) {
      if (name.indexOf("cal-") === 0) return "#" + name.slice(4);
      if (name.indexOf("people-") === 0) return "#" + name.slice(7);
      return "";
    }
    function show(name, push) {
      current = name;
      if (push) {
        try { history.pushState({ bookStep: name }, "", location.pathname + location.search + hashForStep(name)); } catch (_) {}
      }
      flow.querySelectorAll("[data-step]").forEach(function (el) {
        el.classList.toggle("is-active", el.getAttribute("data-step") === name);
      });
      var active = flow.querySelector("[data-step].is-active");
      // Google's embedded schedule lays itself out for the frame width at load.
      // A frame that loaded while its step was hidden (display: none) stays
      // squeezed, so reload it the first time the step is shown.
      if (active) {
        var cal = active.querySelector("[data-cal] iframe");
        if (cal && cal.getAttribute("src") && !cal.hasAttribute("data-shown")) {
          cal.setAttribute("data-shown", "");
          cal.src = cal.getAttribute("src");
        }
      }
      if (active && current !== "category") {
        var h = active.querySelector("h2, h3");
        if (h) h.setAttribute("tabindex", "-1"), h.focus({ preventScroll: true });
        active.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      }
    }
    flow.setAttribute("data-ready", "");
    var initial = stepFromHash(location.hash);
    show(initial, false);
    try { history.replaceState({ bookStep: initial }, "", location.href); } catch (_) {}
    window.addEventListener("popstate", function (e) {
      var next = (e.state && e.state.bookStep) || stepFromHash(location.hash);
      show(next, false);
    });
    flow.querySelectorAll("[data-choose]").forEach(function (b) {
      b.addEventListener("click", function () { show("people-" + b.getAttribute("data-choose"), true); });
    });
    flow.querySelectorAll("[data-pick-person]").forEach(function (b) {
      b.addEventListener("click", function () { show("cal-" + b.getAttribute("data-pick-person"), true); });
    });
    flow.querySelectorAll("[data-book-back]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (current.indexOf("cal-") === 0) show("people-" + personCategory(current.slice(4)), true);
        else show("category", true);
      });
    });
  }

  /* 5b. Optional review photo: drag-and-drop or browse, images only, 5 MB. */
  var PHOTO_OK = /^image\/(jpeg|png|webp|heic|heif)$/i;
  var PHOTO_EXT = /\.(jpe?g|png|webp|heic|heif)$/i;
  var PHOTO_MAX = 5 * 1024 * 1024;
  function photoProblem(file) {
    if (!file || !file.size) return "";
    var type = (file.type || "").toLowerCase();
    var named = PHOTO_EXT.test(file.name || "");
    if (!(PHOTO_OK.test(type) || (!type && named) || (type === "application/octet-stream" && named))) return "Please choose a JPEG, PNG, WebP, or HEIC image.";
    if (file.size > PHOTO_MAX) return "That photo is too large. Please choose an image under 5 MB.";
    return "";
  }
  function photoSize(n) {
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return (n / 1024).toFixed(n < 10240 ? 1 : 0) + " KB";
    return (n / (1024 * 1024)).toFixed(1) + " MB";
  }
  document.querySelectorAll("[data-dropzone]").forEach(function (zone) {
    var input = zone.querySelector("input[type=file]");
    var idle = zone.querySelector(".dropzone__idle");
    var picked = zone.querySelector(".dropzone__picked");
    var thumb = zone.querySelector(".dropzone__thumb");
    var nameEl = zone.querySelector(".dropzone__name");
    var sizeEl = zone.querySelector(".dropzone__size");
    var err = document.getElementById(input.getAttribute("aria-describedby").split(/\s+/).pop());
    var previewUrl = "";
    var dragDepth = 0;
    function showError(msg) {
      zone.classList.toggle("is-invalid", !!msg);
      zone.setAttribute("data-invalid", msg ? "true" : "false");
      input.setAttribute("aria-invalid", msg ? "true" : "false");
      if (err) { err.hidden = !msg; err.textContent = msg || ""; }
    }
    function revoke() { if (previewUrl) { URL.revokeObjectURL(previewUrl); previewUrl = ""; } }
    function clearPreview() {
      revoke();
      zone.classList.remove("has-file");
      if (idle) idle.hidden = false;
      if (picked) picked.hidden = true;
      if (thumb) { thumb.removeAttribute("src"); thumb.hidden = false; }
    }
    function showPreview(file) {
      clearPreview();
      zone.classList.add("has-file");
      if (idle) idle.hidden = true;
      if (picked) picked.hidden = false;
      if (nameEl) nameEl.textContent = file.name || "Photo";
      if (sizeEl) sizeEl.textContent = photoSize(file.size);
      if (thumb && file.type && file.type.indexOf("image/") === 0 && file.type !== "image/heic" && file.type !== "image/heif") {
        previewUrl = URL.createObjectURL(file);
        thumb.src = previewUrl;
        thumb.onerror = function () { thumb.hidden = true; };
      } else if (thumb) thumb.hidden = true;
      showError("");
    }
    function take(file) {
      var msg = photoProblem(file);
      if (msg) {
        input.value = "";
        clearPreview();
        showError(msg);
        return;
      }
      var dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
      showPreview(file);
    }
    input.addEventListener("change", function () {
      var file = input.files && input.files[0];
      if (!file) { clearPreview(); showError(""); return; }
      var msg = photoProblem(file);
      if (msg) { input.value = ""; clearPreview(); showError(msg); return; }
      showPreview(file);
    });
    zone.addEventListener("dragenter", function (e) { e.preventDefault(); dragDepth++; zone.classList.add("is-drag"); });
    zone.addEventListener("dragover", function (e) { e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = "copy"; });
    zone.addEventListener("dragleave", function () { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) zone.classList.remove("is-drag"); });
    zone.addEventListener("drop", function (e) {
      e.preventDefault();
      dragDepth = 0;
      zone.classList.remove("is-drag");
      var file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) take(file);
    });
    var clearBtn = zone.querySelector("[data-dropzone-clear]");
    if (clearBtn) clearBtn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      input.value = "";
      clearPreview();
      showError("");
    });
    var form = zone.closest("form");
    if (form) form.addEventListener("reset", function () { clearPreview(); showError(""); });
  });

  /* 6. Forms post to /api/*. form_submit is pushed only after a 200.
     generate_lead is contact + product inquiry only (not reviews or the newsletter).
     Email goes out only when the Pages Function has RESEND_API_KEY. See CUTOVER.md.
     A review photo is sent as multipart; other forms stay JSON.
     Turnstile renders only when a build has a sitekey. The token is single use, so reset after each attempt. */
  window.fafTurnstileReady = function () {
    if (!window.turnstile) return;
    document.querySelectorAll("[data-turnstile]").forEach(function (el) {
      if (el.getAttribute("data-widget-id")) return;
      if (el.closest("[data-viz-render-turnstile]")) return;
      var sitekey = el.getAttribute("data-sitekey");
      if (!sitekey) return;
      var size = el.getAttribute("data-size") || "flexible";
      if (size === "flexible" && el.getBoundingClientRect().width < 300) size = "compact";
      var opts = { sitekey: sitekey, size: size };
      var action = el.getAttribute("data-action");
      var theme = el.getAttribute("data-theme");
      var appearance = el.getAttribute("data-appearance");
      if (action) opts.action = action;
      if (theme) opts.theme = theme;
      if (appearance) opts.appearance = appearance;
      var id = window.turnstile.render(el, opts);
      if (id) el.setAttribute("data-widget-id", String(id));
    });
  };
  function resetTurnstile(form) {
    var el = form.querySelector("[data-turnstile]");
    var id = el && el.getAttribute("data-widget-id");
    if (id && window.turnstile) window.turnstile.reset(id);
  }
  document.querySelectorAll("form[data-form]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var bad = null;
      form.querySelectorAll("[required]").forEach(function (inp) {
        var ok = inp.value.trim() !== "" && (inp.type !== "email" || /.+@.+\..+/.test(inp.value));
        inp.setAttribute("aria-invalid", ok ? "false" : "true");
        var err = document.getElementById(inp.getAttribute("aria-describedby") || "_");
        if (err) err.hidden = ok;
        if (!ok && !bad) bad = inp;
      });
      var st = form.querySelector(".form__status");
      var thanks = form.querySelector("[data-review-thanks]");
      if (thanks) thanks.hidden = true;
      function show(msg, ok) {
        if (!st) { toast(msg); return; }
        st.hidden = false;
        st.textContent = msg;
        st.classList.toggle("is-ok", !!ok);
        st.classList.toggle("is-error", !ok);
        st.focus && st.focus();
      }
      var zone = form.querySelector("[data-dropzone]");
      if (zone && zone.getAttribute("data-invalid") === "true") {
        if (st) st.hidden = true;
        var photo = zone.querySelector("input[type=file]");
        photo && photo.focus();
        return;
      }
      if (bad) { if (st) st.hidden = true; bad.focus(); return; }
      var fd = new FormData(form);
      var data = {};
      var hasFile = false;
      fd.forEach(function (v, k) {
        if (typeof v === "string") data[k] = v;
        else if (v && v.size) hasFile = true;
      });
      var btn = form.querySelector("[type=submit]");
      if (btn) btn.disabled = true;
      var kind = form.getAttribute("data-form");
      var headers = { "Accept": "application/json", "X-Requested-With": "fetch" };
      var body;
      if (hasFile) body = fd;
      else { headers["Content-Type"] = "application/json"; body = JSON.stringify(data); }
      fetch(form.action, { method: "POST", headers: headers, body: body }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (payload) { return { res: res, body: payload }; });
      }).then(function (out) {
        if (!out.res.ok || !out.body.ok) {
          show(out.body.error || "We couldn’t send that. Please call (864) 457-2400.", false);
          return;
        }
        var payload = {
          event: "form_submit",
          form_id: form.id || "",
          form_name: kind || "",
          product_handle: (data.product_handle || document.body.getAttribute("data-product") || "")
        };
        window.dataLayer.push(payload);
        if (kind === "contact_page" || kind === "product_inquiry") {
          window.dataLayer.push({ event: "generate_lead", form_id: payload.form_id, form_name: kind, product_handle: payload.product_handle });
          if (typeof window.fafTrackAds === "function") window.fafTrackAds("generate_lead", "");
        }
        var okMsg = {
          email_signup: "You’re on the list. You can unsubscribe anytime.",
          contact_page: "Thank you. We received your message and will reply within one business day.",
          product_inquiry: "Thank you. A specialist will reply within one business day.",
          testimonial: "Thank you for the review. We read every one."
        };
        show(okMsg[kind] || "Thank you. We received it.", true);
        form.reset();
        if (thanks) thanks.hidden = false;
      }).catch(function () {
        show("We couldn’t send that. Please call (864) 457-2400.", false);
      }).then(function () {
        resetTurnstile(form);
        if (btn) btn.disabled = false;
      });
    });
  });

  /* 7. "Request info on this piece": jump to the short form and focus it. */
  document.querySelectorAll("[data-request-info]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      var target = document.getElementById("request");
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      var first = target.querySelector("input:not([type=hidden])");
      setTimeout(function () { first && first.focus({ preventScroll: true }); }, reduce ? 0 : 450);
    });
  });

  /* 8. Product gallery thumbs */
  var main = document.querySelector(".gallery__main");
  document.querySelectorAll(".gallery__thumbs button").forEach(function (b, i, all) {
    b.addEventListener("click", function () {
      var tpl = document.getElementById("gallery-" + i);
      if (!tpl || !main) return;
      main.innerHTML = tpl.innerHTML;
      main.classList.toggle("is-room", b.hasAttribute("data-room"));
      all.forEach(function (x) { x.removeAttribute("aria-current"); }); b.setAttribute("aria-current", "true");
    });
  });

  /* 9. Mobile menu */
  var menuBtn = document.querySelector(".header__menu"), sheet = document.getElementById("menu");
  document.querySelectorAll("[data-menu-toggle]").forEach(function (tg) {
    tg.addEventListener("click", function () {
      var open = !sheet.hidden;
      menuBtn.setAttribute("aria-expanded", String(!open)); sheet.hidden = open;
      document.body.style.overflow = open ? "" : "hidden";
      if (!open) sheet.querySelector("a,button").focus(); else menuBtn.focus();
    });
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && sheet && !sheet.hidden) sheet.querySelector("[data-menu-toggle]").click(); });

  /* Desktop Shop menu: button disclosure. Hover may open after a short delay. */
  (function () {
    var item = document.querySelector("[data-shop]");
    if (!item) return;
    var btn = item.querySelector("[data-shop-toggle]");
    var panel = document.getElementById("shop-menu");
    if (!btn || !panel) return;
    var openTimer = 0, closeTimer = 0;
    var desktop = window.matchMedia("(min-width: 1024px)");
    var hoverOk = window.matchMedia("(hover: hover) and (pointer: fine)");
    function isOpen() { return btn.getAttribute("aria-expanded") === "true"; }
    function setOpen(open) {
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      item.classList.toggle("is-open", open);
    }
    function clearTimers() {
      if (openTimer) { window.clearTimeout(openTimer); openTimer = 0; }
      if (closeTimer) { window.clearTimeout(closeTimer); closeTimer = 0; }
    }
    function openMenu(focusFirst) {
      clearTimers();
      setOpen(true);
      if (focusFirst) {
        var first = panel.querySelector("a");
        if (first) first.focus();
      }
    }
    function closeMenu(restoreFocus) {
      clearTimers();
      setOpen(false);
      if (restoreFocus) btn.focus();
    }
    btn.addEventListener("click", function () {
      if (isOpen()) closeMenu(false); else openMenu(false);
    });
    btn.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); openMenu(true); }
      else if (e.key === "Escape" && isOpen()) { e.preventDefault(); closeMenu(true); }
    });
    item.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && isOpen()) { e.preventDefault(); closeMenu(true); }
    });
    item.addEventListener("mouseenter", function () {
      if (!desktop.matches || !hoverOk.matches) return;
      clearTimers();
      openTimer = window.setTimeout(function () { openMenu(false); }, 160);
    });
    item.addEventListener("mouseleave", function () {
      if (!desktop.matches || !hoverOk.matches) return;
      clearTimers();
      closeTimer = window.setTimeout(function () {
        if (!panel.contains(document.activeElement)) closeMenu(false);
      }, 180);
    });
    item.addEventListener("focusout", function (e) {
      if (!isOpen()) return;
      var next = e.relatedTarget;
      if (next && item.contains(next)) return;
      window.setTimeout(function () {
        if (!item.contains(document.activeElement)) closeMenu(false);
      }, 0);
    });
    document.addEventListener("click", function (e) {
      if (!isOpen()) return;
      if (!item.contains(e.target)) closeMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && isOpen()) { e.preventDefault(); closeMenu(true); }
    });
  })();

  /* 10. Header search: rotate showroom terms until the field is focused or filled. */
  document.querySelectorAll("[data-header-search]").forEach(function (root) {
    var input = root.querySelector("[data-header-search-input]");
    var hint = root.querySelector("[data-header-search-hint]");
    var item = root.querySelector("[data-header-search-hint-item]");
    var hints = String((root.querySelector("[data-header-search-hints]") || {}).getAttribute("data-header-search-hints") || "").split("|").filter(Boolean);
    if (!input || !item || !hints.length) return;
    var i = 0;
    var timer = null;
    var swapTimer = 0;
    function show(index) {
      item.classList.remove("is-leaving");
      item.classList.add("is-active");
      item.textContent = hints[index] || hints[0];
    }
    function swap(index) {
      item.classList.remove("is-active");
      item.classList.add("is-leaving");
      if (swapTimer) window.clearTimeout(swapTimer);
      swapTimer = window.setTimeout(function () {
        item.textContent = hints[index] || hints[0];
        item.classList.remove("is-leaving");
        item.classList.add("is-active");
      }, 180);
    }
    function busy() {
      return Boolean(input.value && input.value.trim()) || document.activeElement === input;
    }
    function stop() {
      if (timer) window.clearInterval(timer);
      timer = null;
    }
    function hideHints() {
      root.classList.add("is-typing");
      if (hint) hint.hidden = true;
      item.classList.remove("is-active");
    }
    function showHints() {
      root.classList.remove("is-typing");
      if (hint) hint.hidden = false;
      show(i);
    }
    function tick() {
      if (busy()) { stop(); hideHints(); return; }
      i = (i + 1) % hints.length;
      swap(i);
    }
    function start() {
      stop();
      if (reduce || busy()) return;
      timer = window.setInterval(tick, 2600);
    }
    function sync() {
      if (reduce || busy()) { hideHints(); stop(); }
      else { showHints(); start(); }
    }
    if (reduce) {
      hideHints();
      return;
    }
    input.addEventListener("focus", sync);
    input.addEventListener("blur", sync);
    input.addEventListener("input", sync);
    root.addEventListener("click", function (e) {
      if (!e.target.closest(".header-search__submit")) input.focus();
    });
    show(0);
    start();
  });
})();
