// Home Page Module - Display statistics from Firebase
import { db } from './firebase-config.js';
import { collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js";
import logger from './logger.js';

// Load statistics when page loads
document.addEventListener('DOMContentLoaded', async () => {
    await loadHomeStatistics();
});

/**
 * Load and display statistics on home page
 */
async function loadHomeStatistics() {
    try {
        // Get counts from Firestore
        const shopsSnapshot = await getDocs(collection(db, 'shops'));
        const offersSnapshot = await getDocs(collection(db, 'offers'));
        const categoriesSnapshot = await getDocs(collection(db, 'categories'));
        const floorsSnapshot = await getDocs(collection(db, 'floors'));

        const shops = shopsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const offers = offersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const activeOffers = offers.filter(o => o.status === 'active');

        // Update statistics section with counters
        const homeShopsCount = document.getElementById('homeShopsCount');
        const homeOffersCount = document.getElementById('homeOffersCount');
        const homeCategoriesCount = document.getElementById('homeCategoriesCount');
        const homeFloorsCount = document.getElementById('homeFloorsCount');

        if (homeShopsCount) animateCounter(homeShopsCount, shops.length);
        if (homeOffersCount) animateCounter(homeOffersCount, activeOffers.length);
        if (homeCategoriesCount) animateCounter(homeCategoriesCount, categoriesSnapshot.size);
        if (homeFloorsCount) animateCounter(homeFloorsCount, floorsSnapshot.size);

        // Update feature cards with real counts
        updateFeatureCard('Multiple Shops', `Explore ${shops.length} shops and merchants in one place`);
        updateFeatureCard('Best Offers', `Get exclusive deals - ${activeOffers.length} active offers now!`);
        updateFeatureCard('Compare Products', `Compare features and prices across ${shops.length} shops`);

        // Store in localStorage for other pages to use
        localStorage.setItem('shops', JSON.stringify(shops));
        localStorage.setItem('offers', JSON.stringify(offers));
        localStorage.setItem('categories', JSON.stringify(categoriesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))));
        localStorage.setItem('floors', JSON.stringify(floorsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))));

        await logger.info('HOME_STATS_LOADED', 'Home page statistics loaded successfully', {
            shopsCount: shops.length,
            offersCount: activeOffers.length,
            categoriesCount: categoriesSnapshot.size,
            floorsCount: floorsSnapshot.size
        });
    } catch (error) {
        await logger.error('HOME_STATS_ERROR', 'Failed to load home statistics', error);
        console.error('Error loading home statistics:', error);
    }
}

/**
 * Update feature card text
 * @param {string} title - Card title to find
 * @param {string} newDescription - New description text
 */
function updateFeatureCard(title, newDescription) {
    const cards = document.querySelectorAll('.feature-card');
    cards.forEach(card => {
        const cardTitle = card.querySelector('h3');
        if (cardTitle && cardTitle.textContent.trim() === title) {
            const cardDesc = card.querySelector('p');
            if (cardDesc) {
                cardDesc.textContent = newDescription;
            }
        }
    });
}

/**
 * Animate counter from 0 to target value
 * @param {HTMLElement} element - Element to animate
 * @param {number} target - Target number
 */
function animateCounter(element, target) {
    let current = 0;
    const increment = target / 50; // 50 steps
    const duration = 1500; // 1.5 seconds
    const stepTime = duration / 50;

    const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
            element.textContent = target;
            clearInterval(timer);
        } else {
            element.textContent = Math.floor(current);
        }
    }, stepTime);
}
