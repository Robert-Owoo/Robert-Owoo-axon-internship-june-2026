// Simple shopping cart implementation
const products = [
    { id: 1, name: 'T-shirt', price: 12.99, description: 'Soft everyday cotton tee.', image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=80' },
    { id: 2, name: 'Sneakers', price: 49.99, description: 'Comfortable shoes for daily wear.', image: 'https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8OHx8c25lYWtlcnN8ZW58MHx8MHx8fDA%3D' },
    { id: 3, name: 'Hat', price: 9.0, description: 'Simple cap with a clean fit.', image: 'https://images.unsplash.com/photo-1521369909029-2afed882baee?auto=format&fit=crop&w=600&q=80' },
    { id: 4, name: 'Socks', price: 4.5, description: 'Cozy socks for any outfit.', image: 'https://images.unsplash.com/photo-1586350977771-b3b0abd50c82?auto=format&fit=crop&w=600&q=80' },
    { id: 5, name: 'Jeans', price: 29.99, description: 'Classic denim with a relaxed look.', image: 'https://images.unsplash.com/photo-1604176354204-9268737828e4?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTl8fHBhbnRzfGVufDB8fDB8fHww' },
];

let cart = [];
let discount = null; // {type: 'percent'|'flat', value: number}
let shipping = 0;
const cartStorageKey = 'robbies-shop-cart';

function $(id) {
    return document.getElementById(id);
}

function getProduct(id) {
    return products.find(p => p.id === id);
}

function saveCart() {
    localStorage.setItem(cartStorageKey, JSON.stringify({ cart, discount, shipping }));
}

function loadCart() {
    const saved = localStorage.getItem(cartStorageKey);
    if (!saved) return;

    try {
        const data = JSON.parse(saved);
        cart = Array.isArray(data.cart) ? data.cart : [];
        discount = data.discount || null;
        shipping = typeof data.shipping === 'number' ? data.shipping : 0;
    } catch (error) {
        localStorage.removeItem(cartStorageKey);
    }
}

function updateCartCount() {
    const count = cart.reduce((sum, item) => sum + item.qty, 0);
    const label = count === 1 ? '1 item' : `${count} items`;
    if ($('cart-count')) $('cart-count').textContent = label;
}

function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function loadProducts() {
    $('products').innerHTML = '<em>Loading products...</em>';
    await wait(300);
    return products;
}

//This a function which is used to display all the items we have in our array
function renderProducts() {
    const out = products.map(p => {
        return `
            <div class="product" data-id="${p.id}">
                <img src="${p.image}" alt="${p.name}">
                <strong>${p.name}</strong>
                <div>${p.description}</div>
                <div class="price">$${p.price.toFixed(2)}</div>
                <button type="button" data-add-to-cart="${p.id}" aria-label="Add ${p.name} to cart">Add to cart</button>
            </div>`;
    }).join('');
    $('products').innerHTML = out;
}

function addToCart(id) {
    const item = cart.find(c => c.id === id);
    if (item) item.qty += 1;
    else cart.push({ id, qty: 1 });
    saveCart();
    renderCart();
}

function removeFromCart(id) {
    cart = cart.filter(c => c.id !== id);
    saveCart();
    renderCart();
}

function changeQty(id, delta) {
    const item = cart.find(c => c.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) removeFromCart(id);
    else {
        saveCart();
        renderCart();
    }
}

function clearCart() {
    cart = [];
    discount = null;
    shipping = 0;
    saveCart();
    renderCart();
}

function cartSubtotal() {
    return cart.reduce((sum, it) => {
        const p = getProduct(it.id);
        return sum + p.price * it.qty;
    }, 0);
}

function applyDiscount(code) {
    const c = code.trim().toUpperCase();
    if (c === 'SAVE10') {
        discount = { type: 'percent', value: 10 };
    } else if (c === 'FLAT5') {
        discount = { type: 'flat', value: 5 };
    } else {
        discount = null;
        alert('Unknown discount code');
    }
    saveCart();
    renderCart();
}

function calculateShipping(subtotal) {
    // default shipping rules; user can override in the UI
    if (subtotal <= 10) return 5;
    if (subtotal <= 50) return 3;
    return 0;
}

function renderCart() {
    if (!$('cart')) return;
    updateCartCount();

    if (cart.length === 0) {
        $('cart').innerHTML = '<em>Your cart is empty.</em>';
        return;
    }

    const rows = cart.map(it => {
        const p = getProduct(it.id);
        return `
            <div class="cart-item">
                <strong>${p.name}</strong>
                <div>$${p.price.toFixed(2)} x ${it.qty} = $${(p.price * it.qty).toFixed(2)}</div>
                <div class="cart-item-actions">
                    <button type="button" class="secondary" data-qty-minus="${it.id}" aria-label="Decrease ${p.name} quantity">-</button>
                    <button type="button" class="secondary" data-qty-plus="${it.id}" aria-label="Increase ${p.name} quantity">+</button>
                    <button type="button" class="secondary" data-remove="${it.id}">Remove</button>
                </div>
            </div>`;
    }).join('');

    const subtotal = cartSubtotal();
    const autoShipping = calculateShipping(subtotal);
    // use manual shipping if user set it (shipping variable), otherwise default
    const shippingToShow = (typeof shipping === 'number' && shipping > 0) ? shipping : autoShipping;

    let discountLine = '';
    let discounted = subtotal;
    if (discount) {
        if (discount.type === 'percent') {
            const amt = subtotal * (discount.value / 100);
            discounted = Math.max(0, subtotal - amt);
            discountLine = `<div>Discount (${discount.value}%): -$${amt.toFixed(2)}</div>`;
        } else {
            discounted = Math.max(0, subtotal - discount.value);
            discountLine = `<div>Discount: -$${discount.value.toFixed(2)}</div>`;
        }
    }

    const total = discounted + shippingToShow;

    $('cart').innerHTML = `
        <div class="cart-items">${rows}</div>
        <hr />
        <div>Subtotal: $${subtotal.toFixed(2)}</div>
        ${discountLine}
        <div class="field">
            <label for="shipping-input">Shipping</label>
            <input id="shipping-input" type="number" min="0" step="0.01" value="${shippingToShow.toFixed(2)}" />
        </div>
        <div class="cart-total"><strong>Total: $${total.toFixed(2)}</strong></div>
        <div class="cart-controls">
            <div class="field">
                <label for="discount-code">Discount code</label>
                <input id="discount-code" placeholder="SAVE10 or FLAT5" />
            </div>
            <div class="actions">
                <button type="button" id="apply-discount">Apply</button>
                <button type="button" id="checkout">Checkout</button>
                <button type="button" class="secondary" id="clear-cart">Clear cart</button>
            </div>
        </div>`;

    // attach event handlers
    $('apply-discount').onclick = () => applyDiscount($('discount-code').value);
    $('checkout').onclick = () => checkout();
    $('clear-cart').onclick = () => clearCart();
    $('shipping-input').onchange = (e) => {
        const v = parseFloat(e.target.value);
        shipping = isNaN(v) ? 0 : v;
        saveCart();
        renderCart();
    };
}

function checkout() {
    const subtotal = cartSubtotal();
    let discounted = subtotal;
    if (discount) {
        if (discount.type === 'percent') discounted = subtotal - subtotal * (discount.value / 100);
        else discounted = Math.max(0, subtotal - discount.value);
    }
    const shippingToUse = (typeof shipping === 'number' && shipping > 0) ? shipping : calculateShipping(subtotal);
    const total = discounted + shippingToUse;

    const summary = `Items: ${cart.length}\nSubtotal: $${subtotal.toFixed(2)}\nTotal after discount: $${discounted.toFixed(2)}\nShipping: $${shippingToUse.toFixed(2)}\nGrand total: $${total.toFixed(2)}`;
    alert('Checkout\n' + summary);
    // after checkout, clear cart
    cart = [];
    discount = null;
    shipping = 0;
    saveCart();
    renderCart();
}

async function initializeShop() {
    loadCart();
    await loadProducts();
    renderProducts();
    renderCart();

    $('products').addEventListener('click', (event) => {
        const button = event.target.closest('[data-add-to-cart]');
        if (!button) return;
        addToCart(Number(button.dataset.addToCart));
    });

    $('cart').addEventListener('click', (event) => {
        const minus = event.target.closest('[data-qty-minus]');
        const plus = event.target.closest('[data-qty-plus]');
        const remove = event.target.closest('[data-remove]');

        if (minus) changeQty(Number(minus.dataset.qtyMinus), -1);
        if (plus) changeQty(Number(plus.dataset.qtyPlus), 1);
        if (remove) removeFromCart(Number(remove.dataset.remove));
    });
}

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    await initializeShop();
});
