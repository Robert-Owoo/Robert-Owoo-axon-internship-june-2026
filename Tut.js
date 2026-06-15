// Simple shopping cart implementation
const products = [
    { id: 1, name: 'T-shirt', price: 12.99, image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=80' },
    { id: 2, name: 'Sneakers', price: 49.99, image: 'https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8OHx8c25lYWtlcnN8ZW58MHx8MHx8fDA%3D' },
    { id: 3, name: 'Hat', price: 9.0, image: 'https://images.unsplash.com/photo-1521369909029-2afed882baee?auto=format&fit=crop&w=600&q=80' },
    { id: 4, name: 'Socks', price: 4.5, image: 'https://images.unsplash.com/photo-1586350977771-b3b0abd50c82?auto=format&fit=crop&w=600&q=80' },
    {id: 5, name: 'Jeans', price: 29.99, image: 'https://images.unsplash.com/photo-1604176354204-9268737828e4?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTl8fHBhbnRzfGVufDB8fDB8fHww'},
    
];

let cart = [];
let discount = null; // {type: 'percent'|'flat', value: number}
let shipping = 0;

function $(id) {
    return document.getElementById(id);
}

function getProduct(id) {
    return products.find(p => p.id === id);
}


//This a function which is used to display all the items we have in our array
function renderProducts() {
    const out = products.map(p => {
        return `
            <div class="product" data-id="${p.id}">
                <img src="${p.image}" alt="${p.name}">
                <strong>${p.name}</strong>
                <div>Price: $${p.price.toFixed(2)}</div>
                <button onclick="addToCart(${p.id})">Add to cart</button>
            </div>`;
    }).join('');
    $('products').innerHTML = out;
}

function addToCart(id) {
    const item = cart.find(c => c.id === id);
    if (item) item.qty += 1;
    else cart.push({ id, qty: 1 });
    renderCart();
}

function removeFromCart(id) {
    cart = cart.filter(c => c.id !== id);
    renderCart();
}

function changeQty(id, delta) {
    const item = cart.find(c => c.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) removeFromCart(id);
    else renderCart();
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
    if (cart.length === 0) {
        $('cart').innerHTML = '<em>Your cart is empty</em>';
        return;
    }

    const rows = cart.map(it => {
        const p = getProduct(it.id);
        return `
            <div class="cart-item">
                <strong>${p.name}</strong>
                <div>$${p.price.toFixed(2)} x ${it.qty} = $${(p.price * it.qty).toFixed(2)}</div>
                <div>
                    <button onclick="changeQty(${it.id}, -1)">-</button>
                    <button onclick="changeQty(${it.id}, 1)">+</button>
                    <button onclick="removeFromCart(${it.id})">Remove</button>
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
        <div>
            Shipping: $<input id="shipping-input" type="number" min="0" step="0.01" value="${shippingToShow.toFixed(2)}" />
            <small> (leave as default to use automatic rule)</small>
        </div>
        <div><strong>Total: $${total.toFixed(2)}</strong></div>
        <div style="margin-top:8px;">
            <input id="discount-code" placeholder="Discount code (SAVE10 or FLAT5)" />
            <button id="apply-discount">Apply</button>
            <button id="checkout">Checkout</button>
        </div>`;

    // attach event handlers
    $('apply-discount').onclick = () => applyDiscount($('discount-code').value);
    $('checkout').onclick = () => checkout();
    $('shipping-input').onchange = (e) => {
        const v = parseFloat(e.target.value);
        shipping = isNaN(v) ? 0 : v;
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
    renderCart();
}

function addToCart(id) {
    const item = cart.find(c => c.id === id);
    if (item) item.qty += 1;
    else cart.push({ id, qty: 1 });
    renderCart();
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    renderProducts();
    renderCart();
});
