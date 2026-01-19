// Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyBhv4o2PfvgaS9F7Lh2dBRXcroT3Ral4Dk",
  authDomain: "marketplace-7b602.firebaseapp.com",
  projectId: "marketplace-7b602",
  storageBucket: "marketplace-7b602.firebasestorage.app",
  messagingSenderId: "895219887602",
  appId: "1:895219887602:web:9a8212a1858cf67870cf6b"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();

// Global Variables
let currentUser = null;
let currentCategory = null;
const PRODUCTS_COLLECTION = "products"; // Single collection for all products

// DOM Elements
const navItems = document.querySelectorAll('.nav-item');
const contentSections = document.querySelectorAll('.content-section');
const sectionTitle = document.getElementById('sectionTitle');
const logoutBtn = document.getElementById('logoutBtn');
const addProductModal = document.getElementById('addProductModal');
const productForm = document.getElementById('productForm');
const modalTitle = document.getElementById('modalTitle');
const adminUsername = document.getElementById('adminUsername');

// Navigation Switching
navItems.forEach(item => {
    item.addEventListener('click', () => {
        // Remove active class from all nav items and sections
        navItems.forEach(nav => nav.classList.remove('active'));
        contentSections.forEach(section => section.classList.remove('active'));
        
        // Add active class to clicked nav item
        item.classList.add('active');
        
        // Get the section to show
        const sectionId = item.getAttribute('data-section');
        
        // Update title
        sectionTitle.textContent = getSectionTitle(sectionId);
        
        // Show corresponding section
        const activeSection = document.getElementById(sectionId);
        if (activeSection) {
            activeSection.classList.add('active');
            
            // Load data for this section if it's a product category
            if (sectionId !== 'overview') {
                currentCategory = sectionId;
                loadProducts(currentCategory);
            } else {
                loadOverviewStats();
            }
        }
    });
});

// Get Section Title
function getSectionTitle(sectionId) {
    const titles = {
        'overview': 'Overview',
        'groceries': 'Groceries',
        'vegetables': 'Vegetables',
        'drinks': 'Drinks',
        'grains': 'Grains',
        'snacks': 'Snacks',
        'sauces': 'Sauce & Spices'
    };
    return titles[sectionId] || 'Dashboard';
}

// Load Overview Statistics
async function loadOverviewStats() {
    try {
        // Get total products count from single collection
        const productsSnapshot = await db.collection(PRODUCTS_COLLECTION).get();
        const totalProducts = productsSnapshot.size;
        
        // Get total users count
        const usersSnapshot = await db.collection('users').get();
        
        // Get total orders count
        const ordersSnapshot = await db.collection('orders').get();
        
        // Update UI
        document.getElementById('productsCount').textContent = totalProducts;
        document.getElementById('usersCount').textContent = usersSnapshot.size;
        document.getElementById('ordersCount').textContent = ordersSnapshot.size;
        document.getElementById('deliveriesCount').textContent = '-';
        document.getElementById('paymentsCount').textContent = '-';
        document.getElementById('reportsCount').textContent = '-';
        
    } catch (error) {
        console.error('Error loading overview stats:', error);
        showNotification('Error loading statistics', 'error');
    }
}

