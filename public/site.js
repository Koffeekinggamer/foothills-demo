/* Foothills demo runtime. Vanilla JS, no framework, deferred. */
(function () {
  var html = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.dataLayer = window.dataLayer || [];

  /* 0. Open / closed status, computed in the showroom's time zone (America/New_York). */
  var HOURS = { 0: null, 1: [600, 1020], 2: [600, 1020], 3: [600, 1020], 4: [600, 1020], 5: [600, 1020], 6: [600, 1020] };
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  function nowET() {
    var p = {};
    new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23" })
      .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    var d = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
    return { day: d, min: (+p.hour % 24) * 60 + +p.minute };
  }
  function t(m) { var h = Math.floor(m / 60), mm = m % 60; return ((h + 11) % 12 + 1) + (mm ? ":" + String(mm).padStart(2, "0") : "") + (h < 12 ? " a.m." : " p.m."); }
  function status() {
    var n = nowET(), h = HOURS[n.day];
    if (h && n.min >= h[0] && n.min < h[1]) {
      var left = h[1] - n.min;
      return { open: true, text: left <= 60 ? "Open now · closes at " + t(h[1]) : "Open now · until " + t(h[1]) };
    }
    if (h && n.min < h[0]) return { open: false, text: "Closed · opens today at " + t(h[0]) };
    for (var i = 1; i <= 7; i++) {
      var d = (n.day + i) % 7;
      if (HOURS[d]) return { open: false, text: "Closed · opens " + (i === 1 ? "tomorrow" : DAYS[d]) + " at " + t(HOURS[d][0]) };
    }
  }
  function paintStatus() {
    var s = status(), today = nowET().day;
    document.querySelectorAll("[data-open-status]").forEach(function (el) {
      el.classList.toggle("is-open", s.open); el.classList.toggle("is-closed", !s.open);
      el.querySelector(".status__text").textContent = s.text;
    });
    document.querySelectorAll(".hours-table tr").forEach(function (tr) {
      var on = +tr.getAttribute("data-day") === today;
      tr.classList.toggle("is-today", on);
      if (on) tr.setAttribute("aria-current", "date"); else tr.removeAttribute("aria-current");
    });
  }
  paintStatus(); setInterval(paintStatus, 60000);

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

  /* 3. Tracking: one delegated listener -> dataLayer (GTM is inert in the demo, so nothing leaves the page). */
  document.addEventListener("click", function (ev) {
    var el = ev.target.closest("[data-track]");
    if (!el) return;
    window.dataLayer.push({
      event: el.getAttribute("data-track"),
      cta_location: el.getAttribute("data-cta-location") || "",
      store_location: el.getAttribute("data-store") || "landrum",
      link_url: el.href || "",
      product_handle: document.body.getAttribute("data-product") || ""
    });
  });

  var toastEl = document.querySelector(".toast"), toastT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg; toastEl.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.hidden = true; }, 4000);
  }

  /* 4. Podium: NEVER auto-open, including on phones. Below 1024px the bottom action
     bar's Text button is the only Text entry (the floating .podium-facade is hidden).
     The widget script is not on the page at load. A Text tap injects it only when the
     production build set data-podium-token. No auto-open / proactive campaign flag. */
  var PODIUM_TOKEN = html.getAttribute("data-podium-token") || "";
  function openPodium(src) {
    window.dataLayer.push({ event: "podium_open", cta_location: src || "" });
    if (!PODIUM_TOKEN) { toast("Text chat opens here on the live site. Nothing was loaded."); return; }
    if (window.PodiumWebChat && window.PodiumWebChat.open) { window.PodiumWebChat.open(); return; }
    if (document.getElementById("podium-widget")) return;
    var s = document.createElement("script");
    s.id = "podium-widget"; s.defer = true;
    s.src = "https://connect.podium.com/widget.js#API_TOKEN=" + encodeURIComponent(PODIUM_TOKEN);
    s.setAttribute("data-api-token", PODIUM_TOKEN);
    s.onload = function () {
      if (window.PodiumWebChat && window.PodiumWebChat.open) window.PodiumWebChat.open();
    };
    document.body.appendChild(s);
  }
  document.querySelectorAll("[data-podium]").forEach(function (b) {
    b.addEventListener("click", function (e) { e.preventDefault(); openPodium(b.getAttribute("data-cta-location")); });
  });

  /* 5. Click-to-load facades (map, booking calendar): no third-party iframe until asked. */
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

  /* 6. Forms post to /api/*. form_submit is pushed only after a 200.
     generate_lead is contact + product inquiry only (not reviews or the newsletter).
     Email goes out only when the Pages Function has RESEND_API_KEY. See CUTOVER.md. */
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
      function show(msg, ok) {
        if (!st) { toast(msg); return; }
        st.hidden = false;
        st.textContent = msg;
        st.classList.toggle("is-ok", !!ok);
        st.classList.toggle("is-error", !ok);
        st.focus && st.focus();
      }
      if (bad) { if (st) st.hidden = true; bad.focus(); return; }
      var data = {};
      new FormData(form).forEach(function (v, k) { if (typeof v === "string") data[k] = v; });
      var btn = form.querySelector("[type=submit]");
      if (btn) btn.disabled = true;
      var kind = form.getAttribute("data-form");
      fetch(form.action, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json", "X-Requested-With": "fetch" },
        body: JSON.stringify(data)
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (body) { return { res: res, body: body }; });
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
        }
        var okMsg = {
          email_signup: "You’re on the list. You can unsubscribe anytime.",
          contact_page: "Thank you. We received your message and will reply within one business day.",
          product_inquiry: "Thank you. A specialist will reply within one business day.",
          testimonial: "Thank you for the review. We read every one."
        };
        show(okMsg[kind] || "Thank you. We received it.", true);
        form.reset();
      }).catch(function () {
        show("We couldn’t send that. Please call (864) 457-2400.", false);
      }).then(function () { if (btn) btn.disabled = false; });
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
})();
