// Manage Floors Module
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
    await initializeDefaultFloors();
    await loadFloors();
});

// Form submission
const floorForm = document.getElementById('floorForm');
floorForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveFloor();
});

// Reset button
const resetBtn = document.getElementById('resetBtn');
resetBtn.addEventListener('click', () => {
    resetForm();
});

/**
 * Initialize default floors if none exist
 */
async function initializeDefaultFloors() {
    try {
        const floorsSnapshot = await getDocs(collection(db, 'floors'));
        
        if (floorsSnapshot.empty) {
            const defaultFloors = [
                { id: 'floor_0', name: 'Ground Floor', number: 0, description: 'Main entrance, food court, and popular brands' },
                { id: 'floor_1', name: 'First Floor', number: 1, description: 'Fashion, electronics, and accessories' },
                { id: 'floor_2', name: 'Second Floor', number: 2, description: 'Home decor, furniture, and lifestyle' },
                { id: 'floor_3', name: 'Third Floor', number: 3, description: 'Entertainment, cinema, and restaurants' }
            ];
            
            for (const floor of defaultFloors) {
                await setDoc(doc(db, 'floors', floor.id), {
                    ...floor,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                });
            }
            
            await logger.info('DEFAULT_FLOORS_INITIALIZED', 'Default floors created in Firestore');
        }
    } catch (error) {
        console.error('Error initializing default floors:', error);
        await logger.error('INIT_FLOORS_ERROR', 'Failed to initialize default floors', error);
    }
}

/**
 * Load all floors
 */
async function loadFloors() {
    try {
        const floorsSnapshot = await getDocs(collection(db, 'floors'));
        const floors = floorsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        const shopsSnapshot = await getDocs(collection(db, 'shops'));
        const shops = shopsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        const tableBody = document.getElementById('floorsTable');
        
        if (floors.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center">No floors available. Add your first floor!</td>
                </tr>
            `;
            return;
        }

        // Sort by floor number
        floors.sort((a, b) => a.number - b.number);

        tableBody.innerHTML = floors.map(floor => {
            const shopCount = shops.filter(s => s.floor === floor.name).length;
            return `
                <tr>
                    <td>${floor.name}</td>
                    <td>${floor.number}</td>
                    <td>${floor.description || '-'}</td>
                    <td>${shopCount}</td>
                    <td>
                        <div class="action-btns">
                            <button class="btn btn-sm btn-primary btn-icon" onclick="window.editFloor('${floor.id}')">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn btn-sm btn-danger btn-icon" onclick="window.deleteFloor('${floor.id}')">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');

        await logger.info('FLOORS_LOADED', `Loaded ${floors.length} floors from Firestore`);
    } catch (error) {
        await logger.error('LOAD_FLOORS_ERROR', 'Failed to load floors', error);
        console.error('Error loading floors:', error);
    }
}

/**
 * Save floor (create or update)
 */
async function saveFloor() {
    try {
        const floorId = document.getElementById('floorId').value || `floor_${Date.now()}`;
        const floorData = {
            name: document.getElementById('floorName').value.trim(),
            number: parseInt(document.getElementById('floorNumber').value),
            description: document.getElementById('floorDescription').value.trim(),
            updatedAt: new Date().toISOString()
        };

        // Check if we're updating or creating
        const isUpdate = document.getElementById('floorId').value !== '';
        
        if (!isUpdate) {
            floorData.createdAt = new Date().toISOString();
        }

        // Save to Firestore
        await setDoc(doc(db, 'floors', floorId), floorData, { merge: true });

        if (isUpdate) {
            await logger.success('FLOOR_UPDATED', `Floor "${floorData.name}" updated successfully`);
            showAlert('Floor updated successfully!', 'success');
        } else {
            await logger.success('FLOOR_CREATED', `Floor "${floorData.name}" created successfully`);
            showAlert('Floor created successfully!', 'success');
        }

        resetForm();
        await loadFloors();
    } catch (error) {
        await logger.error('SAVE_FLOOR_ERROR', 'Failed to save floor', error);
        console.error('Error saving floor:', error);
        showAlert('Failed to save floor. Please try again.', 'danger');
    }
}

/**
 * Load floor for editing
 */
async function loadFloorForEdit(floorId) {
    try {
        const floorsSnapshot = await getDocs(collection(db, 'floors'));
        const floors = floorsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const floor = floors.find(f => f.id === floorId);
        
        if (floor) {
            document.getElementById('floorId').value = floor.id;
            document.getElementById('floorName').value = floor.name;
            document.getElementById('floorNumber').value = floor.number;
            document.getElementById('floorDescription').value = floor.description || '';
            
            document.getElementById('formTitle').textContent = 'Edit Floor';
            document.querySelector('form button[type="submit"]').innerHTML = '<i class="fas fa-save"></i> Update Floor';
            
            // Scroll to form
            document.querySelector('.form-section').scrollIntoView({ behavior: 'smooth' });
        }
    } catch (error) {
        console.error('Error loading floor for edit:', error);
        await logger.error('LOAD_FLOOR_EDIT_ERROR', 'Failed to load floor for editing', error);
    }
}

/**
 * Delete floor
 */
async function deleteFloor(floorId) {
    if (!confirm('Are you sure you want to delete this floor?')) {
        return;
    }

    try {
        // Get floor name before deleting
        const floorsSnapshot = await getDocs(collection(db, 'floors'));
        const floors = floorsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const floor = floors.find(f => f.id === floorId);
        
        // Check if floor has shops
        const shopsSnapshot = await getDocs(collection(db, 'shops'));
        const shops = shopsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const hasShops = shops.some(s => s.floor === floor.name);
        
        if (hasShops) {
            showAlert('Cannot delete floor with existing shops. Please reassign or delete shops first.', 'danger');
            return;
        }
        
        // Delete from Firestore
        await deleteDoc(doc(db, 'floors', floorId));
        
        await logger.success('FLOOR_DELETED', `Floor "${floor?.name}" deleted successfully`);
        showAlert('Floor deleted successfully!', 'success');
        await loadFloors();
    } catch (error) {
        await logger.error('DELETE_FLOOR_ERROR', 'Failed to delete floor', error);
        console.error('Error deleting floor:', error);
        showAlert('Failed to delete floor. Please try again.', 'danger');
    }
}

/**
 * Reset form
 */
function resetForm() {
    floorForm.reset();
    document.getElementById('floorId').value = '';
    document.getElementById('formTitle').textContent = 'Add New Floor';
    document.querySelector('form button[type="submit"]').innerHTML = '<i class="fas fa-save"></i> Save Floor';
}

// Make functions globally available
window.editFloor = loadFloorForEdit;
window.deleteFloor = deleteFloor;
