// Categories Page Module
import logger from './logger.js';

let allCategories = [];
let allShops = [];

// Initialize page
document.addEventListener('DOMContentLoaded', async () => {
    await loadData();
    await displayCategories();
});

/**
 * Load all required data
 */
async function loadData() {
    allCategories = JSON.parse(localStorage.getItem('categories') || '[]');
    allShops = JSON.parse(localStorage.getItem('shops') || '[]').filter(s => s.status === 'active');
}

/**
 * Display categories
 */
async function displayCategories() {
    const grid = document.getElementById('categoriesGrid');
    
    if (allCategories.length === 0) {
        grid.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <i class="fas fa-th-large"></i>
                <h3>No categories found</h3>
                <p>Categories will appear here once added</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = allCategories.map(category => {
        const shopCount = allShops.filter(shop => shop.category === category.name).length;
        
        return `
            <a href="#" class="category-card" onclick="window.viewCategoryShops('${category.id}'); return false;">
                <i class="${category.icon} fa-3x"></i>
                <h3>${category.name}</h3>
                <p class="shop-count">${shopCount} ${shopCount === 1 ? 'shop' : 'shops'}</p>
            </a>
        `;
    }).join('');

    await logger.info('CATEGORIES_DISPLAYED', `Displayed ${allCategories.length} categories`);
}

/**
 * View shops in a category
 */
function viewCategoryShops(categoryId) {
    const category = allCategories.find(c => c.id === categoryId);
    if (!category) return;

    const categoryShops = allShops.filter(shop => shop.category === category.name);
    
    const section = document.getElementById('categoryShopsSection');
    const title = document.getElementById('categoryTitle');
    const grid = document.getElementById('categoryShopsGrid');
    
    title.textContent = `${category.name} (${categoryShops.length} shops)`;
    
    if (categoryShops.length === 0) {
        grid.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <i class="fas fa-store"></i>
                <h3>No shops in this category</h3>
                <p>Check back later for new shops</p>
            </div>
        `;
    } else {
        grid.innerHTML = categoryShops.map(shop => `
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
    }
    
    section.style.display = 'block';
    section.scrollIntoView({ behavior: 'smooth' });
    
    logger.logUserAction('VIEW_CATEGORY', `Viewed category: ${category.name}`);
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
window.viewCategoryShops = viewCategoryShops;
window.viewShopDetails = viewShopDetails;
window.addToCompare = addToCompare;
