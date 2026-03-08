// Shops Page Module
import logger from './logger.js';

let allShops = [];
let categories = [];
let floors = [];

// Initialize page
document.addEventListener('DOMContentLoaded', async () => {
    await loadData();
    await displayShops(allShops);
    setupFilters();
});

/**
 * Load all required data
 */
async function loadData() {
    allShops = JSON.parse(localStorage.getItem('shops') || '[]').filter(s => s.status === 'active');
    categories = JSON.parse(localStorage.getItem('categories') || '[]');
    floors = JSON.parse(localStorage.getItem('floors') || '[]');
    
    // Populate filter dropdowns
    const categorySelect = document.getElementById('filterCategory');
    categorySelect.innerHTML = '<option value="">All Categories</option>' +
        categories.map(cat => `<option value="${cat.name}">${cat.name}</option>`).join('');
    
    const floorSelect = document.getElementById('filterFloor');
    floorSelect.innerHTML = '<option value="">All Floors</option>' +
        floors.map(floor => `<option value="${floor.name}">${floor.name}</option>`).join('');
}

/**
 * Display shops
 */
async function displayShops(shops) {
    const grid = document.getElementById('shopsGrid');
    
    if (shops.length === 0) {
        grid.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <i class="fas fa-store"></i>
                <h3>No shops found</h3>
                <p>Try adjusting your filters or check back later</p>
            </div>
        `;
        await logger.info('SHOPS_DISPLAYED', 'No shops match current filters');
        return;
    }

    grid.innerHTML = shops.map(shop => `
        <div class="shop-card">
            <div class="shop-card-header">
                <i class="fas fa-store"></i>
                <h3>${shop.name}</h3>
                <p>${shop.category}</p>
            </div>
            <div class="shop-card-body">
                <div class="shop-info">
                    <div class="shop-info-item">
                        <i class="fas fa-user"></i>
                        <span>${shop.ownerName}</span>
                    </div>
                    <div class="shop-info-item">
                        <i class="fas fa-map-marker-alt"></i>
                        <span>${shop.location} - ${shop.floor}</span>
                    </div>
                    <div class="shop-info-item">
                        <i class="fas fa-phone"></i>
                        <span>${shop.contact}</span>
                    </div>
                    ${shop.email ? `
                        <div class="shop-info-item">
                            <i class="fas fa-envelope"></i>
                            <span>${shop.email}</span>
                        </div>
                    ` : ''}
                </div>
                ${shop.description ? `
                    <p style="color: var(--text-color); margin-top: 1rem;">${shop.description}</p>
                ` : ''}
            </div>
            <div class="shop-card-footer">
                <button class="btn btn-primary btn-sm" onclick="window.viewShopDetails('${shop.id}')">
                    <i class="fas fa-info-circle"></i> Details
                </button>
                <button class="btn btn-secondary btn-sm" onclick="window.addToCompare('${shop.id}')">
                    <i class="fas fa-balance-scale"></i> Compare
                </button>
            </div>
        </div>
    `).join('');

    await logger.info('SHOPS_DISPLAYED', `Displayed ${shops.length} shops`);
}

/**
 * Setup filter functionality
 */
function setupFilters() {
    const searchInput = document.getElementById('searchShop');
    const categorySelect = document.getElementById('filterCategory');
    const floorSelect = document.getElementById('filterFloor');
    const resetBtn = document.getElementById('resetFilters');

    // Search filter
    searchInput.addEventListener('input', applyFilters);
    
    // Category filter
    categorySelect.addEventListener('change', applyFilters);
    
    // Floor filter
    floorSelect.addEventListener('change', applyFilters);
    
    // Reset filters
    resetBtn.addEventListener('click', () => {
        searchInput.value = '';
        categorySelect.value = '';
        floorSelect.value = '';
        applyFilters();
    });
}

/**
 * Apply all filters
 */
async function applyFilters() {
    const searchTerm = document.getElementById('searchShop').value.toLowerCase();
    const selectedCategory = document.getElementById('filterCategory').value;
    const selectedFloor = document.getElementById('filterFloor').value;

    let filtered = allShops;

    // Apply search filter
    if (searchTerm) {
        filtered = filtered.filter(shop =>
            shop.name.toLowerCase().includes(searchTerm) ||
            shop.ownerName.toLowerCase().includes(searchTerm) ||
            (shop.description && shop.description.toLowerCase().includes(searchTerm))
        );
    }

    // Apply category filter
    if (selectedCategory) {
        filtered = filtered.filter(shop => shop.category === selectedCategory);
    }

    // Apply floor filter
    if (selectedFloor) {
        filtered = filtered.filter(shop => shop.floor === selectedFloor);
    }

    await logger.logUserAction('FILTER_APPLIED', `Filters: search="${searchTerm}", category="${selectedCategory}", floor="${selectedFloor}"`);
    await displayShops(filtered);
}

/**
 * View shop details
 */
function viewShopDetails(shopId) {
    const shop = allShops.find(s => s.id === shopId);
    if (shop) {
        alert(`Shop: ${shop.name}\n\nOwner: ${shop.ownerName}\nCategory: ${shop.category}\nFloor: ${shop.floor}\nLocation: ${shop.location}\nContact: ${shop.contact}\n${shop.email ? 'Email: ' + shop.email : ''}\n\n${shop.description || ''}`);
        logger.logUserAction('VIEW_SHOP_DETAILS', `Viewed details for shop: ${shop.name}`);
    }
}

/**
 * Add shop to comparison
 */
function addToCompare(shopId) {
    const compareList = JSON.parse(sessionStorage.getItem('compareShops') || '[]');
    
    if (compareList.includes(shopId)) {
        alert('This shop is already in your comparison list!');
        return;
    }
    
    if (compareList.length >= 3) {
        alert('You can only compare up to 3 shops. Please remove one to add another.');
        return;
    }
    
    compareList.push(shopId);
    sessionStorage.setItem('compareShops', JSON.stringify(compareList));
    
    const shop = allShops.find(s => s.id === shopId);
    alert(`${shop.name} added to comparison! Go to Compare page to view.`);
    logger.logUserAction('ADD_TO_COMPARE', `Added shop ${shop.name} to comparison`);
}

// Make functions globally available
window.viewShopDetails = viewShopDetails;
window.addToCompare = addToCompare;
