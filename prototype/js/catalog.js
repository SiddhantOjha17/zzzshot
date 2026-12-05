/* Product catalogue and pricing, shared by every page.
   Prices are null until they are decided: anything null renders as the
   design's "₹XXX" placeholder, and totals only add up once every price is set. */
(function () {
  var IMG = "assets/img/";

  var PACKS = [
    { n: 1, unit: "Bottle", label: "1 bottle", img: IMG + "single-bottle.jpg", alt: "One ZZZ Shot Cold Brew bottle" },
    { n: 3, unit: "Pack", label: "pack of 3", img: IMG + "pack-3.jpg", alt: "Three ZZZ Shot Cold Brew bottles" },
    { n: 6, unit: "Pack", label: "pack of 6", img: IMG + "pack-6.jpg", alt: "Six ZZZ Shot Cold Brew bottles" }
  ];

  var PRODUCTS = {
    "cold-brew": { id: "cold-brew", name: "Cold Brew", available: true },
    lite: { id: "lite", name: "Cold Brew Lite", available: false }
  };

  // Delivery intervals for subscriptions (placeholders until decided).
  var FREQS = ["X weeks", "Y weeks", "Z weeks"];

  var CONFIG = {
    // Price per pack size, one-time and subscribed. null = not set yet.
    prices: {
      once: { 1: null, 3: null, 6: null },
      sub: { 1: null, 3: null, 6: null }
    },
    freeShippingAt: null
  };

  function pack(n) {
    for (var i = 0; i < PACKS.length; i++) if (PACKS[i].n === Number(n)) return PACKS[i];
    return PACKS[1];
  }

  /** "₹1,200" for a number, the design's "₹XXX" placeholder otherwise. */
  function money(n) {
    if (n == null || isNaN(n)) return "₹XXX";
    return "₹" + Number(n).toLocaleString("en-IN");
  }

  function unitPrice(item) {
    var table = CONFIG.prices[item.mode === "sub" ? "sub" : "once"];
    return table[item.pack];
  }

  window.ZZ = window.ZZ || {};
  window.ZZ.catalog = { PACKS: PACKS, PRODUCTS: PRODUCTS, FREQS: FREQS, CONFIG: CONFIG, pack: pack, money: money, unitPrice: unitPrice };
})();
