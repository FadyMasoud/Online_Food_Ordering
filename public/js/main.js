// ============================================
// YumDash - Main JS
// ============================================

document.addEventListener('DOMContentLoaded', function () {

  // Auto-dismiss alerts after 5s
  document.querySelectorAll('.alert').forEach(alert => {
    setTimeout(() => {
      const bsAlert = bootstrap.Alert.getOrCreateInstance(alert);
      if (bsAlert) bsAlert.close();
    }, 5000);
  });

  // Navbar scroll effect
  const nav = document.getElementById('mainNav');
  if (nav) {
    window.addEventListener('scroll', () => {
      nav.classList.toggle('scrolled', window.scrollY > 50);
    });
  }

  // Mobile cart bar visibility
  const mobileBar = document.getElementById('mobileCartBar');
  if (mobileBar) {
    const cartCount = parseInt(document.querySelector('.cart-badge')?.textContent || '0');
    if (cartCount > 0) mobileBar.style.removeProperty('display');
    document.addEventListener('cartUpdated', function(e) {
      if (e.detail.count > 0) mobileBar.style.removeProperty('display');
      else mobileBar.style.display = 'none';
      const mcCount = mobileBar.querySelector('.mobile-cart-count');
      if (mcCount) mcCount.textContent = e.detail.count;
    });
  }

  // Persist checkout data to sessionStorage
  document.querySelectorAll('[id="addressInput"], [id="notesInput"]').forEach(input => {
    input.addEventListener('change', function() {
      const data = JSON.parse(sessionStorage.getItem('checkoutData') || '{}');
      data[this.id === 'addressInput' ? 'address' : 'notes'] = this.value;
      sessionStorage.setItem('checkoutData', JSON.stringify(data));
    });
  });

  // Active nav link highlighting
  const currentPath = window.location.pathname;
  document.querySelectorAll('#mainNav .nav-link').forEach(link => {
    if (link.getAttribute('href') === currentPath ||
        (currentPath.startsWith(link.getAttribute('href')) && link.getAttribute('href') !== '/')) {
      link.classList.add('active');
    }
  });

});

// Global function for add-to-cart (used from product pages)
function addToCart(productId, quantity = 1) {
  return fetch('/cart/add', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ product_id: productId, quantity })
  })
  .then(r => r.json())
  .then(data => {
    if (data.success) {
      updateCartBadge(data.cartCount);
      showToast('Added to cart!', 'success');
    } else {
      showToast(data.message || 'Error adding to cart', 'danger');
    }
    return data;
  })
  .catch(() => showToast('Network error', 'danger'));
}

function updateCartBadge(count) {
  document.querySelectorAll('.cart-badge').forEach(badge => {
    badge.textContent = count;
    badge.style.display = count > 0 ? '' : 'none';
  });
  document.dispatchEvent(new CustomEvent('cartUpdated', { detail: { count } }));
}

function showToast(message, type = 'success') {
  const existing = document.getElementById('eb-toast-container');
  if (!existing) {
    const container = document.createElement('div');
    container.id = 'eb-toast-container';
    container.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:9999;display:flex;flex-direction:column;gap:8px;';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `alert alert-${type} shadow-lg border-0 rounded-3 py-2 px-3 small fw-semibold fade show`;
  toast.style.cssText = 'min-width:200px;animation:slideIn .3s ease;';
  toast.innerHTML = `<i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'} me-2"></i>${message}`;
  document.getElementById('eb-toast-container').appendChild(toast);
  setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 300); }, 3000);
}

// Add CSS for toast animation
const toastStyle = document.createElement('style');
toastStyle.textContent = '@keyframes slideIn{from{transform:translateX(100%);opacity:0}to{transform:none;opacity:1}}';
document.head.appendChild(toastStyle);
