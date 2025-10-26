// Authentication module

const authProviders = ['email/password'];

// Helper function to hash passwords
async function hashPassword(password) {
    // In a real application, we would use a proper hashing algorithm server-side
    // For this demo, we'll use a simple encoding
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Helper function to verify password
async function verifyPassword(password, hashedPassword) {
    const newHash = await hashPassword(password);
    return newHash === hashedPassword;
}

// Helper function to validate password strength
function validatePassword(password) {
    const minLength = 8;
    const hasNumber = /\d/.test(password);
    const hasLetter = /[a-zA-Z]/.test(password);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    
    const errors = [];
    if (password.length < minLength) errors.push(`Password must be at least ${minLength} characters long`);
    if (!hasNumber) errors.push('Password must contain at least one number');
    if (!hasLetter) errors.push('Password must contain at least one letter');
    if (!hasSpecial) errors.push('Password must contain at least one special character');
    
    return {
        isValid: errors.length === 0,
        errors
    };
}

// Function to register a new user (calls backend)
async function registerUser(username, password) {
    if (!username || !password) throw new Error('Username and password are required');
    let res;
    try {
        res = await fetch((window.BACKEND_URL || '') + '/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
    } catch (networkErr) {
        throw new Error(`Failed to reach server at ${(window.BACKEND_URL || '')}. Is the backend running?`);
    }

    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Registration failed');
    }

    const data = await res.json();
    // If backend returns token, store it
    if (data.token) {
        localStorage.setItem('du_token', data.token);
        localStorage.setItem('du_user', JSON.stringify(data.user));
    }
    return data.user || { username };
}

// Function to login a user (calls backend)
async function loginUser(username, password) {
    let res;
    try {
        res = await fetch((window.BACKEND_URL || '') + '/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
    } catch (networkErr) {
        throw new Error(`Failed to reach server at ${(window.BACKEND_URL || '')}. Is the backend running?`);
    }

    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Login failed');
    }

    const data = await res.json();
    if (data.token) {
        localStorage.setItem('du_token', data.token);
        localStorage.setItem('du_user', JSON.stringify(data.user));
    }
    return data.user;
}

// Function to logout a user
function logoutUser() {
    localStorage.removeItem('du_token');
    localStorage.removeItem('du_user');
}

// Function to check if user is logged in
function isLoggedIn() {
    const token = localStorage.getItem('du_token');
    if (!token) return false;

    const user = getCurrentUser();
    return !!user && !!user.username;
}

// Function to get current user
function getCurrentUser() {
    // Return the full user object (not just the username string).
    // Some parts of the app expect an object with properties like `username`.
    try {
        const user = JSON.parse(localStorage.getItem('du_user') || 'null');
        return user || null;
    } catch (err) {
        return null;
    }
}

// Expose to browser global
window.auth = {
    registerUser,
    loginUser,
    logoutUser,
    isLoggedIn,
    getCurrentUser,
    validatePassword
};

// Also expose functions as globals for older code
window.registerUser = registerUser;
window.loginUser = loginUser;
window.logoutUser = logoutUser;
window.isLoggedIn = isLoggedIn;
window.getCurrentUser = getCurrentUser;
window.validatePassword = validatePassword;