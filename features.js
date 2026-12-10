(() => {
  "use strict";
  const cfg = window.SHAYEB_CONFIG || {};
  const CART = "shayeb_cart_v1";
  const WISH = "shayeb_wishlist_v1";
  const read = key => { try { const value = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(value) ? value : []; } catch { return []; } };
  const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const products = () => window.ShayebStore?.products || [];
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const money = value => window.ShayebStore?.money ? window.ShayebStore.money(value) : `${Number(value || 0).toLocaleString("ar-EG")} ${cfg.currency || "جنيه"}`;
  const wa = message => `https://wa.me/${cfg.whatsapp || "201141579941"}?text=${encodeURIComponent(message)}`;

  function counts() {
    const cart = read(CART), wish = read(WISH);
    const cartCount = document.querySelector("#cartCount");
    const wishCount = document.querySelector("#wishCount");
    if (cartCount) cartCount.textContent = cart.reduce((sum, item) => sum + Math.max(1, Number(item.qty) || 1), 0);
    if (wishCount) wishCount.textContent = wish.length;
    document.querySelectorAll("[data-wish]").forEach(button => {
      const active = wish.includes(String(button.dataset.wish));
      button.classList.toggle("is-wished", active);
      button.textContent = active ? "♥" : "♡";
      button.setAttribute("aria-pressed", String(active));
    });
  }

  function renderCart() {
    const panel = document.querySelector("#cartPanel");
    if (!panel) return;
    const cart = read(CART);
    if (!cart.length) {
      panel.className = "empty-state";
      panel.textContent = "السلة فاضية حاليًا. ابدأ بإضافة المنتجات اللي عجبتك.";
      return;
    }
    const all = products();
    const rows = cart.map(item => {
      const product = all.find(p => String(p.id) === String(item.id));
      if (!product) return "";
      const qty = Math.max(1, Number(item.qty) || 1);
      return `<div class="cart-row"><div class="cart-row-info"><b>${esc(product.name)}</b><small>${money(product.offerPrice || product.price || 0)}</small></div><div class="cart-qty"><button type="button" data-qty="-1" data-id="${esc(product.id)}" aria-label="تقليل الكمية">−</button><b>${qty}</b><button type="button" data-qty="1" data-id="${esc(product.id)}" aria-label="زيادة الكمية">+</button></div><button type="button" class="cart-remove" data-remove-cart="${esc(product.id)}">حذف</button></div>`;
    }).filter(Boolean);
    if (!rows.length) {
      panel.className = "empty-state";
      panel.textContent = "المنتجات الموجودة في السلة لم تعد متاحة.";
      return;
    }
    const message = "طلب من الشايب ستور:\n" + cart.map(item => {
      const p = all.find(x => String(x.id) === String(item.id));
      return p ? `${p.name} × ${Math.max(1, Number(item.qty) || 1)} — ${money(p.offerPrice || p.price || 0)}` : "";
    }).filter(Boolean).join("\n");
    panel.className = "cart-list";
    panel.innerHTML = `${rows.join("")}<div class="cart-footer"><a class="btn primary" target="_blank" rel="noopener" href="${wa(message)}">إتمام الطلب عبر واتساب</a><button type="button" class="clear-cart" data-clear-cart>إفراغ السلة</button></div>`;
  }

  function renderWishlist() {
    const panel = document.querySelector("#wishlistProducts");
    if (!panel) return;
    const ids = read(WISH);
    const saved = products().filter(p => ids.includes(String(p.id)));
    if (!saved.length) {
      panel.innerHTML = '<div class="empty-state">لسه مفيش منتجات في المفضلة. اضغط ♡ على أي منتج عجبك.</div>';
      return;
    }
    panel.innerHTML = saved.map(p => window.ShayebStore?.card ? window.ShayebStore.card(p) : "").join("");
  }

  function refresh() { counts(); renderCart(); renderWishlist(); }

  document.addEventListener("click", event => {
    const add = event.target.closest("[data-add]");
    if (add) {
      const id = String(add.dataset.add), cart = read(CART), found = cart.find(item => String(item.id) === id);
      if (found) found.qty = Math.min(99, (Number(found.qty) || 1) + 1); else cart.push({ id, qty: 1 });
      write(CART, cart); refresh();
      const old = add.textContent; add.textContent = "اتضافت للسلة ✓"; setTimeout(() => { if (add.isConnected) add.textContent = old; }, 1100);
      return;
    }
    const wish = event.target.closest("[data-wish]");
    if (wish) {
      const id = String(wish.dataset.wish), saved = read(WISH), index = saved.indexOf(id);
      if (index >= 0) saved.splice(index, 1); else saved.push(id);
      write(WISH, saved); refresh();
      return;
    }
    const quantity = event.target.closest("[data-qty]");
    if (quantity) {
      const id = String(quantity.dataset.id), cart = read(CART), item = cart.find(x => String(x.id) === id);
      if (item) { item.qty = Math.min(99, Math.max(1, (Number(item.qty) || 1) + Number(quantity.dataset.qty))); write(CART, cart); refresh(); }
      return;
    }
    const remove = event.target.closest("[data-remove-cart]");
    if (remove) { write(CART, read(CART).filter(x => String(x.id) !== String(remove.dataset.removeCart))); refresh(); return; }
    if (event.target.closest("[data-clear-cart]")) { write(CART, []); refresh(); }
  });

  window.addEventListener("shayeb:products-loaded", refresh);
  window.addEventListener("storage", event => { if ([CART, WISH].includes(event.key)) refresh(); });
  document.addEventListener("DOMContentLoaded", refresh);
  window.ShayebFeatures = { refresh, cartKey: CART, wishlistKey: WISH };
})();
