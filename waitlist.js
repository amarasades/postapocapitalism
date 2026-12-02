// The waitlist. One setting: the Formspree form ID.
//   formspree.io → sign in → your form → the endpoint is https://formspree.io/f/XXXXXXXX → put XXXXXXXX below.
// While it's empty, every waitlist button, link and form on the site stays hidden (nothing half-working goes live).
// Sign-ups land in the Formspree dashboard (and in your inbox, one email per sign-up). The form's own text is below.
const FORMSPREE_ID = "";

(() => {
  if (!FORMSPREE_ID) return;
  const URL_ = "https://formspree.io/f/" + FORMSPREE_ID;
  const PRODUCTS = [["sc3ne", "Sc3ne"], ["r3mesher", "R3mesher"], ["cad3t", "Cad3t"], ["3ngine", "3ngine"], ["touch-d3ck", "Touch D3ck"]];
  const SOON = { "3ngine": 1, "touch-d3ck": 1 };   // not in beta yet: their lede says "coming soon" instead
  const NAME = Object.fromEntries(PRODUCTS);

  document.documentElement.classList.add("wl-on");
  document.querySelectorAll("[data-wl]").forEach(e => { e.hidden = false; });
  document.querySelectorAll("[data-wl-off]").forEach(e => { e.hidden = true; });

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let n = 0;

  document.querySelectorAll("[data-wl-form]").forEach(host => {
    const id = "wl" + (++n);
    // which products start ticked: the page's own (data-product), or ?p=sc3ne,cad3t on /waitlist/
    const q = new URLSearchParams(location.search).get("p");
    const pre = (host.dataset.product || q || "").split(",").map(s => s.trim()).filter(s => NAME[s]);
    const lede = host.dataset.product
      ? `${NAME[host.dataset.product]} ${SOON[host.dataset.product] ? "is coming soon" : "is in beta"}. Leave your email and we'll write once, when you can download it.`
      : "Leave your email and we'll write once, when the ones you pick can be downloaded.";
    host.innerHTML = `
      <form class="wl glass" novalidate>
        <p class="wl-lede">${esc(lede)}</p>
        <div class="wl-row">
          <label class="hud" for="${id}-e">Email</label>
          <input id="${id}-e" name="email" type="email" autocomplete="email" inputmode="email" required placeholder="you@studio.com">
          <button type="submit">Join the waitlist</button>
        </div>
        <fieldset class="wl-pick">
          <legend class="hud">Tell me about</legend>
          ${PRODUCTS.map(([v, l]) => `<label><input type="checkbox" name="products" value="${l}"${pre.includes(v) ? " checked" : ""}><span>${l}</span></label>`).join("")}
        </fieldset>
        <label class="wl-use"><span class="hud">What would you use it for? <i>Optional</i></span>
          <input name="use" maxlength="240" autocomplete="off" placeholder="e.g. a small label, 3D for our webshop"></label>
        <input class="hp" type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true">
        <p class="wl-note">One email when it's ready, nothing else. Your address is kept by Formspree, our form provider, only for this.</p>
        <p class="wl-msg" role="status" aria-live="polite"></p>
      </form>`;
    const form = host.querySelector("form"), email = form.email, msg = form.querySelector(".wl-msg"), btn = form.querySelector("button");
    const say = (t, bad) => { msg.textContent = t; msg.classList.toggle("bad", !!bad); };

    form.addEventListener("submit", async ev => {
      ev.preventDefault();
      if (form._gotcha.value) return;                                   // a bot filled the hidden field
      if (!email.value.trim() || !email.checkValidity()) { say("That email address doesn't look right.", true); email.focus(); return; }
      const picked = [...form.querySelectorAll('input[name="products"]:checked')].map(c => c.value);
      if (!picked.length) { say("Pick at least one.", true); return; }
      btn.disabled = true; say("Sending…");
      const body = { email: email.value.trim(), products: picked.join(", "), use: form.use.value.trim(),
        page: location.pathname, _subject: "Waitlist: " + picked.join(", ") };
      try {
        const r = await fetch(URL_, { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" }, body: JSON.stringify(body) });
        if (r.ok) {
          form.innerHTML = `<p class="wl-done"><b>You're on the list.</b> We'll email ${esc(body.email)} when ${esc(picked.join(", ").replace(/, ([^,]*)$/, " and $1"))} can be downloaded.</p>`;
          return;
        }
        const j = await r.json().catch(() => ({}));
        say((j.errors || []).map(e => e.message).join(" ") || "That didn't go through. Try again in a minute.", true);
      } catch (e) {
        // the network or the browser refused the background request: send it as a normal form post instead
        form.action = URL_; form.method = "POST";
        HTMLFormElement.prototype.submit.call(form);
        return;
      }
      btn.disabled = false;
    });
  });
})();
