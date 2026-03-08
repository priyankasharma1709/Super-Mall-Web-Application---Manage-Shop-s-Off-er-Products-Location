// Floors Page Module
import logger from './logger.js';

let allFloors = [];
let allShops = [];

// Initialize page
document.addEventListener('DOMContentLoaded', async () => {
    await loadData();
    await displayFloors();
});

/**
 * Load all required data
 */
async function loadData() {
    allFloors = JSON.parse(localStorage.getItem('floors') || '[]');
    allShops = JSON.parse(localStorage.getItem('shops') || '[]').filter(s => s.status === 'active');
    
    // Sort floors by number
    allFloors.sort((a, b) => a.number - b.number);
}

/**
 * Display floors
 */
async function displayFloors() {
    const grid = document.getElementById('floorsGrid');
    
    if (allFloors.length === 0) {
        grid.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <i class="fas fa-building"></i>
                <h3>No floors found</h3>
                <p>Floor information will appear here</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = allFloors.map(floor => {
        const floorShops = allShops.filter(shop => shop.floor === floor.name);
        
        return `
            <div class="floor-card">
                <h3>${floor.name}</h3>
                <span class="floor-number">Floor ${floor.number}</span>
                ${floor.description ? `
                    <p class="floor-description">${floor.description}</p>
                ` : ''}
                <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 1rem;">
                    <span style="color: var(--text-color);">
                        <i class="fas fa-store"></i> ${floorShops.length} shops
                    </span>
                    <button class="btn btn-primary btn-sm" onclick="window.viewFloorShops('${floor.id}')">
                        <i class="fas fa-eye"></i> View Shops
                    </button>
                </div>
            </div>
        `;
    }).join('');

    await logger.info('FLOORS_DISPLAYED', `Displayed ${allFloors.length} floors`);
}

/**
 * View shops on a floor
 */
function viewFloorShops(floorId) {
    const floor = allFloors.find(f => f.id === floorId);
    if (!floor) return;

    const floorShops = allShops.filter(shop => shop.floor === floor.name);
    
    if (floorShops.length === 0) {
        alert(`No shops found on ${floor.name}`);
        return;
    }
    
    // Store filter and redirect to shops page
    sessionStorage.setItem('floorFilter', floor.name);
    window.location.href = 'shops.html';
    
    logger.logUserAction('VIEW_FLOOR_SHOPS', `Viewed shops on floor: ${floor.name}`);
}

// Make functions globally available
window.viewFloorShops = viewFloorShops;
