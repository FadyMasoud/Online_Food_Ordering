// ============================================================
// YumDash – Cart JS
// Handles: add, update, remove, clear + live sidebar rebuild
// ============================================================

document.addEventListener('DOMContentLoaded', function () {

  // ── Add to Cart buttons ─────────────────────────────────
  document.querySelectorAll('.add-to-cart-btn').forEach(attachAddBtn);

  function attachAddBtn(btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      const productId = parseInt(this.dataset.id);
      const qty       = parseInt(document.getElementById('qtyDisplay')?.textContent || '1');
      const original  = this.innerHTML;

      this.innerHTML  = '<span class="spinner-border spinner-border-sm"></span>';
      this.disabled   = true;
      const self      = this;

      fetch('/cart/add', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ product_id: productId, quantity: qty })
      })
      .then(r => r.json())
      .then(data => {
        if (data.success) {
          self.innerHTML = '<i class="fas fa-check me-1"></i>Added!';
          self.classList.replace('btn-primary', 'btn-success');
          setTimeout(() => {
            self.innerHTML = original;
            self.classList.replace('btn-success', 'btn-primary');
            self.disabled = false;
          }, 1500);

          updateBadge(data.cartCount);
          rebuildSidebar(data.cart, data.subtotal, data.delivery, data.total);
          showToast(`Added to cart!`, 'success');
        } else {
          showToast(data.message || 'Could not add item', 'danger');
          self.innerHTML = original;
          self.disabled  = false;
        }
      })
      .catch(() => {
        showToast('Network error', 'danger');
        self.innerHTML = original;
        self.disabled  = false;
      });
    });
  }

  // ── Qty ± buttons (delegated – works for sidebar & cart page) ──
  document.addEventListener('click', function (e) {
    const btn = e.target.closest('.qty-btn');
    if (!btn) return;

    const productId = parseInt(btn.dataset.id);
    const action    = btn.dataset.action;
    const parent    = btn.closest('.cart-item, .cart-row');
    const qtyEl     = parent?.querySelector('.qty-display, .qty-num');
    if (!qtyEl) return;

    let qty = parseInt(qtyEl.textContent);
    qty = action === 'plus' ? qty + 1 : Math.max(0, qty - 1);

    fetch('/cart/update', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ product_id: productId, quantity: qty })
    })
    .then(r => r.json())
    .then(data => {
      if (!data.success) return;
      updateBadge(data.cartCount);
      rebuildSidebar(data.cart, data.subtotal, data.delivery, data.total);

      // If on the /cart page, also update the row subtotal
      if (window.location.pathname === '/cart') {
        if (qty === 0) {
          parent?.remove();
        } else {
          qtyEl.textContent = qty;
          const priceEl = parent?.querySelector('[data-price]');
          const price   = priceEl ? parseFloat(priceEl.dataset.price) : 0;
          const subEl   = parent?.querySelector('.item-subtotal');
          if (subEl) subEl.textContent = (price * qty).toFixed(2);
        }
        updatePageTotals(data.subtotal, data.delivery, data.total);
        checkPageEmpty(data.cart);
      }
    });
  });

  // ── Remove item buttons (delegated) ─────────────────────
  document.addEventListener('click', function (e) {
    const btn = e.target.closest('.remove-item');
    if (!btn) return;
    const productId = parseInt(btn.dataset.id);

    fetch('/cart/remove', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ product_id: productId })
    })
    .then(r => r.json())
    .then(data => {
      if (!data.success) return;
      updateBadge(data.cartCount);
      rebuildSidebar(data.cart, data.subtotal, data.delivery, data.total);

      if (window.location.pathname === '/cart') {
        const parent = document.querySelector(`.cart-row[data-id="${productId}"]`);
        parent?.remove();
        updatePageTotals(data.subtotal, data.delivery, data.total);
        checkPageEmpty(data.cart);
      }
    });
  });

  // ── Clear cart button (both sidebar & cart page) ─────────
  document.addEventListener('click', function (e) {
    if (!e.target.closest('#clearCartBtn')) return;
    if (!confirm('Clear all items from your cart?')) return;

    fetch('/cart/clear', { method: 'POST' })
      .then(r => r.json())
      .then(data => {
        if (!data.success) return;
        updateBadge(0);
        rebuildSidebar([], '0.00', '0.00', '0.00');
        if (window.location.pathname === '/cart') location.reload();
      });
  });

  // ── Sidebar rebuild ──────────────────────────────────────
  function rebuildSidebar(cart, subtotal, delivery, total) {
    const list   = document.getElementById('cartItemsList');
    const footer = document.getElementById('cartFooter');
    if (!list) return;

    const lang = document.documentElement.lang || 'en';

    if (!cart || cart.length === 0) {
      list.innerHTML = `
        <div class="text-center py-5">
          <i class="fas fa-shopping-cart text-muted" style="font-size:3rem"></i>
          <p class="text-muted mt-3">Your cart is empty</p>
          <a href="/menu" class="btn btn-primary btn-sm" data-bs-dismiss="offcanvas">Browse Menu</a>
        </div>`;
      if (footer) footer.style.display = 'none';
      return;
    }

    list.innerHTML = cart.map(item => {
      const name  = lang === 'ar' ? (item.name_ar || item.name_en) : item.name_en;
      const price = parseFloat(item.price).toFixed(2);
      const img   = item.image || '/images/placeholder.svg';
      return `
        <div class="cart-item d-flex align-items-center gap-3 mb-3 p-2 rounded-3 bg-light"
             data-id="${item.product_id}">
          <img src="${img}" class="cart-item-img rounded-2" alt="${name}" />
          <div class="flex-grow-1">
            <div class="fw-semibold small">${name}</div>
            <div class="text-primary fw-bold">$${price}</div>
          </div>
          <div class="d-flex align-items-center gap-1">
            <button class="btn btn-sm btn-outline-secondary qty-btn"
                    data-action="minus" data-id="${item.product_id}">
              <i class="fas fa-minus" style="font-size:10px"></i>
            </button>
            <span class="qty-display mx-1 fw-bold">${item.quantity}</span>
            <button class="btn btn-sm btn-outline-secondary qty-btn"
                    data-action="plus" data-id="${item.product_id}">
              <i class="fas fa-plus" style="font-size:10px"></i>
            </button>
          </div>
          <button class="btn btn-sm btn-outline-danger remove-item"
                  data-id="${item.product_id}">
            <i class="fas fa-trash-alt" style="font-size:10px"></i>
          </button>
        </div>`;
    }).join('');

    // Update totals in footer
    if (footer) {
      footer.style.display = '';
      const subEl  = document.getElementById('sidebarSubtotal');
      const totEl  = document.getElementById('sidebarTotal');
      if (subEl) subEl.textContent = '$' + subtotal;
      if (totEl) totEl.textContent = '$' + total;
    }
  }

  // ── Cart page total update ───────────────────────────────
  function updatePageTotals(subtotal, delivery, total) {
    const s = document.getElementById('summarySubtotal');
    const t = document.getElementById('summaryTotal');
    if (s) s.textContent = '$' + subtotal;
    if (t) t.textContent = '$' + total;
  }

  function checkPageEmpty(cart) {
    if (!cart || cart.length === 0) {
      const wrap = document.querySelector('.col-lg-8');
      if (wrap) wrap.innerHTML = `
        <div class="text-center py-5">
          <i class="fas fa-shopping-cart text-muted" style="font-size:4rem"></i>
          <h4 class="text-muted mt-3">Your cart is empty</h4>
          <a href="/menu" class="btn btn-primary mt-3 px-5">Browse Menu</a>
        </div>`;
      const aside = document.querySelector('.col-lg-4');
      if (aside) aside.style.display = 'none';
    }
  }

  // ── Badge ────────────────────────────────────────────────
  function updateBadge(count) {
    document.querySelectorAll('.cart-badge').forEach(el => {
      el.textContent = count;
      el.style.display = count > 0 ? '' : 'none';
    });
    document.querySelectorAll('.mobile-cart-count').forEach(el => el.textContent = count);
    const bar = document.getElementById('mobileCartBar');
    if (bar) bar.style.display = count > 0 ? '' : 'none';
    document.dispatchEvent(new CustomEvent('cartUpdated', { detail: { count } }));
  }

  // ── Toast ────────────────────────────────────────────────
  function showToast(msg, type) {
    let wrap = document.getElementById('eb-toast-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'eb-toast-wrap';
      wrap.style.cssText = 'position:fixed;bottom:24px;right:24px;z-index:9999;display:flex;flex-direction:column;gap:8px';
      document.body.appendChild(wrap);
    }
    const el = document.createElement('div');
    el.className = `alert alert-${type} shadow border-0 rounded-3 py-2 px-3 small fw-semibold fade show`;
    el.style.minWidth = '200px';
    el.innerHTML = `<i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'} me-2"></i>${msg}`;
    wrap.appendChild(el);
    setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, 3000);
  }

  // Expose globally for inline onclick handlers (product detail page)
  window.addToCart = function (productId, qty = 1) {
    const btn = document.getElementById('addToCartBtn');
    if (btn) btn.click();
    else {
      fetch('/cart/add', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: productId, quantity: qty })
      }).then(r => r.json()).then(d => {
        if (d.success) {
          updateBadge(d.cartCount);
          rebuildSidebar(d.cart, d.subtotal, d.delivery, d.total);
          showToast('Added to cart!', 'success');
        }
      });
    }
  };

  // Re-attach add-to-cart for dynamically injected buttons (not needed on page init)
  window._showToast = showToast;
  window._updateBadge = updateBadge;
  window._rebuildSidebar = rebuildSidebar;
});
