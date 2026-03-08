// Logger Module - Logs all user actions and system events
// Uses both console logging and Firebase Firestore for persistence

import { db } from './firebase-config.js';
import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js";

class Logger {
    constructor() {
        this.logCollection = 'system_logs';
        this.isProduction = false; // Set to true in production to disable console logs
    }

    /**
     * Log an info level message
     * @param {string} action - Action being performed
     * @param {string} message - Log message
     * @param {object} data - Additional data to log
     */
    async info(action, message, data = {}) {
        await this.log('INFO', action, message, data);
    }

    /**
     * Log a warning level message
     * @param {string} action - Action being performed
     * @param {string} message - Log message
     * @param {object} data - Additional data to log
     */
    async warning(action, message, data = {}) {
        await this.log('WARNING', action, message, data);
    }

    /**
     * Log an error level message
     * @param {string} action - Action being performed
     * @param {string} message - Error message
     * @param {object} error - Error object or additional data
     */
    async error(action, message, error = {}) {
        await this.log('ERROR', action, message, error);
    }

    /**
     * Log a success level message
     * @param {string} action - Action being performed
     * @param {string} message - Success message
     * @param {object} data - Additional data to log
     */
    async success(action, message, data = {}) {
        await this.log('SUCCESS', action, message, data);
    }

    /**
     * Core logging function
     * @param {string} level - Log level (INFO, WARNING, ERROR, SUCCESS)
     * @param {string} action - Action being performed
     * @param {string} message - Log message
     * @param {object} data - Additional data to log
     */
    async log(level, action, message, data = {}) {
        const logEntry = {
            level,
            action,
            message,
            data: JSON.stringify(data),
            timestamp: new Date().toISOString(),
            userAgent: navigator.userAgent,
            url: window.location.href,
            user: this.getCurrentUser()
        };

        // Console logging
        if (!this.isProduction) {
            const consoleMethod = level === 'ERROR' ? 'error' : 
                                 level === 'WARNING' ? 'warn' : 
                                 'log';
            console[consoleMethod](`[${level}] ${action}: ${message}`, data);
        }

        // Persist to Firebase
        try {
            await addDoc(collection(db, this.logCollection), {
                ...logEntry,
                serverTimestamp: serverTimestamp()
            });
        } catch (error) {
            console.error('Failed to persist log to Firebase:', error);
        }
    }

    /**
     * Get current user information
     * @returns {object} User information
     */
    getCurrentUser() {
        const userStr = sessionStorage.getItem('currentUser');
        if (userStr) {
            try {
                return JSON.parse(userStr);
            } catch (e) {
                return { email: 'guest', role: 'guest' };
            }
        }
        return { email: 'guest', role: 'guest' };
    }

    /**
     * Log page view
     * @param {string} pageName - Name of the page
     */
    async logPageView(pageName) {
        await this.info('PAGE_VIEW', `User viewed ${pageName} page`, {
            pageName,
            referrer: document.referrer
        });
    }

    /**
     * Log user action
     * @param {string} action - Action performed
     * @param {string} details - Action details
     */
    async logUserAction(action, details) {
        await this.info('USER_ACTION', action, { details });
    }

    /**
     * Log authentication events
     * @param {string} eventType - Type of auth event (LOGIN, LOGOUT, etc.)
     * @param {string} userEmail - User email
     */
    async logAuth(eventType, userEmail) {
        await this.info('AUTHENTICATION', `${eventType} event`, { 
            eventType, 
            userEmail 
        });
    }

    /**
     * Log database operations
     * @param {string} operation - CRUD operation (CREATE, READ, UPDATE, DELETE)
     * @param {string} collection - Collection name
     * @param {string} documentId - Document ID
     */
    async logDatabaseOperation(operation, collection, documentId = null) {
        await this.info('DATABASE', `${operation} operation on ${collection}`, {
            operation,
            collection,
            documentId
        });
    }
}

// Export singleton instance
const logger = new Logger();
export default logger;
