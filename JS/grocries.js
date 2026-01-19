// groceries.js - Firebase configuration and product management

// Check if Firebase is loaded
if (typeof firebase === 'undefined') {
    console.error('Firebase SDK not loaded. Make sure to include Firebase scripts in HTML.');
    document.body.innerHTML = `
        <div style="text-align: center; padding: 50px; font-family: Arial, sans-serif;">
            <h2 style="color: #dc3545;">Firebase SDK Not Loaded</h2>
            <p>Please make sure Firebase scripts are included in your HTML file.</p>
            <p>Add these lines to your HTML &lt;head&gt; section:</p>
            <pre style="background: #f4f4f4; padding: 15px; border-radius: 5px; text-align: left; max-width: 500px; margin: 20px auto;">
&lt;script src="https://www.gstatic.com/firebasejs/8.10.0/firebase-app.js"&gt;&lt;/script&gt;
&lt;script src="https://www.gstatic.com/firebasejs/8.10.0/firebase-firestore.js"&gt;&lt;/script&gt;
&lt;script src="https://www.gstatic.com/firebasejs/8.10.0/firebase-auth.js"&gt;&lt;/script&gt;
            </pre>
        </div>
    `;
    throw new Error('Firebase SDK not loaded');
}

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBhv4o2PfvgaS9F7Lh2dBRXcroT3Ral4Dk",
  authDomain: "marketplace-7b602.firebaseapp.com",
  projectId: "marketplace-7b602",
  storageBucket: "marketplace-7b602.firebasestorage.app",
  messagingSenderId: "895219887602",
  appId: "1:895219887602:web:9a8212a1858cf67870cf6b"
};

// Initialize Firebase
let db;
let auth;

try {
    // Initialize Firebase only if not already initialized
    if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
    }
    
    db = firebase.firestore();
    auth = firebase.auth();
    
    console.log('Firebase initialized successfully');
} catch (error) {
    console.error('Firebase initialization error:', error);
    document.body.innerHTML = `
        <div style="text-align: center; padding: 50px; font-family: Arial, sans-serif;">
            <h2 style="color: #dc3545;">Firebase Initialization Error</h2>
            <p>${error.message}</p>
            <p>Please check your Firebase configuration.</p>
        </div>
    `;
    throw error;
}

// Cart state
let cart = JSON.parse(localStorage.getItem('cart')) || [];
let allProducts = [];
let currentUser = null;

// DOM Elements
const productsContainer = document.getElementById('productsContainer');
const loadingSpinner = document.getElementById('loadingSpinner');
const searchInput = document.getElementById('searchInput');
const sortSelect = document.getElementById('sortSelect');
const cartCountElement = document.querySelector('.cart-count');
const userAuthElement = document.querySelector('.user-auth');

// Event Listeners
if (searchInput) searchInput.addEventListener('input', filterProducts);
if (sortSelect) sortSelect.addEventListener('change', filterProducts);

// Initialize cart count
updateCartCount();

// Initialize user authentication
function initializeAuth() {
    if (!auth) {
        console.warn('Firebase Auth not available');
        return;
    }
    
    auth.onAuthStateChanged((user) => {
        currentUser = user;
        updateUserUI();
    });
}

// Update user interface based on auth state
function updateUserUI() {
    if (!userAuthElement) return;
    
    if (currentUser) {
        userAuthElement.innerHTML = `
            <span>Welcome, ${currentUser.displayName || currentUser.email || 'User'}</span>
            <button class="btn-logout" onclick="logout()">Logout</button>
        `;
    } else {
        userAuthElement.innerHTML = `
            <button class="btn-login" onclick="login()">Login</button>
            <button class="btn-signup" onclick="signup()">Sign Up</button>
        `;
    }
}

