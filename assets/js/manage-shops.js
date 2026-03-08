// Manage Shops Module
import { db } from './firebase-config.js';
import { collection, getDocs, doc, setDoc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js";
import { protectPage, logout, getCurrentUser } from './auth.js';
import { showAlert } from './main.js';
import logger from './logger.js';

// Protect this page
protectPage();

// Display admin email
const adminEmail = document.getElementById('adminEmail');
const currentUser = getCurrentUser();
if (currentUser && adminEmail) {
    adminEmail.textContent = currentUser.email;
}

// Logout handler
const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
        await logout();
    });
}

let editingShopId = null;

// Initialize page
document.addEventListener('DOMContentLoaded', async () => {
    await loadCategories();
    await loadFloors();
    await loadShops();
    
    // Check if editing
    const urlParams = new URLSearchParams(window.location.search);
    const editId = urlParams.get('edit');
    if (editId) {
        await loadShopForEdit(editId);
    }
});

// Form submission
const shopForm = document.getElementById('shopForm');
shopForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveShop();
});

// Reset button
const resetBtn = document.getElementById('resetBtn');
resetBtn.addEventListener('click', () => {
    resetForm();
});

/**
 * Load categories for dropdown
 */
async function loadCategories() {
    try {
        const categoriesSnapshot = await getDocs(collection(db, 'categories'));
        const categories = categoriesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const categorySelect = document.getElementById('category');
        
        categorySelect.innerHTML = '<option value="">Select Category</option>' +
            categories.map(cat => `<option value="${cat.name}">${cat.name}</option>`).join('');
    } catch (error) {
        await logger.error('LOAD_CATEGORIES_ERROR', 'Failed to load categories', error);
        console.error('Error loading categories:', error);
    }
}

/**
 * Load floors for dropdown
 */
async function loadFloors() {
    try {
        const floorsSnapshot = await getDocs(collection(db, 'floors'));
        const floors = floorsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const floorSelect = document.getElementById('floor');
        
        floorSelect.innerHTML = '<option value="">Select Floor</option>' +
            floors.map(floor => `<option value="${floor.name}">${floor.name}</option>`).join('');
    } catch (error) {
        await logger.error('LOAD_FLOORS_ERROR', 'Failed to load floors', error);
        console.error('Error loading floors:', error);
    }
}

/**
 * Load all shops
 */
