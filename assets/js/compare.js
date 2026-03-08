// Compare Shops Module
import logger from './logger.js';

let compareList = [];
let allShops = [];
let allOffers = [];

// Initialize page
document.addEventListener('DOMContentLoaded', async () => {
    await loadData();
    await displayComparison();
});

/**
 * Load all required data
 */
async function loadData() {
    compareList = JSON.parse(sessionStorage.getItem('compareShops') || '[]');
    allShops = JSON.parse(localStorage.getItem('shops') || '[]');
    allOffers = JSON.parse(localStorage.getItem('offers') || '[]');
}

/**
 * Display comparison
 */
async function displayComparison() {
    const container = document.getElementById('compareContainer');
    const comparisonTable = document.getElementById('comparisonTable');
    
    // Create 3 slots
    const slotsHtml = [1, 2, 3].map(index => {
        const shopId = compareList[index - 1];
        
        if (shopId) {
            const shop = allShops.find(s => s.id === shopId);
            if (shop) {
                return `
                    <div class="compare-slot filled">
                        <div class="shop-card-header">
                            <i class="fas fa-store"></i>
                            <h3>${shop.name}</h3>
                            <p>${shop.category}</p>
                        </div>
                        <div style="margin-top: 1rem;">
                            <button class="btn btn-danger btn-sm" onclick="window.removeFromCompare('${shopId}')">
                                <i class="fas fa-times"></i> Remove
                            </button>
                        </div>
                    </div>
                `;
            }
        }
        
        return `
            <div class="compare-slot">
                <div class="compare-slot-empty">
                    <i class="fas fa-plus-circle"></i>
                    <h3>Add Shop ${index}</h3>
                    <p>Go to Shops page to add</p>
                    <a href="shops.html" class="btn btn-primary btn-sm" style="margin-top: 1rem;">
                        <i class="fas fa-search"></i> Browse Shops
                    </a>
                </div>
            </div>
        `;
    }).join('');
    
    container.innerHTML = slotsHtml;
    
    // Show comparison table if at least 2 shops
    if (compareList.length >= 2) {
        showComparisonTable();
        comparisonTable.style.display = 'block';
    } else {
        comparisonTable.style.display = 'none';
    }
    
    await logger.info('COMPARISON_DISPLAYED', `Comparing ${compareList.length} shops`);
}

/**
 * Show detailed comparison table
 */
function showComparisonTable() {
    const shops = compareList.map(id => allShops.find(s => s.id === id)).filter(Boolean);
    
    // Update headers
    shops.forEach((shop, index) => {
        const header = document.getElementById(`shop${index + 1}Header`);
        if (header) {
            header.textContent = shop.name;
            header.style.display = 'table-cell';
        }
    });
    
    // Hide unused headers
    for (let i = shops.length; i < 3; i++) {
        const header = document.getElementById(`shop${i + 1}Header`);
        if (header) {
            header.style.display = 'none';
        }
    }
    
    // Build comparison rows
    const tbody = document.getElementById('comparisonBody');
    const features = [
        { label: 'Owner', key: 'ownerName' },
        { label: 'Category', key: 'category' },
        { label: 'Floor', key: 'floor' },
        { label: 'Location', key: 'location' },
        { label: 'Contact', key: 'contact' },
        { label: 'Email', key: 'email' },
        { label: 'Status', key: 'status' },
        { label: 'Description', key: 'description' }
    ];
    
    tbody.innerHTML = features.map(feature => {
        let row = `<tr><td><strong>${feature.label}</strong></td>`;
        
        shops.forEach(shop => {
            let value = shop[feature.key] || '-';
            
            if (feature.key === 'status') {
                value = `<span class="status-badge status-${value}">${value.toUpperCase()}</span>`;
            }
            
            row += `<td>${value}</td>`;
        });
        
        // Add empty cells for missing shops
        for (let i = shops.length; i < 3; i++) {
            row += `<td style="display: none;"></td>`;
        }
        
        row += '</tr>';
        return row;
    }).join('');
    
    // Add active offers row
    let offersRow = '<tr><td><strong>Active Offers</strong></td>';
    shops.forEach(shop => {
        const shopOffers = allOffers.filter(o => 
            o.shopName === shop.name && 
            o.status === 'active' &&
            new Date(o.validUntil) >= new Date()
        );
        
        if (shopOffers.length > 0) {
            const offersList = shopOffers.map(o => 
                `${o.discount}% off - ${o.title}`
            ).join('<br>');
            offersRow += `<td>${offersList}</td>`;
        } else {
            offersRow += '<td>No active offers</td>';
        }
    });
    
    // Add empty cells for missing shops
    for (let i = shops.length; i < 3; i++) {
        offersRow += `<td style="display: none;"></td>`;
    }
    
    offersRow += '</tr>';
    tbody.innerHTML += offersRow;
}

/**
 * Remove shop from comparison
 */
async function removeFromCompare(shopId) {
    compareList = compareList.filter(id => id !== shopId);
    sessionStorage.setItem('compareShops', JSON.stringify(compareList));
    
    await logger.logUserAction('REMOVE_FROM_COMPARE', `Removed shop from comparison`);
    await displayComparison();
}

/**
 * Clear all comparisons
 */
async function clearComparison() {
    if (confirm('Are you sure you want to clear all comparisons?')) {
        sessionStorage.removeItem('compareShops');
        compareList = [];
        
        await logger.logUserAction('CLEAR_COMPARISON', 'Cleared all shop comparisons');
        await displayComparison();
    }
}

// Make functions globally available
window.removeFromCompare = removeFromCompare;
window.clearComparison = clearComparison;