// Fetch products from Firestore products collection
async function fetchProducts() {
    if (!db) {
        showError('Database not initialized');
        return;
    }
    
    try {
        if (loadingSpinner) loadingSpinner.style.display = 'flex';
        
        console.log('Fetching products from Firestore...');
        
        // Fetch all products from the 'products' collection
        const snapshot = await db.collection('products')
            .orderBy('createdAt', 'desc')
            .get();
        
        console.log(`Got ${snapshot.size} products from Firestore`);
        
        allProducts = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                name: data.name || 'Unnamed Product',
                price: parseFloat(data.price) || 0,
                description: data.description || '',
                image: data.image || data.imageUrl || '',
                category: data.category || 'uncategorized',
                stock: parseInt(data.stock) || 0,
                oldPrice: data.oldPrice ? parseFloat(data.oldPrice) : null,
                createdAt: data.createdAt ? data.createdAt.toDate() : new Date()
            };
        });
        
        console.log('Processed products:', allProducts);
        
        renderProducts(allProducts);
        
        if (loadingSpinner) loadingSpinner.style.display = 'none';
        
    } catch (error) {
        console.error('Error fetching products:', error);
        showError(`Failed to load products: ${error.message}`);
        if (loadingSpinner) loadingSpinner.style.display = 'none';
        
        // Show sample data for testing
        if (allProducts.length === 0) {
            console.log('Showing sample data for testing');
            showSampleProducts();
        }
    }
}

// Show sample products when Firebase is not working (for testing)
function showSampleProducts() {
    const sampleProducts = [
        {
            id: '1',
            name: 'Fresh Apples',
            price: 1500,
            description: 'Fresh and crunchy red apples',
            image: 'https://images.unsplash.com/photo-1568702846914-96b305d2aaeb?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=80',
            category: 'groceries',
            stock: 50
        },
        {
            id: '2',
            name: 'Carrots',
            price: 800,
            description: 'Organic fresh carrots',
            image: 'https://images.unsplash.com/photo-1598170845058-78131a90f4bf?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=80',
            category: 'vegetables',
            stock: 30
        },
        {
            id: '3',
            name: 'Orange Juice',
            price: 1200,
            description: '100% pure orange juice',
            image: 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=80',
            category: 'drinks',
            stock: 25
        }
    ];
    
    allProducts = sampleProducts;
    renderProducts(allProducts);
    showNotification('Showing sample products. Firebase connection might have issues.', 'error');
}

// Render products to the UI
function renderProducts(products) {
    if (!productsContainer) {
        console.error('productsContainer element not found');
        return;
    }
    
    if (products.length === 0) {
        productsContainer.innerHTML = `
            <div class="no-products">
                <i class="fas fa-box-open fa-3x" style="color: #6b7280; margin-bottom: 20px;"></i>
                <p style="font-size: 18px; color: #6b7280; margin-bottom: 10px;">No products found.</p>
                <button onclick="fetchProducts()" class="btn-retry" style="padding: 10px 20px; background: #3b82f6; color: white; border: none; border-radius: 5px; cursor: pointer;">
                    <i class="fas fa-redo"></i> Refresh Products
                </button>
            </div>
        `;
        return;
    }

    // Group products by category
    const groupedProducts = {};
    
    products.forEach(product => {
        const category = product.category || 'uncategorized';
        if (!groupedProducts[category]) {
            groupedProducts[category] = [];
        }
        groupedProducts[category].push(product);
    });
    
    let html = '';
    
    // Get category order for consistent display
    const categoryOrder = ['groceries', 'vegetables', 'drinks', 'grains', 'snacks', 'sauces'];
    
    // Render categories in order
    categoryOrder.forEach(category => {
        if (groupedProducts[category]) {
            const categoryTitle = getCategoryTitle(category);
            const categoryProducts = groupedProducts[category];
            
            html += `
                <section class="category-section" id="${category}">
                    <div class="category-header">
                        <h2 class="category-title">${categoryTitle}</h2>
                        <span class="product-count">${categoryProducts.length} items</span>
                    </div>
                    <div class="products-grid">
                        ${categoryProducts.map(product => createProductCard(product)).join('')}
                    </div>
                </section>
            `;
        }
    });
    
    // Add categories not in the predefined order
    Object.entries(groupedProducts).forEach(([category, categoryProducts]) => {
        if (!categoryOrder.includes(category)) {
            const categoryTitle = getCategoryTitle(category);
            
            html += `
                <section class="category-section" id="${category}">
                    <div class="category-header">
                        <h2 class="category-title">${categoryTitle}</h2>
                        <span class="product-count">${categoryProducts.length} items</span>
                    </div>
                    <div class="products-grid">
                        ${categoryProducts.map(product => createProductCard(product)).join('')}
                    </div>
                </section>
            `;
        }
    });
    
    productsContainer.innerHTML = html;
    
    // Add event listeners to all add-to-cart buttons
    document.querySelectorAll('.btn-add-to-cart').forEach(button => {
        button.addEventListener('click', addToCart);
    });
    
    // Add event listeners for quantity controls
    document.querySelectorAll('.quantity-btn').forEach(button => {
        button.addEventListener('click', updateQuantity);
    });
}

