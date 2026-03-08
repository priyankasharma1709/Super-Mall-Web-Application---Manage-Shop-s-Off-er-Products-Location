// Offers Page Module
import logger from './logger.js';

let allOffers = [];
let shops = [];

// Initialize page
document.addEventListener('DOMContentLoaded', async () => {
    await loadData();
    await displayOffers(allOffers);
    setupFilters();
});

/**
 * Load all required data
 */
async function loadData() {
    allOffers = JSON.parse(localStorage.getItem('offers') || '[]');
    shops = JSON.parse(localStorage.getItem('shops') || '[]');
    
    // Populate shop filter
    const shopSelect = document.getElementById('filterShop');
    shopSelect.innerHTML = '<option value="">All Shops</option>' +
        shops.map(shop => `<option value="${shop.name}">${shop.name}</option>`).join('');
}

/**
 * Display offers
 */
async function displayOffers(offers) {
    const grid = document.getElementById('offersGrid');
    
    if (offers.length === 0) {
        grid.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <i class="fas fa-tags"></i>
                <h3>No offers found</h3>
                <p>Check back later for exciting deals and discounts</p>
            </div>
        `;
        await logger.info('OFFERS_DISPLAYED', 'No offers match current filters');
        return;
    }

    grid.innerHTML = offers.map(offer => {
        const isExpired = new Date(offer.validUntil) < new Date();
        const status = isExpired ? 'expired' : offer.status;
        
        return `
            <div class="offer-card">
                <div class="offer-badge">${offer.discount}% OFF</div>
                <div class="offer-card-body">
                    <h3>${offer.title}</h3>
                    <div class="offer-shop">
                        <i class="fas fa-store"></i>
                        <span>${offer.shopName}</span>
                    </div>
                    ${offer.description ? `
                        <div class="offer-description">${offer.description}</div>
                    ` : ''}
                    <div class="offer-details">
                        <div class="offer-detail-item">
                            <i class="fas fa-calendar-alt"></i>
                            <span>Valid from: ${formatDate(offer.validFrom)}</span>
                        </div>
                        <div class="offer-detail-item">
                            <i class="fas fa-calendar-times"></i>
                            <span>Valid until: ${formatDate(offer.validUntil)}</span>
                        </div>
                        <div class="offer-detail-item">
                            <i class="fas fa-info-circle"></i>
                            <span class="status-badge status-${status}">${status.toUpperCase()}</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    await logger.info('OFFERS_DISPLAYED', `Displayed ${offers.length} offers`);
}

/**
 * Setup filter functionality
 */
function setupFilters() {
    const searchInput = document.getElementById('searchOffer');
    const shopSelect = document.getElementById('filterShop');
    const statusSelect = document.getElementById('filterStatus');
    const resetBtn = document.getElementById('resetFilters');

    // Search filter
    searchInput.addEventListener('input', applyFilters);
    
    // Shop filter
    shopSelect.addEventListener('change', applyFilters);
    
    // Status filter
    statusSelect.addEventListener('change', applyFilters);
    
    // Reset filters
    resetBtn.addEventListener('click', () => {
        searchInput.value = '';
        shopSelect.value = '';
        statusSelect.value = '';
        applyFilters();
    });
}

/**
 * Apply all filters
 */
async function applyFilters() {
    const searchTerm = document.getElementById('searchOffer').value.toLowerCase();
    const selectedShop = document.getElementById('filterShop').value;
    const selectedStatus = document.getElementById('filterStatus').value;

    let filtered = allOffers;

    // Apply search filter
    if (searchTerm) {
        filtered = filtered.filter(offer =>
            offer.title.toLowerCase().includes(searchTerm) ||
            offer.shopName.toLowerCase().includes(searchTerm) ||
            (offer.description && offer.description.toLowerCase().includes(searchTerm))
        );
    }

    // Apply shop filter
    if (selectedShop) {
        filtered = filtered.filter(offer => offer.shopName === selectedShop);
    }

    // Apply status filter
    if (selectedStatus) {
        filtered = filtered.filter(offer => {
            const isExpired = new Date(offer.validUntil) < new Date();
            const status = isExpired ? 'expired' : offer.status;
            return status === selectedStatus;
        });
    }

    await logger.logUserAction('FILTER_APPLIED', `Offer filters: search="${searchTerm}", shop="${selectedShop}", status="${selectedStatus}"`);
    await displayOffers(filtered);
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
