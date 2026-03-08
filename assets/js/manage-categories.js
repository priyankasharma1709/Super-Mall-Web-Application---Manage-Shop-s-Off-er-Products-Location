// Manage Categories Module
import { db } from './firebase-config.js';
import { collection, getDocs, doc, setDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js";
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

// Initialize page
document.addEventListener('DOMContentLoaded', async () => {
    await initializeDefaultCategories();
    await loadCategories();
});

// Form submission
const categoryForm = document.getElementById('categoryForm');
categoryForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveCategory();
});

// Reset button
const resetBtn = document.getElementById('resetBtn');
resetBtn.addEventListener('click', () => {
    resetForm();
});

/**
 * Initialize default categories if none exist
 */
async function initializeDefaultCategories() {
    try {
        const categoriesSnapshot = await getDocs(collection(db, 'categories'));
        
        if (categoriesSnapshot.empty) {
            const defaultCategories = [
                { id: 'cat_1', name: 'Fashion & Apparel', icon: 'fas fa-tshirt', description: 'Clothing, accessories, and fashion items' },
                { id: 'cat_2', name: 'Electronics', icon: 'fas fa-laptop', description: 'Electronic devices and gadgets' },
                { id: 'cat_3', name: 'Food & Beverages', icon: 'fas fa-utensils', description: 'Restaurants, cafes, and food courts' },
                { id: 'cat_4', name: 'Books & Stationery', icon: 'fas fa-book', description: 'Books, office supplies, and stationery' },
                { id: 'cat_5', name: 'Sports & Fitness', icon: 'fas fa-dumbbell', description: 'Sports equipment and fitness gear' },
                { id: 'cat_6', name: 'Home & Decor', icon: 'fas fa-couch', description: 'Furniture and home decoration items' },
                { id: 'cat_7', name: 'Beauty & Personal Care', icon: 'fas fa-spa', description: 'Cosmetics, skincare, and personal care' },
                { id: 'cat_8', name: 'Jewelry & Watches', icon: 'fas fa-gem', description: 'Jewelry, watches, and accessories' }
            ];
            
            for (const cat of defaultCategories) {
                await setDoc(doc(db, 'categories', cat.id), {
                    ...cat,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                });
            }
            
            await logger.info('DEFAULT_CATEGORIES_INITIALIZED', 'Default categories created in Firestore');
        }
    } catch (error) {
        console.error('Error initializing default categories:', error);
        await logger.error('INIT_CATEGORIES_ERROR', 'Failed to initialize default categories', error);
    }
}

/**
 * Load all categories
 */
async function loadCategories() {
    try {
        const categoriesSnapshot = await getDocs(collection(db, 'categories'));
        const categories = categoriesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const grid = document.getElementById('categoriesGrid');
        
        if (categories.length === 0) {
            grid.innerHTML = '<p class="text-center">No categories available.</p>';
            return;
        }

        grid.innerHTML = categories.map(category => `
            <div class="action-card" style="position: relative;">
                <i class="${category.icon} fa-2x"></i>
                <span>${category.name}</span>
                <div style="display: flex; gap: 0.5rem; margin-top: 1rem;">
                    <button class="btn btn-sm btn-primary" onclick="window.editCategory('${category.id}')" style="background: white; color: var(--primary-color);">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="window.deleteCategory('${category.id}')" style="background: white; color: var(--danger-color);">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');

        await logger.info('CATEGORIES_LOADED', `Loaded ${categories.length} categories from Firestore`);
    } catch (error) {
        await logger.error('LOAD_CATEGORIES_ERROR', 'Failed to load categories', error);
        console.error('Error loading categories:', error);
    }
}

/**
 * Save category (create or update)
 */
async function saveCategory() {
    try {
        const categoryId = document.getElementById('categoryId').value || `cat_${Date.now()}`;
        const categoryData = {
            name: document.getElementById('categoryName').value.trim(),
            icon: document.getElementById('categoryIcon').value.trim(),
            description: document.getElementById('categoryDescription').value.trim(),
            updatedAt: new Date().toISOString()
        };

        // Check if we're updating or creating
        const isUpdate = document.getElementById('categoryId').value !== '';
        
        if (!isUpdate) {
            categoryData.createdAt = new Date().toISOString();
        }

        // Save to Firestore
        await setDoc(doc(db, 'categories', categoryId), categoryData, { merge: true });

        if (isUpdate) {
            await logger.success('CATEGORY_UPDATED', `Category "${categoryData.name}" updated successfully`);
            showAlert('Category updated successfully!', 'success');
        } else {
            await logger.success('CATEGORY_CREATED', `Category "${categoryData.name}" created successfully`);
            showAlert('Category created successfully!', 'success');
        }

        resetForm();
        await loadCategories();
    } catch (error) {
        await logger.error('SAVE_CATEGORY_ERROR', 'Failed to save category', error);
        console.error('Error saving category:', error);
        showAlert('Failed to save category. Please try again.', 'danger');
    }
}

/**
 * Load category for editing
 */
async function loadCategoryForEdit(categoryId) {
    try {
        const categoriesSnapshot = await getDocs(collection(db, 'categories'));
        const categories = categoriesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const category = categories.find(c => c.id === categoryId);
        
        if (category) {
            document.getElementById('categoryId').value = category.id;
            document.getElementById('categoryName').value = category.name;
            document.getElementById('categoryIcon').value = category.icon;
            document.getElementById('categoryDescription').value = category.description || '';
            
            document.getElementById('formTitle').textContent = 'Edit Category';
            document.querySelector('form button[type="submit"]').innerHTML = '<i class="fas fa-save"></i> Update Category';
            
            // Scroll to form
            document.querySelector('.form-section').scrollIntoView({ behavior: 'smooth' });
        }
    } catch (error) {
        console.error('Error loading category for edit:', error);
        await logger.error('LOAD_CATEGORY_EDIT_ERROR', 'Failed to load category for editing', error);
    }
}

/**
 * Delete category
 */
async function deleteCategory(categoryId) {
    if (!confirm('Are you sure you want to delete this category?')) {
        return;
    }

    try {
        // Get category name before deleting
        const categoriesSnapshot = await getDocs(collection(db, 'categories'));
        const categories = categoriesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const category = categories.find(c => c.id === categoryId);
        
        // Delete from Firestore
        await deleteDoc(doc(db, 'categories', categoryId));
        
        await logger.success('CATEGORY_DELETED', `Category "${category?.name}" deleted successfully`);
        showAlert('Category deleted successfully!', 'success');
        await loadCategories();
    } catch (error) {
        await logger.error('DELETE_CATEGORY_ERROR', 'Failed to delete category', error);
        console.error('Error deleting category:', error);
        showAlert('Failed to delete category. Please try again.', 'danger');
    }
}

/**
 * Reset form
 */
function resetForm() {
    categoryForm.reset();
    document.getElementById('categoryId').value = '';
    document.getElementById('formTitle').textContent = 'Add New Category';
    document.querySelector('form button[type="submit"]').innerHTML = '<i class="fas fa-save"></i> Save Category';
}

// Make functions globally available
window.editCategory = loadCategoryForEdit;
window.deleteCategory = deleteCategory;