// Get formatted category title
function getCategoryTitle(category) {
    const titles = {
        'groceries': 'Available Groceries',
        'vegetables': 'Fresh Vegetables',
        'drinks': 'Beverages & Drinks',
        'grains': 'Grains & Cereals',
        'snacks': 'Snacks',
        'sauces': 'Sauces & Spices',
        'uncategorized': 'Other Products'
    };
    
    return titles[category] || category.charAt(0).toUpperCase() + category.slice(1);
}

// Create product card HTML
function createProductCard(product) {
    // Check if product is in cart
    const cartItem = cart.find(item => item.id === product.id);
    const quantity = cartItem ? cartItem.quantity : 0;
    
    return `
        <div class="product-card" data-id="${product.id}">
            <div class="product-image">
                <img src="${product.image}" 
                     alt="${product.name}"
                     loading="lazy"
                     onerror="this.onerror=null; this.src='https://via.placeholder.com/300x200?text=Product+Image'">
                ${product.stock === 0 ? '<span class="stock-badge out-of-stock">Out of Stock</span>' : 
                  product.stock < 5 ? '<span class="stock-badge low-stock">Low Stock</span>' : ''}
            </div>
            <div class="product-info">
                <h3 class="product-name">${product.name}</h3>
                <p class="product-description">${product.description}</p>
                
                <div class="product-footer">
                    <div class="product-price">
                        <span class="current-price">₦${product.price.toLocaleString()}</span>
                        ${product.oldPrice ? 
                            `<span class="old-price">₦${product.oldPrice.toLocaleString()}</span>` : 
                            ''
                        }
                    </div>
                    
                    <div class="product-actions">
                        ${product.stock > 0 ? `
                            ${quantity > 0 ? `
                                <div class="quantity-controls">
                                    <button class="quantity-btn minus" data-id="${product.id}">
                                        <i class="fas fa-minus"></i>
                                    </button>
                                    <span class="quantity">${quantity}</span>
                                    <button class="quantity-btn plus" data-id="${product.id}">
                                        <i class="fas fa-plus"></i>
                                    </button>
                                </div>
                            ` : `
                                <button class="btn-add-to-cart" data-id="${product.id}">
                                    <i class="fas fa-cart-plus"></i> Add to Cart
                                </button>
                            `}
                        ` : `
                            <button class="btn-out-of-stock" disabled>
                                <i class="fas fa-ban"></i> Out of Stock
                            </button>
                        `}
                    </div>
                </div>
                
                <div class="product-meta">
                    <span class="product-category">${product.category}</span>
                    <span class="product-stock">Stock: ${product.stock}</span>
                </div>
            </div>
        </div>
    `;
}

// Filter and sort products
function filterProducts() {
    const searchTerm = searchInput.value.toLowerCase();
    const selectedCategory = sortSelect.value;
    
    let filteredProducts = allProducts;
    
    // Filter by search term
    if (searchTerm) {
        filteredProducts = filteredProducts.filter(product =>
            product.name.toLowerCase().includes(searchTerm) ||
            (product.description && product.description.toLowerCase().includes(searchTerm)) ||
            (product.category && product.category.toLowerCase().includes(searchTerm))
        );
    }
    
    // Filter by category
    if (selectedCategory && selectedCategory !== 'all') {
        filteredProducts = filteredProducts.filter(product => 
            product.category === selectedCategory
        );
    }
    
    renderProducts(filteredProducts);
}

// Add to cart functionality
function addToCart(event) {
    const productId = event.currentTarget.getAttribute('data-id');
    const product = allProducts.find(p => p.id === productId);
    
    if (!product) {
        showError('Product not found!');
        return;
    }
    
    // Check stock availability
    if (product.stock === 0) {
        showError('This product is out of stock!');
        return;
    }
    
    // Check if product already in cart
    const existingItem = cart.find(item => item.id === productId);
    
    if (existingItem) {
        // Check if we have enough stock
        if (existingItem.quantity >= product.stock) {
            showError(`Only ${product.stock} items available in stock!`);
            return;
        }
        existingItem.quantity += 1;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            image: product.image,
            category: product.category,
            quantity: 1
        });
    }
    
    // Save to localStorage
    localStorage.setItem('cart', JSON.stringify(cart));
    
    // Update cart count
    updateCartCount();
    
    // Re-render products to update UI
    renderProducts(allProducts);
    
    // Show success message
    showNotification(`${product.name} added to cart!`, 'success');
}

