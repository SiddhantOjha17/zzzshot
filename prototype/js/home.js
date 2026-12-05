/* Home: pack picker in the shop section. */
(function () {
  var cat = ZZ.catalog;
  var picker = document.getElementById("pack-picker");
  var img = document.getElementById("pack-img");
  var add = document.getElementById("pack-add");
  var current = 3;

  function select(n) {
    current = n;
    var p = cat.pack(n);
    picker.querySelectorAll("[data-pack]").forEach(function (b) {
      b.setAttribute("aria-pressed", Number(b.dataset.pack) === n);
    });
    img.src = p.img;
    img.alt = p.alt;
    add.textContent = "Add " + p.label + " to cart";
  }

  picker.addEventListener("click", function (e) {
    var b = e.target.closest("[data-pack]");
    if (b) select(Number(b.dataset.pack));
  });

  add.addEventListener("click", function () {
    ZZ.cart.add({ product: "cold-brew", pack: current, mode: "once" });
    ZZ.drawer.open();
  });
})();
