// Main JavaScript - Common functionality across all pages

import logger from './logger.js';

// Log page view on load
document.addEventListener('DOMContentLoaded', async () => {
    const pageName = document.title;
    await logger.logPageView(pageName);
    
    // Initialize mobile menu
    initMobileMenu();
    
    // Initialize alert auto-hide
    initAlerts();
});

/**
 * Mobile menu toggle functionality
 */
function initMobileMenu() {
    const hamburger = document.querySelector('.hamburger');
    const navMenu = document.querySelector('.nav-menu');
    
    if (hamburger && navMenu) {
        hamburger.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            logger.logUserAction('MENU_TOGGLE', 'User toggled mobile menu');
        });

        // Close menu when clicking on a link
        document.querySelectorAll('.nav-menu a').forEach(link => {
            link.addEventListener('click', () => {
                navMenu.classList.remove('active');
            });
        });
    }
}

/**
 * Initialize alert auto-hide functionality
 */
function initAlerts() {
    const alerts = document.querySelectorAll('.alert');
    alerts.forEach(alert => {
        if (alert.classList.contains('show')) {
            setTimeout(() => {
                hideAlert(alert);
            }, 5000);
        }
    });
}

/**
 * Show alert message
 * @param {string} message - Alert message
 * @param {string} type - Alert type (success, danger, warning)
 */
export function showAlert(message, type = 'success') {
    let alertDiv = document.querySelector('.alert');
    
    if (!alertDiv) {
        alertDiv = document.createElement('div');
        alertDiv.className = 'alert';
        const container = document.querySelector('.container');
        if (container) {
            container.insertBefore(alertDiv, container.firstChild);
        }
    }
    
    alertDiv.className = `alert alert-${type} show`;
    alertDiv.textContent = message;
    
    logger.info('UI_ALERT', `Showed ${type} alert`, { message });
    
    setTimeout(() => {
        hideAlert(alertDiv);
    }, 5000);
}

/**
 * Hide alert message
 * @param {HTMLElement} alertDiv - Alert element to hide
 */
export function hideAlert(alertDiv) {
    alertDiv.classList.remove('show');
    setTimeout(() => {
        alertDiv.remove();
    }, 300);
}

/**
 * Show loading spinner
 * @param {HTMLElement} container - Container to show spinner in
 */
export function showLoading(container) {
    const spinner = document.createElement('div');
    spinner.className = 'spinner';
    spinner.id = 'loading-spinner';
    container.appendChild(spinner);
}

/**
 * Hide loading spinner
 */
export function hideLoading() {
    const spinner = document.getElementById('loading-spinner');
    if (spinner) {
        spinner.remove();
    }
}

/**
 * Format date to readable string
 * @param {Date|string} date - Date to format
 * @returns {string} Formatted date string
 */
export function formatDate(date) {
    if (!date) return 'N/A';
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
    });
}

/**
 * Format currency
 * @param {number} amount - Amount to format
 * @returns {string} Formatted currency string
 */
export function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(amount);
}

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} True if valid email
 */
export function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

/**
 * Validate required fields in a form
 * @param {HTMLFormElement} form - Form to validate
 * @returns {boolean} True if all required fields are filled
 */
export function validateForm(form) {
    const requiredFields = form.querySelectorAll('[required]');
    let isValid = true;
    
    requiredFields.forEach(field => {
        if (!field.value.trim()) {
            field.style.borderColor = 'var(--danger-color)';
            isValid = false;
        } else {
            field.style.borderColor = 'var(--border-color)';
        }
    });
    
    return isValid;
}

/**
 * Show modal
 * @param {string} modalId - ID of modal to show
 */
export function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('show');
        logger.logUserAction('MODAL_OPEN', `Opened modal: ${modalId}`);
    }
}

/**
 * Hide modal
 * @param {string} modalId - ID of modal to hide
 */
export function hideModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('show');
        logger.logUserAction('MODAL_CLOSE', `Closed modal: ${modalId}`);
    }
}

// Export logger for use in other modules
export { logger };
