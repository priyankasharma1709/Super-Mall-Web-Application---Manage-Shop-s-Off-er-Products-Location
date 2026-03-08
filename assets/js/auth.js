// Authentication Module
import { auth, db } from './firebase-config.js';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js";
import { collection, query, where, getDocs, addDoc, doc, setDoc } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js";
import logger from './logger.js';

// Admin secret key for registration (in production, this should be stored securely)
const ADMIN_SECRET_KEY = 'SUPERMALL_ADMIN_2025';

// Admin registration handler
const registerForm = document.getElementById('registerForm');
if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const fullName = document.getElementById('fullName').value.trim();
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const secretKey = document.getElementById('secretKey').value;
        
        // Validation
        if (password !== confirmPassword) {
            showError('Passwords do not match');
            return;
        }
        
        if (secretKey !== ADMIN_SECRET_KEY) {
            showError('Invalid admin secret key. Contact your system administrator.');
            return;
        }
        
        try {
            // Check if admin already exists in Firestore
            const adminsRef = collection(db, 'admins');
            const q = query(adminsRef, where('email', '==', email));
            const querySnapshot = await getDocs(q);
            
            if (!querySnapshot.empty) {
                showError('An admin with this email already exists');
                return;
            }
            
            // Create user in Firebase Authentication
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;
            
            // Store additional admin data in Firestore with the user's UID
            const adminData = {
                uid: user.uid,
                fullName: fullName,
                email: email,
                role: 'admin',
                createdAt: new Date().toISOString(),
                isActive: true
            };
            
            // Use the UID as the document ID for easy lookup
            await setDoc(doc(db, 'admins', user.uid), adminData);
            
            // Also store in a 'users' collection for unified user management
            await setDoc(doc(db, 'users', user.uid), {
                ...adminData,
                userType: 'admin'
            });
            
            await logger.logAuth('ADMIN_REGISTERED', email);
            
            showSuccess('Admin account created successfully! Redirecting to login...');
            
            // Redirect to login after 2 seconds
            setTimeout(() => {
                window.location.href = 'admin-login.html';
            }, 2000);
            
        } catch (error) {
            await logger.error('REGISTRATION_FAILED', 'Admin registration failed', { email, error: error.message });
            
            // Handle specific Firebase Auth errors
            if (error.code === 'auth/email-already-in-use') {
                showError('This email is already registered in Firebase Authentication.');
            } else if (error.code === 'auth/weak-password') {
                showError('Password should be at least 6 characters.');
            } else {
                showError('Registration failed: ' + error.message);
            }
        }
    });
}

// Admin login handler
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        
        try {
            // Sign in with Firebase Authentication
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;
            
            // Get admin data from Firestore using UID
            const adminDocRef = doc(db, 'admins', user.uid);
            const adminDocSnap = await getDocs(query(collection(db, 'admins'), where('uid', '==', user.uid)));
            
            let adminData = null;
            if (!adminDocSnap.empty) {
                adminData = adminDocSnap.docs[0].data();
            } else {
                // Try to get by document ID (for backwards compatibility)
                const adminByIdSnap = await getDocs(query(collection(db, 'admins'), where('email', '==', email)));
                if (!adminByIdSnap.empty) {
                    adminData = adminByIdSnap.docs[0].data();
                }
            }
            
            if (adminData) {
                if (!adminData.isActive) {
                    throw new Error('Account is disabled. Contact system administrator.');
                }
                
                // Store admin session
                const adminUser = {
                    id: user.uid,
                    uid: user.uid,
                    email: user.email,
                    fullName: adminData.fullName,
                    role: 'admin',
                    loginTime: new Date().toISOString()
                };
                
                sessionStorage.setItem('currentUser', JSON.stringify(adminUser));
                sessionStorage.setItem('isAdmin', 'true');
                
                // Log async without waiting
                logger.logAuth('LOGIN_SUCCESS', email);
                
                // Redirect to admin dashboard
                window.location.href = 'admin-dashboard.html';
            } else {
                // Check for demo credentials as fallback
                if (email === 'admin@supermall.com' && password === 'admin123') {
                    const adminUser = {
                        email: email,
                        fullName: 'Demo Admin',
                        role: 'admin',
                        loginTime: new Date().toISOString()
                    };
                    
                    sessionStorage.setItem('currentUser', JSON.stringify(adminUser));
                    sessionStorage.setItem('isAdmin', 'true');
                    
                    logger.logAuth('LOGIN_SUCCESS', email);
                    window.location.href = 'admin-dashboard.html';
                } else {
                    throw new Error('Admin account not found in database');
                }
            }
        } catch (error) {
            await logger.error('LOGIN_FAILED', 'Login attempt failed', { email, error: error.message });
            
            // Handle specific Firebase Auth errors
            if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
                showError('Invalid email or password.');
            } else if (error.code === 'auth/too-many-requests') {
                showError('Too many failed login attempts. Please try again later.');
            } else {
                showError('Login failed: ' + error.message);
            }
        }
    });
}

/**
 * Check if user is authenticated and is admin
 * @returns {boolean} True if authenticated admin
 */
export function isAuthenticated() {
    const currentUser = sessionStorage.getItem('currentUser');
    const isAdmin = sessionStorage.getItem('isAdmin');
    return currentUser && isAdmin === 'true';
}

/**
 * Logout current user
 */
export async function logout() {
    const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
    
    // Log async without waiting
    logger.logAuth('LOGOUT', currentUser.email || 'unknown');
    
    // Sign out from Firebase Authentication
    try {
        await signOut(auth);
    } catch (error) {
        console.error('Sign out error:', error);
    }
    
    sessionStorage.removeItem('currentUser');
    sessionStorage.removeItem('isAdmin');
    
    window.location.href = '../index.html';
}

/**
 * Show success message
 * @param {string} message - Success message to display
 */
function showSuccess(message) {
    const successAlert = document.getElementById('successAlert');
    if (successAlert) {
        successAlert.textContent = message;
        successAlert.classList.add('show');
        
        setTimeout(() => {
            successAlert.classList.remove('show');
        }, 5000);
    }
}

/**
 * Protect admin pages
 * Redirects to login if not authenticated
 */
export function protectPage() {
    if (!isAuthenticated()) {
        window.location.href = 'admin-login.html';
    }
}

/**
 * Show error message
 * @param {string} message - Error message to display
 */
function showError(message) {
    const errorAlert = document.getElementById('errorAlert');
    if (errorAlert) {
        errorAlert.textContent = message;
        errorAlert.classList.add('show');
        
        setTimeout(() => {
            errorAlert.classList.remove('show');
        }, 5000);
    }
}

/**
 * Get current logged-in user
 * @returns {object|null} Current user object or null
 */
export function getCurrentUser() {
    const userStr = sessionStorage.getItem('currentUser');
    if (userStr) {
        try {
            return JSON.parse(userStr);
        } catch (e) {
            return null;
        }
    }
    return null;
}
