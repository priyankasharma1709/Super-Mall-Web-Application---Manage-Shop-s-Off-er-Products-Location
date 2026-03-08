# Low-Level Design (LLD) Document
## Super Mall Web Application

**Document Version**: 1.0  
**Date**: December 21, 2025  
**Project**: Super Mall Web Application - Manage Shop's Offer, Products & Location

---

## Table of Contents
1. [Introduction](#1-introduction)
2. [System Architecture](#2-system-architecture)
3. [Module Design](#3-module-design)
4. [Database Design](#4-database-design)
5. [API Design](#5-api-design)
6. [Class Diagrams](#6-class-diagrams)
7. [Sequence Diagrams](#7-sequence-diagrams)
8. [Component Design](#8-component-design)
9. [Security Design](#9-security-design)
10. [Error Handling](#10-error-handling)

---

## 1. Introduction

### 1.1 Purpose
This document provides a detailed low-level design for the Super Mall Web Application, describing the internal workings of each module, data structures, algorithms, and interactions between components.

### 1.2 Scope
- Detailed module specifications
- Data models and relationships
- Function specifications
- Interface designs
- Security implementations

### 1.3 Technology Stack
- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Backend**: Firebase Firestore, Firebase Auth
- **Storage**: LocalStorage (demo), Firebase Storage (production)
- **Logging**: Custom logging module with Firestore persistence

---

## 2. System Architecture

### 2.1 Architectural Pattern
**Model-View-Controller (MVC) Pattern**

```
┌─────────────────────────────────────────────────────────┐
│                        View Layer                        │
│  (HTML Pages: index.html, shops.html, admin-*.html)    │
└────────────────┬────────────────────────────────────────┘
                 │
┌────────────────▼────────────────────────────────────────┐
│                    Controller Layer                      │
│     (JavaScript Modules: shops.js, manage-*.js)         │
└────────────────┬────────────────────────────────────────┘
                 │
┌────────────────▼────────────────────────────────────────┐
│                      Model Layer                         │
│  (Data Management: LocalStorage, Firebase Firestore)    │
└──────────────────────────────────────────────────────────┘
```

### 2.2 Layer Responsibilities

#### View Layer
- Presents data to users
- Captures user interactions
- Responsive UI rendering
- Form validations

#### Controller Layer
- Business logic implementation
- Data transformation
- Event handling
- State management

#### Model Layer
- Data persistence
- CRUD operations
- Data validation
- Query execution

---

## 3. Module Design

### 3.1 Logger Module (`logger.js`)

#### Purpose
Centralized logging system for tracking all system activities.

#### Class Structure
```javascript
class Logger {
    // Properties
    - logCollection: string
    - isProduction: boolean
    
    // Methods
    + info(action, message, data): Promise<void>
    + warning(action, message, data): Promise<void>
    + error(action, message, error): Promise<void>
    + success(action, message, data): Promise<void>
    + log(level, action, message, data): Promise<void>
    - getCurrentUser(): Object
    + logPageView(pageName): Promise<void>
    + logUserAction(action, details): Promise<void>
    + logAuth(eventType, userEmail): Promise<void>
    + logDatabaseOperation(operation, collection, documentId): Promise<void>
}
```

#### Implementation Details
```javascript
// Log Entry Structure
{
    level: "INFO" | "WARNING" | "ERROR" | "SUCCESS",
    action: string,
    message: string,
    data: string, // JSON stringified
    timestamp: ISO8601 string,
    userAgent: string,
    url: string,
    user: {
        email: string,
        role: string
    },
    serverTimestamp: Firestore Timestamp
}
```

#### Algorithms
**Log Persistence Algorithm**:
1. Create log entry object with metadata
2. Log to console (if not production)
3. Attempt to write to Firestore
4. On failure, log error to console
5. Continue execution (non-blocking)

---

### 3.2 Authentication Module (`auth.js`)

#### Purpose
Handle user authentication and session management.

#### Functions

**1. Login Function**
```javascript
async function login(email, password) {
    Input: email (string), password (string)
    Output: Promise<boolean>
    
    Algorithm:
    1. Validate email format
    2. Check credentials (demo: hardcoded, production: Firebase Auth)
    3. If valid:
        a. Create user session object
        b. Store in sessionStorage
        c. Log authentication event
        d. Redirect to dashboard
    4. If invalid:
        a. Log failed attempt
        b. Show error message
        c. Return false
}
```

**2. Session Check Function**
```javascript
function isAuthenticated() {
    Input: None
    Output: boolean
    
    Algorithm:
    1. Retrieve currentUser from sessionStorage
    2. Retrieve isAdmin flag
    3. Return true if both exist and isAdmin is 'true'
    4. Return false otherwise
}
```

**3. Page Protection Function**
```javascript
function protectPage() {
    Input: None
    Output: void (side effect: redirect)
    
    Algorithm:
    1. Call isAuthenticated()
    2. If not authenticated:
        a. Redirect to login page
    3. If authenticated:
        a. Allow page load
        b. Initialize page-specific functionality
}
```

**4. Logout Function**
```javascript
async function logout() {
    Input: None
    Output: Promise<void>
    
    Algorithm:
    1. Get current user data
    2. Log logout event
    3. Clear sessionStorage:
        a. Remove currentUser
        b. Remove isAdmin flag
    4. Redirect to login page
}
```

---

### 3.3 Shop Management Module (`manage-shops.js`)

#### Data Structure
```javascript
Shop {
    id: string,              // Unique identifier (timestamp)
    name: string,            // Shop name
    ownerName: string,       // Owner's name
    category: string,        // Category name (FK)
    floor: string,           // Floor name (FK)
    location: string,        // Physical location/shop number
    contact: string,         // Contact number
    email: string,           // Email address (optional)
    status: "active" | "inactive",
    description: string,     // Shop description
    createdAt: ISO8601,      // Creation timestamp
    updatedAt: ISO8601       // Last update timestamp
}
```

#### Key Functions

**1. Load Shops**
```javascript
async function loadShops() {
    Algorithm:
    1. Retrieve shops array from localStorage
    2. Parse JSON data
    3. For each shop:
        a. Create table row HTML
        b. Add action buttons (edit, delete)
    4. Update DOM with shop list
    5. Handle empty state
    6. Log successful load
}
```

**2. Save Shop**
```javascript
async function saveShop() {
    Input: Form data
    Output: Promise<boolean>
    
    Algorithm:
    1. Collect form data
    2. Validate required fields
    3. Create shop object:
        a. Generate ID if new
        b. Use existing ID if editing
    4. Retrieve existing shops array
    5. Check if shop exists:
        If exists:
            a. Update shop at index
            b. Preserve createdAt
        If new:
            a. Push to array
    6. Save to localStorage
    7. Log operation
    8. Show success message
    9. Reset form
    10. Reload shop list
}
```

**3. Delete Shop**
```javascript
async function deleteShop(shopId) {
    Input: shopId (string)
    Output: Promise<boolean>
    
    Algorithm:
    1. Show confirmation dialog
    2. If confirmed:
        a. Retrieve shops array
        b. Find shop by ID
        c. Filter out shop from array
        d. Save updated array
        e. Log deletion
        f. Show success message
        g. Reload shop list
    3. If cancelled:
        a. Return without action
}
```

---

### 3.4 Offer Management Module (`manage-offers.js`)

#### Data Structure
```javascript
Offer {
    id: string,              // Unique identifier
    title: string,           // Offer title
    shopName: string,        // Associated shop (FK)
    discount: number,        // Discount percentage (1-100)
    validFrom: Date,         // Start date
    validUntil: Date,        // End date
    status: "active" | "inactive" | "expired",
    description: string,     // Offer details
    createdAt: ISO8601,
    updatedAt: ISO8601
}
```

#### Validation Rules
1. **Discount**: Must be between 1 and 100
2. **Date Range**: validFrom must be before validUntil
3. **Shop**: Must be an active shop
4. **Status**: Auto-set to "expired" if validUntil < current date

---

### 3.5 User Interface Modules

#### Shops Display Module (`shops.js`)

**Filter Algorithm**:
```javascript
function applyFilters() {
    Input: searchTerm, selectedCategory, selectedFloor
    Output: filtered shops array
    
    Algorithm:
    1. Start with all shops
    2. If searchTerm exists:
        a. Filter shops where:
            - name contains searchTerm OR
            - ownerName contains searchTerm OR
            - description contains searchTerm
    3. If selectedCategory exists:
        a. Filter shops where category === selectedCategory
    4. If selectedFloor exists:
        a. Filter shops where floor === selectedFloor
    5. Return filtered array
    6. Update display
    7. Log filter action
}
```

#### Comparison Module (`compare.js`)

**Comparison Algorithm**:
```javascript
function compareShops(shopIds) {
    Input: shopIds (array of up to 3 IDs)
    Output: comparison table
    
    Algorithm:
    1. Retrieve shop details for each ID
    2. Define comparison features:
        - Owner, Category, Floor, Location
        - Contact, Email, Status, Description
        - Active Offers
    3. For each feature:
        a. Create table row
        b. For each shop:
            - Display feature value
            - Apply formatting if needed
    4. Add offers comparison:
        a. Query offers for each shop
        b. Filter active offers
        c. Display discount and title
    5. Render comparison table
    6. Log comparison action
}
```

---

## 4. Database Design

### 4.1 LocalStorage Schema (Demo)

```javascript
// Storage Keys
"shops" : Shop[]
"offers" : Offer[]
"categories" : Category[]
"floors" : Floor[]
"system_logs" : Log[]
"currentUser" : User
"isAdmin" : "true" | null
"compareShops" : string[] // Shop IDs
```

### 4.2 Firebase Firestore Schema (Production)

```
Collection: shops
Document: {shopId}
    Fields:
        - id: string
        - name: string
        - ownerName: string
        - category: string
        - floor: string
        - location: string
        - contact: string
        - email: string
        - status: string
        - description: string
        - createdAt: timestamp
        - updatedAt: timestamp

Collection: offers
Document: {offerId}
    Fields:
        - id: string
        - title: string
        - shopName: string
        - discount: number
        - validFrom: timestamp
        - validUntil: timestamp
        - status: string
        - description: string
        - createdAt: timestamp
        - updatedAt: timestamp

Collection: categories
Document: {categoryId}
    Fields:
        - id: string
        - name: string
        - icon: string
        - description: string
        - createdAt: timestamp
        - updatedAt: timestamp

Collection: floors
Document: {floorId}
    Fields:
        - id: string
        - name: string
        - number: number
        - description: string
        - createdAt: timestamp
        - updatedAt: timestamp

Collection: system_logs
Document: {logId}
    Fields:
        - level: string
        - action: string
        - message: string
        - data: string
        - timestamp: string
        - serverTimestamp: timestamp
        - userAgent: string
        - url: string
        - user: map

Collection: users
Document: {userId}
    Fields:
        - email: string
        - role: string
        - createdAt: timestamp
        - lastLogin: timestamp
```

### 4.3 Indexes

**Required Indexes for Performance**:
```
shops:
    - (status, category)
    - (status, floor)
    - (category, floor)

offers:
    - (status, validUntil)
    - (shopName, status)

system_logs:
    - (timestamp DESC)
    - (level, timestamp DESC)
    - (action, timestamp DESC)
```

### 4.4 Data Relationships

```
Category (1) ─── (N) Shop
Floor (1) ─── (N) Shop
Shop (1) ─── (N) Offer
```

---

## 5. API Design

### 5.1 Firebase Firestore Operations

#### Create Shop
```javascript
Function: createShop(shopData)
Method: Firestore.collection().add()
Input: Shop object
Output: Promise<DocumentReference>
Error Handling: Try-catch with logging
```

#### Read Shops
```javascript
Function: getShops(filters)
Method: Firestore.collection().where().get()
Input: { category?, floor?, status? }
Output: Promise<Shop[]>
Caching: None (real-time data)
```

#### Update Shop
```javascript
Function: updateShop(shopId, updates)
Method: Firestore.doc().update()
Input: shopId (string), updates (partial Shop)
Output: Promise<void>
Optimistic Update: Yes
```

#### Delete Shop
```javascript
Function: deleteShop(shopId)
Method: Firestore.doc().delete()
Input: shopId (string)
Output: Promise<void>
Cascade Delete: Check for dependent offers
```

---

## 6. Class Diagrams

### 6.1 Logger Class
```
┌─────────────────────────────┐
│         Logger              │
├─────────────────────────────┤
│ - logCollection: string     │
│ - isProduction: boolean     │
├─────────────────────────────┤
│ + info()                    │
│ + warning()                 │
│ + error()                   │
│ + success()                 │
│ + log()                     │
│ - getCurrentUser()          │
│ + logPageView()             │
│ + logUserAction()           │
│ + logAuth()                 │
│ + logDatabaseOperation()    │
└─────────────────────────────┘
```

### 6.2 Shop Management Classes
```
┌────────────────────┐
│       Shop         │
├────────────────────┤
│ + id: string       │
│ + name: string     │
│ + ownerName        │
│ + category         │
│ + floor            │
│ + location         │
│ + contact          │
│ + email            │
│ + status           │
│ + description      │
│ + createdAt        │
│ + updatedAt        │
└────────────────────┘
        │
        │ belongs to
        ▼
┌────────────────────┐
│     Category       │
├────────────────────┤
│ + id               │
│ + name             │
│ + icon             │
│ + description      │
└────────────────────┘

        │
        │ located on
        ▼
┌────────────────────┐
│      Floor         │
├────────────────────┤
│ + id               │
│ + name             │
│ + number           │
│ + description      │
└────────────────────┘

        │
        │ has many
        ▼
┌────────────────────┐
│      Offer         │
├────────────────────┤
│ + id               │
│ + title            │
│ + shopName         │
│ + discount         │
│ + validFrom        │
│ + validUntil       │
│ + status           │
│ + description      │
└────────────────────┘
```

---

## 7. Sequence Diagrams

### 7.1 Admin Login Flow
```
User          LoginPage      AuthModule      Logger      SessionStorage      Dashboard
 │                │              │             │              │                  │
 │   Enter       │              │             │              │                  │
 │ Credentials   │              │             │              │                  │
 ├──────────────>│              │             │              │                  │
 │                │   Validate   │             │              │                  │
 │                ├─────────────>│             │              │                  │
 │                │              │   Log       │              │                  │
 │                │              ├────────────>│              │                  │
 │                │              │             │              │                  │
 │                │              │   Store     │              │                  │
 │                │              ├─────────────────────────>│                  │
 │                │              │             │              │                  │
 │                │              │   Redirect  │              │                  │
 │                │              ├───────────────────────────────────────────>│
 │                │              │             │              │                  │
```

### 7.2 Create Shop Flow
```
Admin      ManageShopsPage   ValidationModule   DataModule   LocalStorage   Logger
 │              │                  │                 │            │           │
 │   Fill Form  │                  │                 │            │           │
 ├─────────────>│                  │                 │            │           │
 │              │    Validate      │                 │            │           │
 │              ├─────────────────>│                 │            │           │
 │              │                  │     Valid       │            │           │
 │              │<─────────────────┤                 │            │           │
 │              │                  │                 │            │           │
 │              │                  │   Create Shop   │            │           │
 │              │                  ├────────────────>│            │           │
 │              │                  │                 │   Save     │           │
 │              │                  │                 ├───────────>│           │
 │              │                  │                 │            │   Log     │
 │              │                  │                 │            ├──────────>│
 │              │                  │   Success       │            │           │
 │              │<─────────────────┴─────────────────┘            │           │
 │   Show Alert │                  │                 │            │           │
 │<─────────────┤                  │                 │            │           │
```

### 7.3 Filter Shops Flow
```
User      ShopsPage   FilterModule   DataModule   DisplayModule   Logger
 │            │            │             │              │            │
 │  Select    │            │             │              │            │
 │  Filters   │            │             │              │            │
 ├───────────>│            │             │              │            │
 │            │   Apply    │             │              │            │
 │            ├───────────>│             │              │            │
 │            │            │   Query     │              │            │
 │            │            ├────────────>│              │            │
 │            │            │   Results   │              │            │
 │            │            │<────────────┤              │            │
 │            │            │             │   Render     │            │
 │            │            ├─────────────────────────>│            │
 │            │            │             │              │   Log      │
 │            │            ├───────────────────────────────────────>│
 │   Display  │            │             │              │            │
 │<───────────┴────────────┴─────────────┴──────────────┘            │
```

---

## 8. Component Design

### 8.1 Form Component Structure
```javascript
FormComponent {
    // Properties
    - formId: string
    - fields: Field[]
    - validationRules: ValidationRule[]
    
    // Methods
    + initialize(): void
    + validateField(fieldId): boolean
    + validateForm(): boolean
    + getFormData(): Object
    + resetForm(): void
    + populateForm(data): void
    + handleSubmit(event): Promise<void>
}
```

### 8.2 Table Component Structure
```javascript
TableComponent {
    // Properties
    - tableId: string
    - columns: Column[]
    - data: any[]
    - actions: Action[]
    
    // Methods
    + render(): void
    + sort(column): void
    + filter(criteria): void
    + handleAction(action, rowId): void
    + updateRow(rowId, data): void
    + deleteRow(rowId): void
}
```

### 8.3 Filter Component Structure
```javascript
FilterComponent {
    // Properties
    - filters: Filter[]
    - activeFilters: Map
    
    // Methods
    + addFilter(filter): void
    + removeFilter(filterId): void
    + applyFilters(): any[]
    + resetFilters(): void
    + getActiveFilters(): Map
}
```

---

## 9. Security Design

### 9.1 Authentication Security
```javascript
// Session Management
- Storage: sessionStorage (cleared on browser close)
- Timeout: None (relies on browser session)
- CSRF Protection: Required for production

// Password Security (Production)
- Hashing: Firebase Auth handles
- Minimum Length: 8 characters
- Complexity: Required (uppercase, lowercase, number)
```

### 9.2 Data Validation
```javascript
// Input Sanitization
function sanitizeInput(input) {
    return input
        .trim()
        .replace(/<script>/gi, '')
        .replace(/javascript:/gi, '')
        .replace(/on\w+=/gi, '');
}

// Email Validation
function validateEmail(email) {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
}

// Phone Validation
function validatePhone(phone) {
    const regex = /^[\d\s\-\+\(\)]+$/;
    return regex.test(phone);
}
```

### 9.3 XSS Prevention
```javascript
// HTML Encoding
function encodeHTML(str) {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;');
}

// Usage in rendering
innerHTML = encodeHTML(userInput);
```

---

## 10. Error Handling

### 10.1 Error Categories
```javascript
ErrorTypes {
    VALIDATION_ERROR: "Validation failed",
    NETWORK_ERROR: "Network request failed",
    AUTH_ERROR: "Authentication failed",
    PERMISSION_ERROR: "Insufficient permissions",
    DATA_ERROR: "Data operation failed",
    SYSTEM_ERROR: "System error occurred"
}
```

### 10.2 Error Handling Pattern
```javascript
async function operationWithErrorHandling() {
    try {
        // Operation logic
        const result = await performOperation();
        await logger.success('OPERATION', 'Operation succeeded');
        return result;
    } catch (error) {
        // Log error
        await logger.error('OPERATION_ERROR', error.message, error);
        
        // User notification
        showAlert(getUserFriendlyMessage(error), 'danger');
        
        // Fallback behavior
        return handleFallback();
    } finally {
        // Cleanup
        performCleanup();
    }
}
```

### 10.3 Error Recovery Strategies
```javascript
// Retry Mechanism
async function retryOperation(fn, maxRetries = 3) {
    for (let i = 0; i < maxRetries; i++) {
        try {
            return await fn();
        } catch (error) {
            if (i === maxRetries - 1) throw error;
            await delay(1000 * (i + 1));
        }
    }
}

// Graceful Degradation
async function loadWithFallback() {
    try {
        return await loadFromFirestore();
    } catch (error) {
        console.warn('Falling back to localStorage');
        return loadFromLocalStorage();
    }
}
```

---

## Conclusion

This Low-Level Design document provides comprehensive technical details for implementing the Super Mall Web Application. All modules follow SOLID principles, maintain separation of concerns, and implement robust error handling. The design is scalable, maintainable, and testable.

**Document Maintained By**: Development Team  
**Last Updated**: December 21, 2025  
**Next Review**: January 21, 2026
