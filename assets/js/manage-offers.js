// Manage Offers Module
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
    await loadShops();
    await loadOffers();
    setMinDate();
});

// Form submission
const offerForm = document.getElementById('offerForm');
offerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveOffer();
});

// Reset button
const resetBtn = document.getElementById('resetBtn');
resetBtn.addEventListener('click', () => {
    resetForm();
});

/**
 * Set minimum date to today
 */
function setMinDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('validFrom').setAttribute('min', today);
    document.getElementById('validUntil').setAttribute('min', today);
}

/**
 * Load shops for dropdown
 */
async function loadShops() {
    try {
        const shopsSnapshot = await getDocs(collection(db, 'shops'));
        const shops = shopsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const shopSelect = document.getElementById('shopName');
        
        shopSelect.innerHTML = '<option value="">Select Shop</option>' +
            shops.filter(shop => shop.status === 'active')
                .map(shop => `<option value="${shop.name}">${shop.name}</option>`).join('');
    } catch (error) {
        await logger.error('LOAD_SHOPS_ERROR', 'Failed to load shops', error);
        console.error('Error loading shops:', error);
    }
}

/**
 * Load all offers
 */
async function loadOffers() {
    try {
        const offersSnapshot = await getDocs(collection(db, 'offers'));
        const offers = offersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const tableBody = document.getElementById('offersTable');
        
        if (offers.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center">No offers available. Create your first offer!</td>
                </tr>
            `;
            return;
        }

        tableBody.innerHTML = offers.map(offer => `
            <tr>
                <td>${offer.title}</td>
                <td>${offer.shopName}</td>
                <td>${offer.discount}%</td>
                <td>${formatDate(offer.validFrom)}</td>
                <td>${formatDate(offer.validUntil)}</td>
                <td>
                    <span style="color: ${getStatusColor(offer.status)}">
                        ${offer.status}
                    </span>
                </td>
                <td>
                    <div class="action-btns">
                        <button class="btn btn-sm btn-primary btn-icon" onclick="window.editOffer('${offer.id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-danger btn-icon" onclick="window.deleteOffer('${offer.id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');

        await logger.info('OFFERS_LOADED', `Loaded ${offers.length} offers from Firestore`);
    } catch (error) {
        await logger.error('LOAD_OFFERS_ERROR', 'Failed to load offers', error);
        console.error('Error loading offers:', error);
    }
}

/**
 * Save offer (create or update)
 */
async function saveOffer() {
    try {
        const offerId = document.getElementById('offerId').value || `offer_${Date.now()}`;
        const offerData = {
            title: document.getElementById('offerTitle').value.trim(),
            shopName: document.getElementById('shopName').value,
            discount: parseInt(document.getElementById('discount').value),
            validFrom: document.getElementById('validFrom').value,
            validUntil: document.getElementById('validUntil').value,
            status: document.getElementById('offerStatus').value,
            description: document.getElementById('offerDescription').value.trim(),
            updatedAt: new Date().toISOString()
        };

        // Validate dates
        if (new Date(offerData.validFrom) > new Date(offerData.validUntil)) {
            showAlert('Valid From date must be before Valid Until date', 'danger');
            return;
        }

        // Check if we're updating or creating
        const isUpdate = document.getElementById('offerId').value !== '';
        
        if (!isUpdate) {
            offerData.createdAt = new Date().toISOString();
        }

        // Save to Firestore
        await setDoc(doc(db, 'offers', offerId), offerData, { merge: true });

        if (isUpdate) {
            await logger.success('OFFER_UPDATED', `Offer "${offerData.title}" updated successfully`);
            showAlert('Offer updated successfully!', 'success');
        } else {
            await logger.success('OFFER_CREATED', `Offer "${offerData.title}" created successfully`);
            showAlert('Offer created successfully!', 'success');
        }

        resetForm();
        await loadOffers();
    } catch (error) {
        await logger.error('SAVE_OFFER_ERROR', 'Failed to save offer', error);
        console.error('Error saving offer:', error);
        showAlert('Failed to save offer. Please try again.', 'danger');
    }
}

/**
 * Load offer for editing
 */
async function loadOfferForEdit(offerId) {
    try {
        const offersSnapshot = await getDocs(collection(db, 'offers'));
        const offers = offersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const offer = offers.find(o => o.id === offerId);
        
        if (offer) {
            document.getElementById('offerId').value = offer.id;
            document.getElementById('offerTitle').value = offer.title;
            document.getElementById('shopName').value = offer.shopName;
            document.getElementById('discount').value = offer.discount;
            document.getElementById('validFrom').value = offer.validFrom;
            document.getElementById('validUntil').value = offer.validUntil;
            document.getElementById('offerStatus').value = offer.status;
            document.getElementById('offerDescription').value = offer.description || '';
            
            document.getElementById('formTitle').textContent = 'Edit Offer';
            document.querySelector('form button[type="submit"]').innerHTML = '<i class="fas fa-save"></i> Update Offer';
            
            // Scroll to form
            document.querySelector('.form-section').scrollIntoView({ behavior: 'smooth' });
        }
    } catch (error) {
        console.error('Error loading offer for edit:', error);
        await logger.error('LOAD_OFFER_EDIT_ERROR', 'Failed to load offer for editing', error);
        showAlert('Failed to load offer for editing.', 'danger');
    }
}

/**
 * Delete offer
 */
async function deleteOffer(offerId) {
    if (!confirm('Are you sure you want to delete this offer?')) {
        return;
    }

    try {
        // Get offer name before deleting
        const offersSnapshot = await getDocs(collection(db, 'offers'));
        const offers = offersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const offer = offers.find(o => o.id === offerId);
        
        // Delete from Firestore
        await deleteDoc(doc(db, 'offers', offerId));
        
        await logger.success('OFFER_DELETED', `Offer "${offer?.title}" deleted successfully`);
        showAlert('Offer deleted successfully!', 'success');
        await loadOffers();
    } catch (error) {
        await logger.error('DELETE_OFFER_ERROR', 'Failed to delete offer', error);
        console.error('Error deleting offer:', error);
        showAlert('Failed to delete offer. Please try again.', 'danger');
    }
}

/**
 * Reset form
 */
function resetForm() {
    offerForm.reset();
    document.getElementById('offerId').value = '';
    document.getElementById('formTitle').textContent = 'Add New Offer';
    document.querySelector('form button[type="submit"]').innerHTML = '<i class="fas fa-save"></i> Save Offer';
}

/**
 * Show alert message
 */
function showAlert(message, type) {
    const alertDiv = document.getElementById(`${type}Alert`);
    alertDiv.textContent = message;
    alertDiv.classList.add('show');
    
    setTimeout(() => {
        alertDiv.classList.remove('show');
    }, 5000);
}

/**
 * Format date
 */
function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
    });
}

/**
 * Get status color
 */
function getStatusColor(status) {
    const colors = {
        'active': 'var(--success-color)',
        'inactive': 'var(--warning-color)',
        'expired': 'var(--danger-color)'
    };
    return colors[status] || 'var(--text-color)';
}

// Make functions globally available
window.editOffer = loadOfferForEdit;
window.deleteOffer = deleteOffer;
