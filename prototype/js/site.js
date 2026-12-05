/* Behaviour shared by every page: cart store, cart drawer, header badge, mobile menu.
   Needs js/catalog.js first. */
(function () {
  var ZZ = (window.ZZ = window.ZZ || {});
  var cat = ZZ.catalog;
  var KEY = "zzz.cart.v1";
  var MAX_QTY = 10;
  var listeners = [];

  /* ---------- Cart store (localStorage) ---------- */
  function read() {
    try {
      var raw = JSON.parse(localStorage.getItem(KEY));
      return Array.isArray(raw) ? raw : [];
    } catch (e) {
      return [];
    }
  }
  var items = read();

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) { /* private mode: keep in memory */ }
    listeners.forEach(function (fn) { fn(items); });
  }
  function keyOf(i) { return [i.product, i.pack, i.mode, i.mode === "sub" ? i.freq : 0].join("|"); }
  function find(key) { return items.filter(function (i) { return keyOf(i) === key; })[0]; }
  function merge() {
    // After a mode switch two lines can collapse into one.
    var seen = {};
    items = items.filter(function (i) {
      var k = keyOf(i);
      if (seen[k]) { seen[k].qty = Math.min(MAX_QTY, seen[k].qty + i.qty); return false; }
      seen[k] = i;
      return true;
    });
  }

  ZZ.cart = {
    items: function () { return items.slice(); },
    key: keyOf,
    count: function () { return items.reduce(function (n, i) { return n + i.qty; }, 0); },
    add: function (item) {
      var line = { product: item.product || "cold-brew", pack: Number(item.pack), mode: item.mode || "once", freq: item.freq || 0, qty: item.qty || 1 };
      var existing = find(keyOf(line));
      if (existing) existing.qty = Math.min(MAX_QTY, existing.qty + line.qty);
      else items.push(line);
      save();
    },
    setQty: function (key, qty) {
      var line = find(key);
      if (line) { line.qty = Math.max(1, Math.min(MAX_QTY, qty)); save(); }
    },
    remove: function (key) {
      items = items.filter(function (i) { return keyOf(i) !== key; });
      save();
    },
    toSubscription: function (key) {
      var line = find(key);
      if (line) { line.mode = "sub"; merge(); save(); }
    },
    clear: function () { items = []; save(); },
    onChange: function (fn) { listeners.push(fn); },
    /** { subtotal, savings } for the cart (or a given list of lines); null where a price isn't set yet. */
    totals: function (list) {
      var subtotal = 0, savings = 0, known = true;
      (list || items).forEach(function (i) {
        var p = cat.unitPrice(i), once = cat.CONFIG.prices.once[i.pack];
        if (p == null || once == null) { known = false; return; }
        subtotal += p * i.qty;
        savings += (once - p) * i.qty;
      });
      return { subtotal: known ? subtotal : null, savings: known ? savings : null };
    }
  };

  // Keep several open tabs in step.
  window.addEventListener("storage", function (e) {
    if (e.key === KEY) { items = read(); listeners.forEach(function (fn) { fn(items); }); }
  });

  /* ---------- Header: badge + mobile menu ---------- */
  function renderBadge() {
    var n = ZZ.cart.count();
    document.querySelectorAll("[data-cart-count]").forEach(function (el) { el.textContent = n; });
    document.querySelectorAll("[data-open-cart][aria-label^='Cart']").forEach(function (el) {
      el.setAttribute("aria-label", "Cart, " + n + (n === 1 ? " item" : " items"));
    });
  }

  function initMenu() {
    var header = document.querySelector(".site-header");
    var btn = document.querySelector(".menu-btn");
    if (!header || !btn) return;
    btn.addEventListener("click", function () {
      var open = header.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open);
      btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
  }

  /* ---------- Cart drawer ---------- */
  var drawer, panel, lastFocus;
  var ARROW = '<svg class="icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  function buildDrawer() {
    drawer = document.createElement("div");
    drawer.className = "drawer";
    drawer.inert = true;
    drawer.innerHTML =
      '<div class="drawer__scrim" data-close-cart></div>' +
      '<aside class="drawer__panel" role="dialog" aria-modal="true" aria-labelledby="cart-title" tabindex="-1">' +
      '<div class="drawer__head"><h2 id="cart-title">Your cart <span data-cart-count>0</span></h2>' +
      '<button class="icon-btn" type="button" aria-label="Close cart" data-close-cart><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="drawer__content" style="display:contents"></div></aside>';
    document.body.appendChild(drawer);
    panel = drawer.querySelector(".drawer__panel");
    var content = drawer.querySelector(".drawer__content");

    drawer.addEventListener("click", function (e) {
      if (e.target.closest("[data-close-cart]")) return closeDrawer();
      var act = e.target.closest("[data-act]");
      if (!act) return;
      var key = act.getAttribute("data-key");
      var line = ZZ.cart.items().filter(function (i) { return keyOf(i) === key; })[0];
      var a = act.getAttribute("data-act");
      if (a === "dec" && line) ZZ.cart.setQty(key, line.qty - 1);
      if (a === "inc" && line) ZZ.cart.setQty(key, line.qty + 1);
      if (a === "remove") ZZ.cart.remove(key);
      if (a === "sub") ZZ.cart.toSubscription(key);
    });
    drawer.addEventListener("keydown", function (e) {
      if (e.key === "Escape") return closeDrawer();
      if (e.key !== "Tab") return;
      // Keep Tab inside the dialog.
      var f = panel.querySelectorAll("a[href], button:not([disabled])");
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    return content;
  }

  function lineHtml(i) {
    var p = cat.pack(i.pack), prod = cat.PRODUCTS[i.product] || cat.PRODUCTS["cold-brew"];
    var key = keyOf(i), sub = i.mode === "sub";
    var unit = cat.unitPrice(i);
    var price = cat.money(unit == null ? null : unit * i.qty);
    var mode = sub ? "Subscription · every " + cat.FREQS[i.freq] + " · save XX%" : "One-time purchase";
    return '<li class="line-item"><div class="line-item__main">' +
      '<img class="line-item__img" src="' + p.img + '" alt="" width="76" height="92">' +
      '<div class="line-item__info"><div class="line-item__top">' +
      '<a class="line-item__name" href="product.html">' + prod.name + '</a><span class="line-item__price">' + price + '</span></div>' +
      '<div class="line-item__meta">' + (i.pack === 1 ? "1 bottle" : "Pack of " + i.pack) + '</div>' +
      '<div class="line-item__mode' + (sub ? " is-sub" : "") + '">' + mode + '</div>' +
      '<div class="line-item__ctl"><div class="qty" role="group" aria-label="Quantity">' +
      '<button type="button" aria-label="Decrease quantity" data-act="dec" data-key="' + key + '">−</button>' +
      '<span class="qty__n">' + i.qty + '</span>' +
      '<button type="button" aria-label="Increase quantity" data-act="inc" data-key="' + key + '">+</button></div>' +
      '<button class="link-btn" type="button" data-act="remove" data-key="' + key + '">Remove</button></div></div></div>' +
      (sub ? "" : '<button class="switch" type="button" data-act="sub" data-key="' + key + '"><span>Subscribe instead and save XX% on this item</span><b>Switch</b></button>') +
      '</li>';
  }

  function renderDrawer() {
    if (!drawer) return;
    var content = drawer.querySelector(".drawer__content");
    var list = ZZ.cart.items();
    if (!list.length) {
      content.innerHTML = '<div class="drawer__empty"><div class="big">Nothing here yet.</div>' +
        '<p class="muted">Pick a pack of 1, 3 or 6. Subscribers save XX%.</p>' +
        '<a class="btn" href="shop.html">Shop Cold Brew</a></div>';
      return;
    }
    var t = ZZ.cart.totals();
    var hasSub = list.some(function (i) { return i.mode === "sub"; });
    var freeAt = cat.CONFIG.freeShippingAt;
    // With no threshold set the bar shows the design's placeholder progress.
    var pct = 64, away = "₹XXX";
    if (freeAt != null && t.subtotal != null) {
      pct = Math.min(100, Math.round((t.subtotal / freeAt) * 100));
      away = cat.money(Math.max(0, freeAt - t.subtotal));
    }
    content.innerHTML =
      '<div class="ship"><div>You are <b>' + away + '</b> away from free shipping.</div>' +
      '<div class="ship__bar" role="progressbar" aria-label="Progress to free shipping" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><div class="ship__fill" style="width:' + pct + '%"></div></div></div>' +
      '<ul class="lines">' + list.map(lineHtml).join("") + '</ul>' +
      '<div class="drawer__foot cream">' +
      '<div class="drawer__row"><span class="drawer__sub">Subtotal</span><span class="drawer__total">' + cat.money(t.subtotal) + '</span></div>' +
      (hasSub ? '<div class="drawer__row drawer__note"><span>Subscription savings</span><span>−' + cat.money(t.savings).replace("XXX", "XX") + '</span></div>' : "") +
      '<div class="drawer__note">Shipping and any discount code at checkout. [Tax note]</div>' +
      '<a class="btn btn--lg btn--block" href="checkout.html">Checkout ' + ARROW + '</a>' +
      '<a class="drawer__more" href="shop.html">Continue shopping</a></div>';
  }

  function openDrawer() {
    if (!drawer) return;
    lastFocus = document.activeElement;
    renderDrawer();
    drawer.inert = false;
    drawer.classList.add("is-open");
    document.body.classList.add("no-scroll");
    (panel.querySelector("[data-close-cart].icon-btn") || panel).focus();
  }
  function closeDrawer() {
    drawer.classList.remove("is-open");
    drawer.inert = true;
    document.body.classList.remove("no-scroll");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  ZZ.drawer = { open: openDrawer, close: closeDrawer };

  /* ---------- Forms with no backend yet (newsletter, notify me) ---------- */
  // Nothing receives these submissions. Say so instead of pretending, until an endpoint exists.
  function initPrototypeForms() {
    document.querySelectorAll("[data-prototype-form]").forEach(function (form) {
      var note = document.createElement("p");
      note.className = "form-note";
      note.setAttribute("role", "status");
      form.insertAdjacentElement("afterend", note);
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        note.textContent = "This sign-up is not connected yet, so nothing was sent.";
      });
    });
  }

  /* ---------- Boot ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    initPrototypeForms();
    buildDrawer();
    initMenu();
    renderBadge();
    ZZ.cart.onChange(function () {
      renderBadge();
      if (drawer.classList.contains("is-open")) renderDrawer();
    });
    document.addEventListener("click", function (e) {
      var t = e.target.closest("[data-open-cart]");
      if (t) { e.preventDefault(); openDrawer(); }
    });
  });
})();