async function loadShops() {
    try {
        const shopsSnapshot = await getDocs(collection(db, 'shops'));
        const shops = shopsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const tableBody = document.getElementById('shopsTable');
        
        if (shops.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="8" class="text-center">No shops available. Add your first shop!</td>
                </tr>
            `;
            return;
        }

        tableBody.innerHTML = shops.map(shop => `
            <tr>
                <td>${shop.name}</td>
                <td>${shop.ownerName}</td>
                <td>${shop.category}</td>
                <td>${shop.floor}</td>
                <td>${shop.location}</td>
                <td>${shop.contact}</td>
                <td>
                    <span style="color: ${shop.status === 'active' ? 'var(--success-color)' : 'var(--warning-color)'}">
                        ${shop.status}
                    </span>
                </td>
                <td>
                    <div class="action-btns">
                        <button class="btn btn-sm btn-primary btn-icon" onclick="window.editShop('${shop.id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-danger btn-icon" onclick="window.deleteShop('${shop.id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');

        await logger.info('SHOPS_LOADED', `Loaded ${shops.length} shops from Firestore`);
    } catch (error) {
        await logger.error('LOAD_SHOPS_ERROR', 'Failed to load shops', error);
        console.error('Error loading shops:', error);
    }
}

/**
 * Save shop (create or update)
 */
async function saveShop() {
    try {
        const shopId = document.getElementById('shopId').value || `shop_${Date.now()}`;
        const shopData = {
            name: document.getElementById('shopName').value.trim(),
            ownerName: document.getElementById('ownerName').value.trim(),
            category: document.getElementById('category').value,
            floor: document.getElementById('floor').value,
            location: document.getElementById('location').value.trim(),
            contact: document.getElementById('contact').value.trim(),
            email: document.getElementById('email').value.trim(),
            status: document.getElementById('status').value,
            description: document.getElementById('description').value.trim(),
            updatedAt: new Date().toISOString()
        };

        // Check if we're updating or creating
        const isUpdate = document.getElementById('shopId').value !== '';
        
        if (!isUpdate) {
            shopData.createdAt = new Date().toISOString();
        }

        // Save to Firestore
        await setDoc(doc(db, 'shops', shopId), shopData, { merge: true });

        if (isUpdate) {
            await logger.success('SHOP_UPDATED', `Shop "${shopData.name}" updated successfully`);
            showAlert('Shop updated successfully!', 'success');
        } else {
            await logger.success('SHOP_CREATED', `Shop "${shopData.name}" created successfully`);
            showAlert('Shop created successfully!', 'success');
        }

        resetForm();
        await loadShops();
    } catch (error) {
        await logger.error('SAVE_SHOP_ERROR', 'Failed to save shop', error);
        console.error('Error saving shop:', error);
        showAlert('Failed to save shop. Please try again.', 'danger');
    }
}

/**
 * Load shop for editing
 */
async function loadShopForEdit(shopId) {
    try {
        const shopsSnapshot = await getDocs(collection(db, 'shops'));
        const shops = shopsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const shop = shops.find(s => s.id === shopId);
        
        if (shop) {
            document.getElementById('shopId').value = shop.id;
            document.getElementById('shopName').value = shop.name;
            document.getElementById('ownerName').value = shop.ownerName;
            document.getElementById('category').value = shop.category;
            document.getElementById('floor').value = shop.floor;
            document.getElementById('location').value = shop.location;
            document.getElementById('contact').value = shop.contact;
            document.getElementById('email').value = shop.email || '';
            document.getElementById('status').value = shop.status;
            document.getElementById('description').value = shop.description || '';
            
            document.getElementById('formTitle').textContent = 'Edit Shop';
            document.querySelector('form button[type="submit"]').innerHTML = '<i class="fas fa-save"></i> Update Shop';
            
            // Scroll to form
            document.querySelector('.form-section').scrollIntoView({ behavior: 'smooth' });
        }
    } catch (error) {
        console.error('Error loading shop for edit:', error);
        await logger.error('LOAD_SHOP_EDIT_ERROR', 'Failed to load shop for editing', error);
    }
}

/**
 * Delete shop
 */
async function deleteShop(shopId) {
    if (!confirm('Are you sure you want to delete this shop?')) {
        return;
    }

    try {
        // Get shop name before deleting
        const shopsSnapshot = await getDocs(collection(db, 'shops'));
        const shops = shopsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const shop = shops.find(s => s.id === shopId);
        
        // Delete from Firestore
        await deleteDoc(doc(db, 'shops', shopId));
        
        await logger.success('SHOP_DELETED', `Shop "${shop?.name}" deleted successfully`);
        showAlert('Shop deleted successfully!', 'success');
        await loadShops();
    } catch (error) {
        await logger.error('DELETE_SHOP_ERROR', 'Failed to delete shop', error);
        console.error('Error deleting shop:', error);
        showAlert('Failed to delete shop. Please try again.', 'danger');
    }
}

/**
 * Reset form
 */
function resetForm() {
    shopForm.reset();
    document.getElementById('shopId').value = '';
    document.getElementById('formTitle').textContent = 'Add New Shop';
    document.querySelector('form button[type="submit"]').innerHTML = '<i class="fas fa-save"></i> Save Shop';
    
    // Clear URL parameters
    window.history.pushState({}, '', 'manage-shops.html');
}

// Make functions globally available
window.editShop = loadShopForEdit;
window.deleteShop = deleteShop;
