// Customer Order Page JavaScript
const API_BASE_URL = 'http://localhost:3000/api';

// Global state
let availableProducts = [];
let cart = [];
let cartQuantities = {};

// Initialize the page
document.addEventListener('DOMContentLoaded', function() {
    loadAvailableProducts();
    setupEventListeners();
    updateCartDisplay();
});

// Load available products from the API
async function loadAvailableProducts() {
    try {
        showLoading();
        
        // Fetch sellable products with available inventory
        const response = await fetch(`${API_BASE_URL}/tables/sellable_products`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const products = await response.json();
        
        // Filter products with available inventory
        availableProducts = products.filter(product => 
            product.quantity_available > 0
        );
        
        renderProducts();
        updateProductsCount();
        
    } catch (error) {
        console.error('Error loading products:', error);
        showError('Failed to load products. Please try again later.');
    } finally {
        hideLoading();
    }
}

// Render products in the grid
function renderProducts() {
    const productsGrid = document.getElementById('productsGrid');
    
    if (availableProducts.length === 0) {
        productsGrid.innerHTML = `
            <div class="empty-products">
                <i class="fas fa-seedling fa-3x"></i>
                <h3>No Products Available</h3>
                <p>Check back soon for fresh microgreens!</p>
            </div>
        `;
        return;
    }
    
    productsGrid.innerHTML = availableProducts.map(product => {
        const isInCart = cart.includes(product.sellable_product_id);
        const cartQuantity = cartQuantities[product.sellable_product_id] || 0;
        const isOutOfStock = product.quantity_available <= 0;
        
        return `
            <div class="product-card ${isOutOfStock ? 'out-of-stock' : ''}" data-product-id="${product.sellable_product_id}">
                <div class="product-name">${product.product_name}</div>
                <div class="product-packaging">${product.packaging_type}</div>
                <div class="product-price">$${parseFloat(product.unit_price_usd).toFixed(2)}</div>
                <div class="product-availability">
                    ${isOutOfStock ? 'Out of Stock' : `${product.quantity_available} available`}
                </div>
                
                ${!isOutOfStock ? `
                    <div class="product-actions">
                        <div class="quantity-controls">
                            <button class="quantity-btn" onclick="decreaseQuantity(${product.sellable_product_id})" 
                                    ${cartQuantity <= 0 ? 'disabled' : ''}>
                                <i class="fas fa-minus"></i>
                            </button>
                            <input type="number" class="quantity-input" 
                                   value="${cartQuantity}" 
                                   min="0" 
                                   max="${product.quantity_available}"
                                   onchange="updateQuantity(${product.sellable_product_id}, this.value)">
                            <button class="quantity-btn" onclick="increaseQuantity(${product.sellable_product_id})"
                                    ${cartQuantity >= product.quantity_available ? 'disabled' : ''}>
                                <i class="fas fa-plus"></i>
                            </button>
                        </div>
                        <button class="add-to-cart-btn" 
                                onclick="addToCart(${product.sellable_product_id})"
                                ${cartQuantity > 0 ? 'style="background: #16a34a;"' : ''}>
                            ${cartQuantity > 0 ? 'Update Cart' : 'Add to Cart'}
                        </button>
                    </div>
                ` : ''}
            </div>
        `;
    }).join('');
}

// Update products count
function updateProductsCount() {
    const productsCount = document.getElementById('productsCount');
    productsCount.textContent = `${availableProducts.length} products available`;
}

// Add product to cart
function addToCart(productId) {
    const product = availableProducts.find(p => p.sellable_product_id == productId);
    if (!product) return;
    
    const quantity = parseInt(document.querySelector(`input[onchange="updateQuantity(${productId}, this.value)"]`).value) || 0;
    
    if (quantity <= 0) {
        removeFromCart(productId);
        return;
    }
    
    if (quantity > product.quantity_available) {
        showError(`Only ${product.quantity_available} available`);
        return;
    }
    
    // Add to cart
    if (!cart.includes(productId)) {
        cart.push(productId);
    }
    
    cartQuantities[productId] = quantity;
    
    updateCartDisplay();
    renderProducts(); // Re-render to update button states
}

// Remove product from cart
function removeFromCart(productId) {
    cart = cart.filter(id => id != productId);
    delete cartQuantities[productId];
    
    updateCartDisplay();
    renderProducts(); // Re-render to update button states
}

// Update quantity in cart
function updateQuantity(productId, quantity) {
    const numQuantity = parseInt(quantity) || 0;
    const product = availableProducts.find(p => p.sellable_product_id == productId);
    
    if (!product) return;
    
    if (numQuantity > product.quantity_available) {
        showError(`Only ${product.quantity_available} available`);
        document.querySelector(`input[onchange="updateQuantity(${productId}, this.value)"]`).value = product.quantity_available;
        return;
    }
    
    if (numQuantity <= 0) {
        removeFromCart(productId);
    } else {
        cartQuantities[productId] = numQuantity;
        updateCartDisplay();
    }
    
    renderProducts(); // Re-render to update button states
}

// Increase quantity
function increaseQuantity(productId) {
    const input = document.querySelector(`input[onchange="updateQuantity(${productId}, this.value)"]`);
    const currentValue = parseInt(input.value) || 0;
    const product = availableProducts.find(p => p.sellable_product_id == productId);
    
    if (product && currentValue < product.quantity_available) {
        input.value = currentValue + 1;
        updateQuantity(productId, currentValue + 1);
    }
}

// Decrease quantity
function decreaseQuantity(productId) {
    const input = document.querySelector(`input[onchange="updateQuantity(${productId}, this.value)"]`);
    const currentValue = parseInt(input.value) || 0;
    
    if (currentValue > 0) {
        input.value = currentValue - 1;
        updateQuantity(productId, currentValue - 1);
    }
}

// Update cart display
function updateCartDisplay() {
    const cartItems = document.getElementById('cartItems');
    const cartCount = document.getElementById('cartCount');
    const cartTotal = document.getElementById('cartTotal');
    const cartSubtotal = document.getElementById('cartSubtotal');
    const cartTotalAmount = document.getElementById('cartTotalAmount');
    const checkoutBtn = document.getElementById('checkoutBtn');
    
    const cartItemCount = Object.keys(cartQuantities).length;
    const totalItems = Object.values(cartQuantities).reduce((sum, qty) => sum + qty, 0);
    
    cartCount.textContent = totalItems;
    
    if (cartItemCount === 0) {
        cartItems.innerHTML = `
            <div class="empty-cart">
                <i class="fas fa-shopping-cart"></i>
                <p>Your cart is empty</p>
                <p>Add some microgreens to get started!</p>
            </div>
        `;
        cartTotal.style.display = 'none';
        checkoutBtn.disabled = true;
        return;
    }
    
    // Calculate totals
    let subtotal = 0;
    const cartItemsHTML = cart.map(productId => {
        const product = availableProducts.find(p => p.sellable_product_id == productId);
        const quantity = cartQuantities[productId];
        const itemTotal = quantity * parseFloat(product.unit_price_usd);
        subtotal += itemTotal;
        
        return `
            <div class="cart-item">
                <div class="cart-item-info">
                    <div class="cart-item-name">${product.product_name}</div>
                    <div class="cart-item-details">${product.packaging_type} • $${parseFloat(product.unit_price_usd).toFixed(2)} each</div>
                </div>
                <div class="cart-item-actions">
                    <span class="cart-item-quantity">${quantity}</span>
                    <button class="remove-item-btn" onclick="removeFromCart(${productId})" title="Remove item">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
    
    cartItems.innerHTML = cartItemsHTML;
    cartSubtotal.textContent = `$${subtotal.toFixed(2)}`;
    cartTotalAmount.textContent = `$${subtotal.toFixed(2)}`;
    
    cartTotal.style.display = 'block';
    checkoutBtn.disabled = false;
}

// Setup event listeners
function setupEventListeners() {
    // Checkout button
    document.getElementById('checkoutBtn').addEventListener('click', openCheckoutModal);
    
    // Close checkout modal
    document.getElementById('closeCheckoutModal').addEventListener('click', closeCheckoutModal);
    
    // Checkout form submission
    document.getElementById('checkoutForm').addEventListener('submit', handleCheckout);
    
    // Close modal when clicking outside
    document.getElementById('checkoutModal').addEventListener('click', function(e) {
        if (e.target === this) {
            closeCheckoutModal();
        }
    });
}

// Open checkout modal
function openCheckoutModal() {
    if (Object.keys(cartQuantities).length === 0) {
        showError('Your cart is empty');
        return;
    }
    
    populateOrderSummary();
    document.getElementById('checkoutModal').classList.add('show');
}

// Close checkout modal
function closeCheckoutModal() {
    document.getElementById('checkoutModal').classList.remove('show');
}

// Populate order summary in checkout modal
function populateOrderSummary() {
    const orderSummary = document.getElementById('orderSummary');
    let subtotal = 0;
    
    const summaryItems = cart.map(productId => {
        const product = availableProducts.find(p => p.sellable_product_id == productId);
        const quantity = cartQuantities[productId];
        const itemTotal = quantity * parseFloat(product.unit_price_usd);
        subtotal += itemTotal;
        
        return `
            <div class="order-summary-item">
                <span>${product.product_name} (${quantity}x)</span>
                <span>$${itemTotal.toFixed(2)}</span>
            </div>
        `;
    }).join('');
    
    orderSummary.innerHTML = `
        <h4>Order Summary</h4>
        ${summaryItems}
        <div class="order-summary-total">
            <span>Total: $${subtotal.toFixed(2)}</span>
        </div>
    `;
}

// Handle checkout form submission
async function handleCheckout(e) {
    e.preventDefault();
    
    const submitBtn = document.getElementById('submitOrderBtn');
    const originalText = submitBtn.innerHTML;
    
    try {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
        
        // Get form data
        const formData = new FormData(e.target);
        const customerData = {
            customer_name: formData.get('customerName'),
            customer_email: formData.get('customerEmail'),
            customer_phone: formData.get('customerPhone'),
            delivery_address: formData.get('deliveryAddress'),
            delivery_notes: formData.get('deliveryNotes')
        };
        
        // Create order items
        const orderItems = cart.map(productId => {
            const product = availableProducts.find(p => p.sellable_product_id == productId);
            const quantity = cartQuantities[productId];
            
            return {
                product_name: product.product_name,
                packaging_type: product.packaging_type,
                quantity_ordered: quantity,
                unit_price_usd: parseFloat(product.unit_price_usd),
                total_amount_usd: quantity * parseFloat(product.unit_price_usd)
            };
        });
        
        // Calculate total
        const totalAmount = orderItems.reduce((sum, item) => sum + item.total_amount_usd, 0);
        
        // Create order for each item (or combine into one order)
        const orderPromises = orderItems.map(item => {
            const orderData = {
                ...customerData,
                ...item,
                order_date: new Date().toISOString().split('T')[0],
                status: 'pending',
                notes: `Customer: ${customerData.customer_name}\nEmail: ${customerData.customer_email}\nPhone: ${customerData.customer_phone}\nDelivery Address: ${customerData.delivery_address}\nDelivery Notes: ${customerData.delivery_notes}`
            };
            
            return fetch(`${API_BASE_URL}/tables/orders`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(orderData)
            });
        });
        
        // Submit all orders
        const responses = await Promise.all(orderPromises);
        
        // Check if all orders were successful
        const failedOrders = responses.filter(response => !response.ok);
        if (failedOrders.length > 0) {
            throw new Error('Some orders failed to submit');
        }
        
        // Clear cart
        cart = [];
        cartQuantities = {};
        updateCartDisplay();
        renderProducts();
        
        // Show success message
        showSuccess(`Order placed successfully! Order ID: ${responses.length > 1 ? 'Multiple orders' : 'Order submitted'}`);
        
        // Close modal
        closeCheckoutModal();
        
        // Reset form
        e.target.reset();
        
    } catch (error) {
        console.error('Error submitting order:', error);
        showError('Failed to submit order. Please try again.');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
}

// Utility functions
function showLoading() {
    // You can implement a loading spinner here
    console.log('Loading...');
}

function hideLoading() {
    // Hide loading spinner
    console.log('Loading complete');
}

function showError(message) {
    // Simple alert for now - you can implement a better notification system
    alert('Error: ' + message);
}

function showSuccess(message) {
    // Simple alert for now - you can implement a better notification system
    alert('Success: ' + message);
}