// Load Products for a Category
async function loadProducts(category) {
    const tableId = `${category}Table`;
    const tableContainer = document.getElementById(tableId);
    
    // Show loading state
    tableContainer.innerHTML = `
        <div class="loading">
            <i class="fas fa-spinner fa-spin"></i>
            <p>Loading products...</p>
        </div>
    `;
    
    try {
        // Query products by category from single collection
        const snapshot = await db.collection(PRODUCTS_COLLECTION)
            .where('category', '==', category)
            .orderBy('createdAt', 'desc')
            .get();
        
        if (snapshot.empty) {
            tableContainer.innerHTML = '<div class="no-data">No products found. Add your first product!</div>';
            return;
        }
        
        let tableHTML = `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Image</th>
                        <th>Name</th>
                        <th>Price (₦)</th>
                        <th>Stock</th>
                        <th>Category</th>
                        <th>Description</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        snapshot.forEach(doc => {
            const product = doc.data();
            tableHTML += `
                <tr>
                    <td>
                        ${product.image ? `<img src="${product.image}" alt="${product.name}" onerror="this.style.display='none'">` : '-'}
                    </td>
                    <td>${product.name}</td>
                    <td>₦${parseFloat(product.price).toFixed(2)}</td>
                    <td>${product.stock}</td>
                    <td><span class="category-badge">${product.category}</span></td>
                    <td>${product.description ? product.description.substring(0, 50) + '...' : '-'}</td>
                    <td>
                        <button class="btn-action btn-edit" onclick="editProduct('${doc.id}', '${product.category}')">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button class="btn-action btn-delete" onclick="deleteProduct('${doc.id}', '${product.category}')">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </td>
                </tr>
            `;
        });
        
        tableHTML += `
                </tbody>
            </table>
        `;
        
        tableContainer.innerHTML = tableHTML;
        
        // Add CSS for category badge
        const style = document.createElement('style');
        style.textContent = `
            .category-badge {
                background: #e2e8f0;
                padding: 4px 8px;
                border-radius: 12px;
                font-size: 12px;
                font-weight: 500;
                text-transform: capitalize;
            }
        `;
        document.head.appendChild(style);
        
    } catch (error) {
        console.error('Error loading products:', error);
        tableContainer.innerHTML = '<div class="no-data">Error loading products. Please try again.</div>';
        showNotification('Error loading products', 'error');
    }
}

// Open Add Product Modal
function openAddProductModal(category) {
    currentCategory = category;
    modalTitle.textContent = `Add ${getSectionTitle(category)} Product`;
    
    // Reset form
    productForm.reset();
    document.getElementById('productId').value = '';
    document.getElementById('productCategory').value = category;
    
    // Show modal
    addProductModal.style.display = 'flex';
}

// Open Edit Product Modal
async function editProduct(productId, category) {
    try {
        const doc = await db.collection(PRODUCTS_COLLECTION).doc(productId).get();
        
        if (doc.exists) {
            const product = doc.data();
            
            // Fill form with product data
            document.getElementById('productId').value = productId;
            document.getElementById('productCategory').value = product.category;
            document.getElementById('productName').value = product.name || '';
            document.getElementById('productPrice').value = product.price || '';
            document.getElementById('productStock').value = product.stock || '';
            document.getElementById('productDescription').value = product.description || '';
            document.getElementById('productImage').value = product.image || '';
            
            // Update modal title
            modalTitle.textContent = `Edit ${getSectionTitle(product.category)} Product`;
            
            // Show modal
            addProductModal.style.display = 'flex';
        }
    } catch (error) {
        console.error('Error loading product for edit:', error);
        showNotification('Error loading product', 'error');
    }
}

// Save Product (Add or Update)
productForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const productId = document.getElementById('productId').value;
    const category = document.getElementById('productCategory').value;
    const name = document.getElementById('productName').value;
    const price = parseFloat(document.getElementById('productPrice').value);
    const stock = parseInt(document.getElementById('productStock').value);
    const description = document.getElementById('productDescription').value;
    const image = document.getElementById('productImage').value;
    
    // Validate inputs
    if (!name || !category || price <= 0 || stock < 0) {
        showNotification('Please fill in all required fields with valid values', 'error');
        return;
    }
    
    try {
        const productData = {
            name,
            price,
            stock,
            description,
            image,
            category,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };
        
        if (productId) {
            // Update existing product
            await db.collection(PRODUCTS_COLLECTION).doc(productId).update(productData);
            showNotification('Product updated successfully!', 'success');
        } else {
            // Add new product
            productData.createdAt = firebase.firestore.FieldValue.serverTimestamp();
            await db.collection(PRODUCTS_COLLECTION).add(productData);
            showNotification('Product added successfully!', 'success');
        }
        
        // Close modal and refresh products
        closeModal();
        loadProducts(category);
        
        // Update overview stats if on overview page
        if (document.getElementById('overview').classList.contains('active')) {
            loadOverviewStats();
        }
        
    } catch (error) {
        console.error('Error saving product:', error);
        showNotification('Error saving product', 'error');
    }
});

// Delete Product
async function deleteProduct(productId, category) {
    if (!confirm('Are you sure you want to delete this product?')) {
        return;
    }
    
    try {
        await db.collection(PRODUCTS_COLLECTION).doc(productId).delete();
        showNotification('Product deleted successfully!', 'success');
        loadProducts(category);
        
        // Update overview stats if on overview page
        if (document.getElementById('overview').classList.contains('active')) {
            loadOverviewStats();
        }
        
    } catch (error) {
        console.error('Error deleting product:', error);
        showNotification('Error deleting product', 'error');
    }
}

// Get All Products (for search or filtering)
async function getAllProducts() {
    try {
        const snapshot = await db.collection(PRODUCTS_COLLECTION)
            .orderBy('createdAt', 'desc')
            .get();
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error('Error getting all products:', error);
        return [];
    }
}

// Get Products by Category Count
async function getProductsCountByCategory() {
    try {
        const snapshot = await db.collection(PRODUCTS_COLLECTION).get();
        const counts = {};
        
        snapshot.forEach(doc => {
            const category = doc.data().category;
            counts[category] = (counts[category] || 0) + 1;
        });
        
        return counts;
    } catch (error) {
        console.error('Error getting category counts:', error);
        return {};
    }
}

// Close Modal
function closeModal() {
    addProductModal.style.display = 'none';
    productForm.reset();
}

// Show Notification
function showNotification(message, type = 'info') {
    // Remove existing notification
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    // Create notification
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <span>${message}</span>
        <button onclick="this.parentElement.remove()">&times;</button>
    `;
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 8px;
        color: white;
        font-weight: 500;
        display: flex;
        align-items: center;
        justify-content: space-between;
        min-width: 300px;
        max-width: 400px;
        z-index: 1001;
        animation: slideIn 0.3s ease;
    `;
    
    if (type === 'success') {
        notification.style.background = '#22C55E';
    } else if (type === 'error') {
        notification.style.background = '#EF4444';
    } else {
        notification.style.background = '#3B82F6';
    }
    
    // Add close button styles
    notification.querySelector('button').style.cssText = `
        background: none;
        border: none;
        color: white;
        font-size: 20px;
        cursor: pointer;
        margin-left: 15px;
    `;
    
    // Add CSS animation
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
    `;
    document.head.appendChild(style);
    
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}

// Initialize Authentication


// Logout Function
logoutBtn.addEventListener('click', async () => {
    try {
        await auth.signOut();
        window.location.href = 'login.html';
    } catch (error) {
        console.error('Logout error:', error);
        showNotification('Logout failed', 'error');
    }
});

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Close modal when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target === addProductModal) {
            closeModal();
        }
    });
    
    // Escape key to close modal
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && addProductModal.style.display === 'flex') {
            closeModal();
        }
    });
    
    // Set up Firebase Firestore indexing for category queries
    setupFirestoreIndexes();
});

// Optional: Helper function to create Firestore indexes
function setupFirestoreIndexes() {
    // Note: Firestore composite indexes need to be created in Firebase Console
    // This function is just for documentation purposes
    
    console.log('Firestore indexes needed:');
    console.log('1. Collection: products, Fields: category (Ascending), createdAt (Descending)');
    console.log('2. Collection: products, Fields: category (Ascending), name (Ascending)');
    
    // You would create these indexes in Firebase Console:
    // - Go to Firestore Database > Indexes tab
    // - Click "Create Index"
    // - Collection ID: products
    // - Fields: category (Ascending), createdAt (Descending)
    // - Fields: category (Ascending), name (Ascending)
}