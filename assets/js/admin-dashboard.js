// Admin Dashboard Module
import { db } from './firebase-config.js';
import { collection, getDocs, query, limit, orderBy } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js";
import { protectPage, logout, getCurrentUser } from './auth.js';
import logger from './logger.js';
import { formatDate } from './main.js';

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

// Load dashboard data
document.addEventListener('DOMContentLoaded', async () => {
    await loadStatistics();
    await loadRecentShops();
});

/**
 * Load dashboard statistics
 */
async function loadStatistics() {
    try {
        // Get counts from Firestore
        const shopsSnapshot = await getDocs(collection(db, 'shops'));
        const offersSnapshot = await getDocs(collection(db, 'offers'));
        const categoriesSnapshot = await getDocs(collection(db, 'categories'));
        const floorsSnapshot = await getDocs(collection(db, 'floors'));

        const shops = shopsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const offers = offersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        document.getElementById('totalShops').textContent = shops.length;
        document.getElementById('totalOffers').textContent = offers.filter(o => o.status === 'active').length;
        document.getElementById('totalCategories').textContent = categoriesSnapshot.size;
        document.getElementById('totalFloors').textContent = floorsSnapshot.size;

        // Also update localStorage for backward compatibility with other pages
        localStorage.setItem('shops', JSON.stringify(shops));
        localStorage.setItem('offers', JSON.stringify(offers));
        localStorage.setItem('categories', JSON.stringify(categoriesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))));
        localStorage.setItem('floors', JSON.stringify(floorsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))));

        await logger.info('DASHBOARD_STATS_LOADED', 'Dashboard statistics loaded successfully from Firestore');
    } catch (error) {
        await logger.error('DASHBOARD_STATS_ERROR', 'Failed to load dashboard statistics', error);
        console.error('Error loading statistics:', error);
    }
}

/**
 * Load recent shops
 */
async function loadRecentShops() {
    try {
        // Get recent shops from Firestore
        const shopsQuery = query(
            collection(db, 'shops'),
            orderBy('createdAt', 'desc'),
            limit(5)
        );
        const shopsSnapshot = await getDocs(shopsQuery);
        const recentShops = shopsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        const tableBody = document.getElementById('recentShopsTable');
        
        if (recentShops.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center">No shops available. Add your first shop!</td>
                </tr>
            `;
            return;
        }

        tableBody.innerHTML = recentShops.map(shop => `
            <tr>
                <td>${shop.name || 'N/A'}</td>
                <td>${shop.category || 'N/A'}</td>
                <td>${shop.floor || 'N/A'}</td>
                <td>
                    <span style="color: ${shop.status === 'active' ? 'var(--success-color)' : 'var(--warning-color)'}">
                        ${shop.status || 'N/A'}
                    </span>
                </td>
                <td>
                    <div class="action-btns">
                        <a href="manage-shops.html?edit=${shop.id}" class="btn btn-sm btn-primary btn-icon">
                            <i class="fas fa-edit"></i>
                        </a>
                    </div>
                </td>
            </tr>
        `).join('');

        await logger.info('DASHBOARD_RECENT_SHOPS_LOADED', 'Recent shops loaded successfully from Firestore');
    } catch (error) {
        await logger.error('DASHBOARD_RECENT_SHOPS_ERROR', 'Failed to load recent shops', error);
        console.error('Error loading recent shops:', error);
        
        // Show error message in table
        const tableBody = document.getElementById('recentShopsTable');
        tableBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center" style="color: var(--danger-color)">
                    Error loading shops. Please check console for details.
                </td>
            </tr>
        `;
    }
}
