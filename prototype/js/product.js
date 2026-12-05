/* Product page. Cold Brew by default; product.html?p=lite shows the Lite "coming soon" page. */
(function () {
  var cat = ZZ.catalog;
  var IMG = "assets/img/";

  var PAGES = {
    "cold-brew": {
      name: "Cold Brew", caff: "140", line: "Water, coffee. Unsweetened.", available: true, hasBlend: true,
      imgs: [
        { src: IMG + "single-bottle.jpg", alt: "One ZZZ Shot Cold Brew bottle, 60 ml" },
        { src: IMG + "droplets.jpg", alt: "A chilled bottle covered in condensation" },
        { src: IMG + "pack-3.jpg", alt: "Pack of three bottles" },
        { src: IMG + "pack-6.jpg", alt: "Pack of six bottles" },
        { src: IMG + "track-hero.jpg", alt: "The bottle at an indoor running track" }
      ],
      ingr: [["1", "Water"], ["2", "Coffee"]],
      claims: [["Z", "ero sugar"], ["Z", "ero preservatives"], ["Z", "ero dairy"], ["", "Vegan"]],
      nut: [
        ["Energy (kcal)", "15.6", "9.3", "0.5%"],
        ["Protein (g)", "0.8", "0.5", "–"],
        ["Carbohydrate (g)", "3.2", "1.9", "–"],
        ["of which Total Sugars (g)", "<0.1", "<0.1", "–", true],
        ["of which Added Sugars (g)", "0", "0", "0%", true],
        ["Total Fat (g)", "<0.1", "<0.1", "<0.1%"],
        ["Sodium (mg)", "[__]", "[__]", "[__]%"]
      ]
    },
    lite: {
      name: "Cold Brew Lite", caff: "80", line: "Sweetened with monk fruit.", available: false, hasBlend: false,
      imgs: [],
      ingr: [["", "[Ingredients]"]],
      claims: [["", "80 mg caffeine"], ["", "Monk fruit"], ["", "[Claim]"], ["", "[Claim]"]],
      nut: [
        ["Energy (kcal)", "[__]", "[__]", "[__]"],
        ["Carbohydrate (g)", "[__]", "[__]", "–"],
        ["of which Added Sugars (g)", "[__]", "[__]", "[__]", true]
      ]
    }
  };

  var key = new URLSearchParams(location.search).get("p");
  if (!PAGES[key]) key = "cold-brew";
  var p = PAGES[key];

  var state = { img: 0, pack: 3, mode: "sub", freq: 0, qty: 1, faq: 0 };
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  var FAQS = [
    ["How much caffeine is in one bottle?", p.caff + " mg, in one 60 ml bottle."],
    ["Can I mix it with milk or water?", "Yes. Drink it straight, or mix it with milk or water. How much you add depends on how strong you like it."],
    ["Does it need to be refrigerated?", "Yes. Keep it in the fridge, and put it there as soon as your order arrives."],
    ["How many can I have in a day?", "No more than 2 bottles in a day. It is not recommended for children, pregnant or lactating women or persons sensitive to caffeine."],
    ["How long does it last?", "[Shelf life unopened, and how long it keeps once opened.]"]
  ];

  /* ---------- Static-per-product content ---------- */
  function renderContent() {
    document.title = p.name + " · The ZZZ Shot";
    $("crumb-name").textContent = p.name;
    $("p-eyebrow").textContent = "60 ml · " + p.caff + " mg caffeine";
    $("p-name").textContent = p.name;
    $("p-line").textContent = p.line;

    $("claims").innerHTML = p.claims.map(function (c) {
      return "<li>" + (c[0] ? '<span class="skew-z">' + c[0] + "</span>" : "") + esc(c[1]) + "</li>";
    }).join("");

    $("ingr").innerHTML = p.ingr.map(function (g) {
      return '<div class="slab"><span class="slab__n">' + esc(g[0]) + '</span><span class="slab__t">' + esc(g[1]) + "</span></div>";
    }).join("");

    $("blend-side").innerHTML = p.hasBlend
      ? '<div class="blend blend--sm" role="img" aria-label="Blend: 70 percent Arabica from Chikmagalur, 30 percent Robusta from Coorg">' +
        '<div class="blend__a"><span class="blend__n">70%</span></div><div class="blend__r"><span class="blend__n">30%</span></div></div>' +
        '<dl class="dl"><dt>Arabica</dt><dd>70%, from Chikmagalur</dd><dt>Robusta</dt><dd>30%, from Coorg</dd>' +
        "<dt>Roast</dt><dd>Medium-dark</dd><dt>Brew</dt><dd>Steeped cold for 18 to 20 hours</dd></dl>"
      : '<p class="muted">[Lite blend, roast and brew details]</p>';

    $("nut-body").innerHTML = p.nut.map(function (r) {
      return "<tr><th scope=\"row\"" + (r[4] ? ' class="sub"' : "") + ">" + esc(r[0]) + "</th><td>" + esc(r[1]) + "</td><td>" + esc(r[2]) + "</td><td>" + esc(r[3]) + "</td></tr>";
    }).join("");

    // Lite isn't on sale: swap the buy controls for the notify form.
    $("buy-controls").hidden = !p.available;
    $("notify").hidden = p.available;
    $("bar-cta").textContent = p.available ? "Add to cart" : "Notify me";
  }

  function renderGallery() {
    var g = $("gallery");
    if (!p.imgs.length) {
      g.innerHTML = '<div class="gallery__ph">[' + esc(p.name) + " photos]</div>";
      return;
    }
    var cur = p.imgs[state.img];
    g.innerHTML =
      '<div class="gallery__main"><img src="' + cur.src + '" alt="' + esc(cur.alt) + '" fetchpriority="high"></div>' +
      '<div class="thumbs">' + p.imgs.map(function (im, i) {
        return '<button class="thumb" type="button" data-img="' + i + '" aria-label="Show photo ' + (i + 1) + ": " + esc(im.alt) + '" aria-pressed="' + (i === state.img) + '"><img src="' + im.src + '" alt="" loading="lazy"></button>';
      }).join("") + "</div>";
  }

  function renderFaq() {
    $("faq-list").innerHTML = FAQS.map(function (f, i) {
      var open = i === state.faq;
      return '<div class="faq__item"><h3><button class="faq__q" type="button" data-faq="' + i + '" aria-expanded="' + open + '" aria-controls="faq-a' + i + '">' +
        esc(f[0]) + '<span aria-hidden="true">' + (open ? "−" : "+") + "</span></button></h3>" +
        (open ? '<p class="faq__a" id="faq-a' + i + '">' + esc(f[1]) + "</p>" : "") + "</div>";
    }).join("");
  }

  /* ---------- Buy box ---------- */
  function renderBuy() {
    var pk = cat.pack(state.pack), sub = state.mode === "sub";
    document.querySelectorAll("#pack-picker [data-pack]").forEach(function (b) { b.setAttribute("aria-pressed", Number(b.dataset.pack) === state.pack); });
    document.querySelectorAll("#mode-picker [data-mode]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.mode === state.mode); });
    document.querySelectorAll("#freq-picker [data-freq]").forEach(function (b) { b.setAttribute("aria-pressed", Number(b.dataset.freq) === state.freq); });
    $("freq-picker").hidden = !sub;
    $("price-sub").hidden = !sub;
    $("qty").textContent = state.qty;
    $("add").textContent = sub ? "Subscribe · " + pk.label : "Add " + pk.label + " to cart";
    $("bar-label").textContent = p.available
      ? pk.label + (sub ? " · every " + cat.FREQS[state.freq] : " · one-time")
      : "Coming in [MONTH]";
  }

  function addToCart() {
    ZZ.cart.add({ product: key, pack: state.pack, mode: state.mode, freq: state.freq, qty: state.qty });
    ZZ.drawer.open();
  }

  /* ---------- Events ---------- */
  document.addEventListener("click", function (e) {
    var t;
    if ((t = e.target.closest("[data-pack]")) && t.closest("#pack-picker")) { state.pack = Number(t.dataset.pack); renderBuy(); }
    else if ((t = e.target.closest("[data-mode]"))) { state.mode = t.dataset.mode; renderBuy(); }
    else if ((t = e.target.closest("[data-freq]"))) { state.freq = Number(t.dataset.freq); renderBuy(); }
    else if ((t = e.target.closest("[data-img]"))) { state.img = Number(t.dataset.img); renderGallery(); var b = document.querySelector('[data-img="' + state.img + '"]'); if (b) b.focus(); }
    else if ((t = e.target.closest("[data-faq]"))) {
      var i = Number(t.dataset.faq);
      state.faq = state.faq === i ? -1 : i;
      renderFaq();
      var q = document.querySelector('[data-faq="' + i + '"]'); if (q) q.focus();
    }
  });
  $("qty-dec").addEventListener("click", function () { state.qty = Math.max(1, state.qty - 1); renderBuy(); });
  $("qty-inc").addEventListener("click", function () { state.qty = Math.min(10, state.qty + 1); renderBuy(); });
  $("add").addEventListener("click", addToCart);
  $("bar-cta").addEventListener("click", function () {
    if (p.available) addToCart();
    else { var f = $("pdp-notify"); f.scrollIntoView({ block: "center" }); f.focus(); }
  });

  renderContent();
  renderGallery();
  renderFaq();
  renderBuy();
})();