// Update quantity in cart
function updateQuantity(event) {
    const button = event.currentTarget;
    const productId = button.getAttribute('data-id');
    const isPlus = button.classList.contains('plus');
    const product = allProducts.find(p => p.id === productId);
    
    if (!product) return;
    
    const cartItem = cart.find(item => item.id === productId);
    
    if (!cartItem) return;
    
    if (isPlus) {
        // Check stock before increasing quantity
        if (cartItem.quantity >= product.stock) {
            showError(`Only ${product.stock} items available in stock!`);
            return;
        }
        cartItem.quantity += 1;
    } else {
        cartItem.quantity -= 1;
        if (cartItem.quantity <= 0) {
            // Remove item from cart if quantity reaches 0
            cart = cart.filter(item => item.id !== productId);
        }
    }
    
    // Save to localStorage
    localStorage.setItem('cart', JSON.stringify(cart));
    
    // Update cart count
    updateCartCount();
    
    // Re-render products to update UI
    renderProducts(allProducts);
}

// Update cart count in header
function updateCartCount() {
    if (!cartCountElement) return;
    
    const totalItems = cart.reduce((total, item) => total + item.quantity, 0);
    cartCountElement.textContent = totalItems;
    
    // Add animation
    cartCountElement.classList.add('updated');
    setTimeout(() => {
        cartCountElement.classList.remove('updated');
    }, 300);
}

// Show notification
function showNotification(message, type = 'success') {
    // Remove existing notifications
    document.querySelectorAll('.notification').forEach(el => el.remove());
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
            <span>${message}</span>
        </div>
        <button class="notification-close" onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    // Add styles if not already present
    if (!document.querySelector('#notification-styles')) {
        const style = document.createElement('style');
        style.id = 'notification-styles';
        style.textContent = `
            .notification {
                position: fixed;
                top: 20px;
                right: 20px;
                padding: 15px 20px;
                border-radius: 8px;
                color: white;
                display: flex;
                align-items: center;
                justify-content: space-between;
                min-width: 300px;
                max-width: 400px;
                z-index: 10000;
                animation: slideIn 0.3s ease;
                box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            }
            
            .notification.success {
                background: #10b981;
                border-left: 4px solid #059669;
            }
            
            .notification.error {
                background: #ef4444;
                border-left: 4px solid #dc2626;
            }
            
            .notification-content {
                display: flex;
                align-items: center;
                gap: 10px;
            }
            
            .notification-close {
                background: none;
                border: none;
                color: white;
                cursor: pointer;
                padding: 0;
                margin-left: 15px;
                font-size: 16px;
            }
            
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
        `;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(notification);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 3000);
}

// Show error message
function showError(message) {
    showNotification(message, 'error');
}

// Login function
function login() {
    window.location.href = 'login.html';
}

// Signup function
function signup() {
    window.location.href = 'signup.html';
}

// Logout function
function logout() {
    if (!auth) {
        showError('Authentication not available');
        return;
    }
    
    auth.signOut().then(() => {
        showNotification('Logged out successfully!', 'success');
    }).catch(error => {
        showError('Logout failed. Please try again.');
    });
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing...');
    
    // Check if Firebase is available
    if (typeof firebase === 'undefined') {
        showError('Firebase SDK not loaded. Check browser console.');
        return;
    }
    
    initializeAuth();
    fetchProducts();
    
    // Add cart animation styles
    const style = document.createElement('style');
    style.textContent = `
        .cart-count.updated {
            animation: bounce 0.3s;
        }
        
        @keyframes bounce {
            0%, 100% { transform: scale(1); }
            50% { transform: scale(1.2); }
        }
        
        .stock-badge {
            position: absolute;
            top: 10px;
            right: 10px;
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 12px;
            font-weight: 600;
            color: white;
        }
        
        .out-of-stock {
            background: #ef4444;
        }
        
        .low-stock {
            background: #f59e0b;
        }
    `;
    document.head.appendChild(style);
});

// Make functions available globally for HTML onclick handlers
window.addToCart = addToCart;
window.updateQuantity = updateQuantity;
window.login = login;
window.signup = signup;
window.logout = logout;
window.fetchProducts = fetchProducts;