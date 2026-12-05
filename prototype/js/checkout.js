/* Checkout: mobile number -> address -> payment -> order placed.
   Front-end only. OTP and payment are not connected to any provider yet:
   the marked TODOs are where the real calls go. */
(function () {
  var cat = ZZ.catalog;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  var PAYS = [
    { id: "upi", title: "UPI", sub: "Google Pay, PhonePe, Paytm or any UPI app", detail: "You will approve the payment in your UPI app. On a computer, scan the QR code with your phone.", label: "UPI" },
    { id: "card", title: "Credit or debit card", sub: "Visa, Mastercard, RuPay", detail: "You enter your card details on the [payment gateway] page.", label: "Card" },
    { id: "nb", title: "Netbanking", sub: "All major banks", detail: "You choose your bank on the next screen.", label: "Netbanking" },
    { id: "cod", title: "Cash on delivery", sub: "Pay when it arrives · ₹XX fee", detail: "Keep ₹XXX ready in cash. The ₹XX COD fee is added to your total.", label: "Cash on delivery" }
  ];

  var state = { step: 1, otpSent: false, phone: "", pay: "upi", type: "Home", address: null, order: null };

  /* ---------- Steps ---------- */
  function setStep(n, focus) {
    state.step = n;
    [1, 2, 3].forEach(function (i) {
      var sec = $("step-" + i);
      var s = n > i ? "done" : n === i ? "current" : "upcoming";
      sec.dataset.state = s;
      sec.querySelector(".co-step__badge").textContent = s === "done" ? "✓" : i;
      var change = sec.querySelector("[data-goto]");
      if (change) change.hidden = s !== "done";
      var form = $("form-" + i);
      form.hidden = s !== "current";
      var sum = $("s" + i + "-sum");
      if (sum) sum.hidden = s !== "done";
    });
    $("s1-sum").textContent = "+91 " + state.phone + " · verified";
    if (state.address) {
      var a = state.address;
      $("s2-sum").textContent = [a.name, a.flat, a.area, a.city + " " + a.pin].join(", ") + " · " + state.type;
    }
    if (focus) {
      var first = $("form-" + n).querySelector("input, select");
      if (first && !(n === 1 && state.otpSent)) first.focus();
    }
  }

  document.addEventListener("click", function (e) {
    var g = e.target.closest("[data-goto]");
    if (g) setStep(Number(g.dataset.goto), true);
  });

  /* Step 1 */
  var otpBox = $("otp");
  function phoneOk() { return /^[6-9]\d{9}$/.test($("ck-phone").value.trim()); }
  function err1(msg) { var el = $("err-1"); el.hidden = !msg; el.textContent = msg || ""; }

  $("send-otp").addEventListener("click", function () {
    if (!phoneOk()) { err1("Enter a 10-digit Indian mobile number."); $("ck-phone").focus(); return; }
    err1("");
    state.phone = $("ck-phone").value.trim();
    // TODO: request an OTP for state.phone from the SMS provider.
    state.otpSent = true;
    $("send-otp").hidden = true;
    $("otp-block").hidden = false;
    $("otp-legend").textContent = "Enter the 6-digit code sent to +91 " + state.phone;
    otpBox.querySelector("input").focus();
  });
  $("change-number").addEventListener("click", function () {
    state.otpSent = false;
    $("send-otp").hidden = false;
    $("otp-block").hidden = true;
    otpBox.querySelectorAll("input").forEach(function (i) { i.value = ""; });
    $("ck-phone").focus();
  });
  otpBox.addEventListener("input", function (e) {
    var el = e.target;
    el.value = el.value.replace(/\D/g, "").slice(-1);
    var next = el.nextElementSibling;
    if (el.value && next) next.focus();
  });
  otpBox.addEventListener("keydown", function (e) {
    var prev = e.target.previousElementSibling;
    if (e.key === "Backspace" && !e.target.value && prev) prev.focus();
  });
  otpBox.addEventListener("paste", function (e) {
    var digits = (e.clipboardData.getData("text") || "").replace(/\D/g, "").slice(0, 6);
    if (!digits) return;
    e.preventDefault();
    otpBox.querySelectorAll("input").forEach(function (i, n) { i.value = digits[n] || ""; });
  });
  $("form-1").addEventListener("submit", function (e) {
    e.preventDefault();
    if (!state.otpSent) { $("send-otp").click(); return; }
    var code = Array.prototype.map.call(otpBox.querySelectorAll("input"), function (i) { return i.value; }).join("");
    if (code.length !== 6) { err1("Enter the 6-digit code."); return; }
    // TODO: verify `code` with the SMS provider before moving on.
    err1("");
    setStep(2, true);
  });

  /* Step 2 */
  $("ad-pin").addEventListener("input", function (e) {
    e.target.value = e.target.value.replace(/\D/g, "");
    var ok = e.target.value.length === 6;
    $("pin-note").hidden = !ok;
    $("pin-val").textContent = e.target.value;
  });
  $("addr-type").addEventListener("click", function (e) {
    var b = e.target.closest("[data-type]");
    if (!b) return;
    state.type = b.dataset.type;
    this.querySelectorAll("[data-type]").forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
  });
  $("gst-toggle").addEventListener("click", function () {
    var open = this.getAttribute("aria-expanded") !== "true";
    this.setAttribute("aria-expanded", open);
    this.firstChild.textContent = open ? "−" : "+";
    $("gst-fields").hidden = !open;
  });
  $("form-2").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = this.elements;
    state.address = { name: f.name.value.trim(), pin: f.pin.value, flat: f.flat.value.trim(), area: f.area.value.trim(), city: f.city.value.trim() };
    setStep(3, true);
  });

  /* Step 3 */
  function renderPays() {
    $("pay-options").innerHTML = '<legend class="sr-only">Payment method</legend>' + PAYS.map(function (p) {
      var on = p.id === state.pay;
      return '<div class="pay-opt' + (on ? " is-on" : "") + '"><label><input type="radio" name="pay" value="' + p.id + '"' + (on ? " checked" : "") + '>' +
        '<span class="pay-opt__radio"></span><span class="pay-opt__t"><b>' + p.title + "</b><small>" + p.sub + "</small></span></label>" +
        (on ? '<p class="pay-opt__detail">' + p.detail + "</p>" : "") + "</div>";
    }).join("");
    var cod = state.pay === "cod";
    $("pay-cta").textContent = cod ? "Place order · ₹XXX" : "Pay ₹XXX";
    $("t-cod-l").hidden = $("t-cod").hidden = !cod;
  }
  $("pay-options").addEventListener("change", function (e) {
    state.pay = e.target.value;
    renderPays();
    var again = $("pay-options").querySelector("input:checked");
    if (again) again.focus();
  });
  $("form-3").addEventListener("submit", function (e) {
    e.preventDefault();
    // TODO: create the order and take payment through the gateway; only continue once it succeeds.
    state.order = { items: ZZ.cart.items(), pay: PAYS.filter(function (p) { return p.id === state.pay; })[0] };
    ZZ.cart.clear();
    showDone();
  });

  /* ---------- Done / empty ---------- */
  function showDone() {
    var o = state.order;
    $("steps").hidden = true;
    $("done").hidden = false;
    $("done-phone").textContent = "+91 " + state.phone;
    $("done-pay").textContent = o.pay.label;
    var subs = o.items.filter(function (i) { return i.mode === "sub"; });
    $("done-sub-row").hidden = $("done-sub-note").hidden = !subs.length;
    $("done-sub").textContent = subs.map(function (i) { return (i.pack === 1 ? "1 bottle" : "Pack of " + i.pack) + ", every " + cat.FREQS[i.freq]; }).join("; ");
    renderSummary();
    $("done").scrollIntoView({ block: "start" });
    $("done").querySelector("h1").tabIndex = -1;
    $("done").querySelector("h1").focus();
  }

  /* ---------- Order summary ---------- */
  function renderSummary() {
    var items = state.order ? state.order.items : ZZ.cart.items();
    if (!items.length) { $("co-sum").hidden = true; return; }
    $("co-sum").hidden = false;
    $("sum-items").innerHTML = items.map(function (i) {
      var p = cat.pack(i.pack), sub = i.mode === "sub", u = cat.unitPrice(i);
      return '<li><img src="' + p.img + '" alt="" width="56" height="64"><div><b>Cold Brew · ' + (i.pack === 1 ? "1 bottle" : "Pack of " + i.pack) + "</b>" +
        "<small>" + (sub ? "Every " + esc(cat.FREQS[i.freq]) : "One-time") + " · Qty " + i.qty + '</small></div><span class="p">' + cat.money(u == null ? null : u * i.qty) + "</span></li>";
    }).join("");
    var hasSub = items.some(function (i) { return i.mode === "sub"; });
    $("t-save-l").hidden = $("t-save").hidden = !hasSub;
    var totals = ZZ.cart.totals(items);
    $("t-sub").textContent = cat.money(totals.subtotal);
    $("t-save").textContent = "−" + cat.money(totals.savings).replace("XXX", "XX");
    document.querySelectorAll(".sum-total").forEach(function (el) { el.textContent = cat.money(totals.subtotal); });
  }
  $("sum-toggle").addEventListener("click", function () {
    var open = !$("co-sum").classList.contains("is-open");
    $("co-sum").classList.toggle("is-open", open);
    this.setAttribute("aria-expanded", open);
    $("sum-toggle-label").textContent = open ? "Hide order summary" : "Show order summary";
  });

  /* ---------- Boot ---------- */
  function boot() {
    if (state.order) return;
    var has = ZZ.cart.items().length > 0;
    $("steps").hidden = !has;
    $("empty").hidden = has;
    renderSummary();
  }
  ZZ.cart.onChange(boot);
  renderPays();
  setStep(1);
  boot();
})();
