/* See It in My Space: room photo, table picker, preview, and lead gate. */
(function () {
  var root = document.querySelector("[data-visualizer]");
  if (!root) return;

  var catalog = [];
  try { catalog = JSON.parse((root.querySelector("[data-viz-catalog]") || {}).textContent || "[]"); } catch (e) { catalog = []; }
  var byHandle = {};
  catalog.forEach(function (row) { byHandle[row.handle] = row; });

  var base = root.getAttribute("data-base") || "/";
  if (base.slice(-1) !== "/") base += "/";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var photo = null;
  var selected = catalog[0] || null;
  var previewClean = "";
  var previewMime = "image/jpeg";
  var abort = null;

  var fileInput = root.querySelector("#viz-photo");
  var drop = root.querySelector("[data-viz-drop]");
  var idle = root.querySelector("[data-viz-idle]");
  var thumb = root.querySelector("[data-viz-thumb]");
  var thumbImg = root.querySelector("[data-viz-thumb-img]");
  var photoError = root.querySelector("[data-viz-photo-error]");
  var titleEl = root.querySelector("[data-viz-title]");
  var linkEl = root.querySelector("[data-viz-product-link]");
  var selectedImg = root.querySelector("[data-viz-selected] img");
  var noteEl = root.querySelector("#viz-note");
  var generateBtn = root.querySelector("[data-viz-generate]");
  var cancelBtn = root.querySelector("[data-viz-cancel]");
  var statusEl = root.querySelector("[data-viz-status]");
  var progressEl = root.querySelector("[data-viz-progress]");
  var previewWrap = root.querySelector("[data-viz-preview]");
  var beforeImg = root.querySelector("[data-viz-before]");
  var canvas = root.querySelector("[data-viz-canvas]");
  var toggleBtn = root.querySelector("[data-viz-toggle]");
  var compare = root.querySelector("[data-viz-compare]");
  var leadCard = root.querySelector("[data-viz-lead]");
  var leadForm = root.querySelector("[data-viz-lead-form]");
  var leadStatus = root.querySelector("[data-viz-lead-status]");
  var unlock = root.querySelector("[data-viz-unlock]");
  var cleanImg = root.querySelector("[data-viz-clean]");
  var download = root.querySelector("[data-viz-download]");

  function asset(path) {
    return base + String(path || "").replace(/^\//, "");
  }

  function setStatus(msg, isError) {
    if (!statusEl) return;
    statusEl.hidden = !msg;
    statusEl.textContent = msg || "";
    statusEl.classList.toggle("is-error", !!isError);
  }

  function setStep(n) {
    root.querySelectorAll("[data-step]").forEach(function (el) {
      el.classList.toggle("is-current", el.getAttribute("data-step") === String(n));
    });
  }

  function currentFinish() {
    var picked = root.querySelector('input[name="finish"]:checked');
    return picked ? picked.value : "natural-walnut";
  }

  function turnstileToken(scope) {
    var field = (scope || root).querySelector("[name='cf-turnstile-response']");
    return field ? field.value : "";
  }

  function resetTurnstile(scope) {
    var el = (scope || root).querySelector("[data-turnstile]");
    var id = el && el.getAttribute("data-widget-id");
    if (id && window.turnstile) window.turnstile.reset(id);
  }

  function honeypotValue(scope) {
    var field = (scope || root).querySelector("[name='company_website']");
    return field ? field.value : "";
  }

  function showPhotoError(msg) {
    if (!photoError) return;
    photoError.hidden = !msg;
    photoError.textContent = msg || "";
  }

  function selectTable(handle) {
    var row = byHandle[handle];
    if (!row) return;
    selected = row;
    if (titleEl) titleEl.textContent = row.title;
    if (linkEl) linkEl.href = row.href;
    if (selectedImg) {
      var src = asset(row.image);
      selectedImg.src = src;
      selectedImg.alt = row.alt || row.title;
      selectedImg.width = row.width;
      selectedImg.height = row.height;
      if (row.thumb && row.width > 480) {
        var stem = String(row.image || "").replace(/\.webp$/i, "");
        selectedImg.srcset = asset(stem + "-480.webp") + " 480w, " + src + " " + row.width + "w";
        selectedImg.sizes = "160px";
      } else {
        selectedImg.removeAttribute("srcset");
        selectedImg.removeAttribute("sizes");
      }
    }
    root.querySelectorAll("[data-handle]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-handle") === handle ? "true" : "false");
    });
  }

  function compress(file) {
    return new Promise(function (resolve, reject) {
      var type = String(file.type || "").toLowerCase();
      if (["image/jpeg", "image/png", "image/webp"].indexOf(type) === -1) {
        reject(new Error("type"));
        return;
      }
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth;
        var h = img.naturalHeight;
        var longest = Math.max(w, h);
        var scale = longest > 1280 ? 1280 / longest : 1;
        var canvasEl = document.createElement("canvas");
        canvasEl.width = Math.max(1, Math.round(w * scale));
        canvasEl.height = Math.max(1, Math.round(h * scale));
        var ctx = canvasEl.getContext("2d");
        ctx.drawImage(img, 0, 0, canvasEl.width, canvasEl.height);
        canvasEl.toBlob(function (blob) {
          URL.revokeObjectURL(url);
          if (!blob) { reject(new Error("blob")); return; }
          resolve(blob);
        }, "image/jpeg", 0.85);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error("read"));
      };
      img.src = url;
    });
  }

  function blobToDataUrl(blob) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || "")); };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = src;
    });
  }

  function drawWatermark(img) {
    var w = img.naturalWidth;
    var h = img.naturalHeight;
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-Math.PI / 7);
    ctx.fillStyle = "rgba(250, 248, 244, 0.34)";
    ctx.font = "600 " + Math.max(22, Math.round(w / 18)) + "px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Foothills Amish Furniture", 0, 0);
    ctx.restore();
    ctx.fillStyle = "rgba(31, 29, 26, 0.55)";
    ctx.font = "500 " + Math.max(12, Math.round(w / 48)) + "px Inter, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("Foothills Amish Furniture", w - 16, h - 16);
  }

  async function takeFile(file) {
    showPhotoError("");
    try {
      var blob = await compress(file);
      var dataUrl = await blobToDataUrl(blob);
      photo = { blob: blob, dataUrl: dataUrl, type: "image/jpeg" };
      thumbImg.src = dataUrl;
      thumb.hidden = false;
      idle.hidden = true;
      drop.classList.add("has-file");
      setStep(2);
    } catch (err) {
      photo = null;
      showPhotoError("Add a JPEG, PNG, or WebP photo of your room.");
    }
  }

  if (fileInput) {
    fileInput.addEventListener("change", function () {
      if (fileInput.files && fileInput.files[0]) takeFile(fileInput.files[0]);
    });
  }
  if (drop) {
    ["dragenter", "dragover"].forEach(function (name) {
      drop.addEventListener(name, function (e) { e.preventDefault(); drop.classList.add("is-drag"); });
    });
    ["dragleave", "drop"].forEach(function (name) {
      drop.addEventListener(name, function (e) { e.preventDefault(); drop.classList.remove("is-drag"); });
    });
    drop.addEventListener("drop", function (e) {
      var file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) takeFile(file);
    });
  }
  var changeBtn = root.querySelector("[data-viz-change]");
  if (changeBtn) {
    changeBtn.addEventListener("click", function () {
      photo = null;
      thumb.hidden = true;
      idle.hidden = false;
      drop.classList.remove("has-file");
      if (fileInput) fileInput.value = "";
      setStep(1);
    });
  }

  root.querySelectorAll("[data-handle]").forEach(function (btn) {
    btn.addEventListener("click", function () { selectTable(btn.getAttribute("data-handle")); });
  });

  var params = new URLSearchParams(window.location.search);
  var wanted = (params.get("product") || "").toLowerCase();
  if (wanted && byHandle[wanted]) selectTable(wanted);
  else if (selected) selectTable(selected.handle);

  function setBusy(busy) {
    if (generateBtn) generateBtn.disabled = busy;
    if (cancelBtn) cancelBtn.hidden = !busy;
    if (progressEl) progressEl.hidden = !busy;
    root.classList.toggle("is-busy", busy);
  }

  if (cancelBtn) {
    cancelBtn.addEventListener("click", function () {
      if (abort) abort.abort();
    });
  }

  if (generateBtn) {
    generateBtn.addEventListener("click", async function () {
      if (!photo) {
        showPhotoError("Add a JPEG, PNG, or WebP photo of your room.");
        setStep(1);
        fileInput && fileInput.focus();
        return;
      }
      if (!selected) {
        setStatus("Choose a dining table from the Foothills collection.", true);
        return;
      }
      abort = new AbortController();
      setBusy(true);
      setStatus("Generating your room preview. This usually takes 15 to 20 seconds.");
      try {
        var res = await fetch(root.getAttribute("data-visualize"), {
          method: "POST",
          headers: { Accept: "application/json", "Content-Type": "application/json", "X-Requested-With": "fetch" },
          body: JSON.stringify({
            handle: selected.handle,
            finish: currentFinish(),
            note: noteEl ? noteEl.value : "",
            image: photo.dataUrl,
            imageType: photo.type,
            company_website: honeypotValue(root.querySelector("[data-step='2']")),
            "cf-turnstile-response": turnstileToken(root.querySelector("[data-step='2']"))
          }),
          signal: abort.signal
        });
        var payload = await res.json().catch(function () { return {}; });
        if (!res.ok || !payload.ok) {
          setStatus(payload.error || "We could not generate that preview. Please try again, or call (864) 457-2400.", true);
          return;
        }
        previewMime = payload.mime || "image/jpeg";
        previewClean = "data:" + previewMime + ";base64," + payload.image;
        var rendered = await loadImage(previewClean);
        drawWatermark(rendered);
        if (beforeImg) beforeImg.src = photo.dataUrl;
        previewWrap.hidden = false;
        leadCard.hidden = false;
        unlock.hidden = true;
        setStep(3);
        setStatus("Your preview is ready. Share your details to unlock the full resolution photo.");
        previewWrap.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      } catch (err) {
        if (err && err.name === "AbortError") setStatus("Preview cancelled. You can generate it again when you are ready.");
        else setStatus("We could not generate that preview. Please try again, or call (864) 457-2400.", true);
      } finally {
        setBusy(false);
        resetTurnstile(root.querySelector("[data-step='2']"));
        abort = null;
      }
    });
  }

  if (toggleBtn && compare) {
    toggleBtn.addEventListener("click", function () {
      var on = compare.classList.toggle("is-split");
      toggleBtn.setAttribute("aria-pressed", on ? "true" : "false");
      toggleBtn.textContent = on ? "Show preview only" : "Show before and after";
    });
  }

  if (download) {
    download.addEventListener("click", function () {
      if (!previewClean) return;
      var a = document.createElement("a");
      a.href = previewClean;
      a.download = "foothills-room-preview.jpg";
      document.body.appendChild(a);
      a.click();
      a.remove();
    });
  }

  if (leadForm) {
    leadForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!previewClean || !photo || !selected) return;
      var name = leadForm.querySelector("#viz-name");
      var email = leadForm.querySelector("#viz-email");
      var bad = null;
      [name, email].forEach(function (inp) {
        var ok = inp.value.trim() !== "" && (inp.type !== "email" || /.+@.+\..+/.test(inp.value));
        inp.setAttribute("aria-invalid", ok ? "false" : "true");
        var err = document.getElementById(inp.getAttribute("aria-describedby") || "_");
        if (err) err.hidden = ok;
        if (!ok && !bad) bad = inp;
      });
      if (bad) { bad.focus(); return; }
      var btn = leadForm.querySelector("[type=submit]");
      if (btn) btn.disabled = true;
      if (leadStatus) { leadStatus.hidden = true; }
      try {
        var previewBlob = await (await fetch(previewClean)).blob();
        var previewData = await blobToDataUrl(previewBlob);
        var phone = leadForm.querySelector("#viz-phone");
        var opt = leadForm.querySelector("[name=omnisend]");
        var hp = leadForm.querySelector("[name=company_website]");
        var res = await fetch(root.getAttribute("data-lead"), {
          method: "POST",
          headers: { Accept: "application/json", "Content-Type": "application/json", "X-Requested-With": "fetch" },
          body: JSON.stringify({
            name: name.value,
            email: email.value,
            phone: phone ? phone.value : "",
            omnisend: !!(opt && opt.checked),
            company_website: hp ? hp.value : "",
            "cf-turnstile-response": turnstileToken(leadForm),
            handle: selected.handle,
            finish: currentFinish(),
            note: noteEl ? noteEl.value : "",
            roomImage: photo.dataUrl,
            previewImage: previewData
          })
        });
        var payload = await res.json().catch(function () { return {}; });
        if (!res.ok || !payload.ok) {
          if (leadStatus) {
            leadStatus.hidden = false;
            leadStatus.textContent = payload.error || "We could not send that. Please call (864) 457-2400.";
            leadStatus.classList.add("is-error");
          }
          return;
        }
        cleanImg.src = previewClean;
        unlock.hidden = false;
        leadCard.hidden = true;
        if (leadStatus) leadStatus.hidden = true;
      } catch (err) {
        if (leadStatus) {
          leadStatus.hidden = false;
          leadStatus.textContent = "We could not send that. Please call (864) 457-2400.";
          leadStatus.classList.add("is-error");
        }
      } finally {
        if (btn) btn.disabled = false;
        resetTurnstile(leadForm);
      }
    });
  }
})();
