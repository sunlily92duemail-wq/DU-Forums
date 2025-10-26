// Auth UI Management
function initializeAuthUI() {
    // Check if user is already logged in
    if (isLoggedIn()) {
        const user = getCurrentUser();
        if (user) {
            // Delegate all UI state to updateAuthUI to avoid hiding the whole container
            // which caused buttons/links to disappear on refresh.
            try { updateAuthUI(user.username); } catch (e) {}
        }
    }

    // Get UI elements
    const loginModal = document.getElementById('login-modal');
    const registerModal = document.getElementById('register-modal');
    const showLoginBtn = document.getElementById('show-login');
    const showRegisterBtn = document.getElementById('show-register');
    const closeBtns = document.querySelectorAll('.close');
    const authButtons = document.getElementById('auth-buttons');
    const userInfo = document.getElementById('user-info');
    const usernameDisplay = document.getElementById('username-display');
    const logoutBtn = document.getElementById('logout-btn');
    
    // Forms
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const loginError = document.getElementById('login-error');
    const registerError = document.getElementById('register-error');

    // Show modals
    showLoginBtn.addEventListener('click', () => {
        loginModal.style.display = 'block';
        loginError.textContent = '';
    });

    showRegisterBtn.addEventListener('click', () => {
        registerModal.style.display = 'block';
        registerError.textContent = '';
    });

    // Close modals
    closeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            loginModal.style.display = 'none';
            registerModal.style.display = 'none';
        });
    });

    // Close on outside click
    window.addEventListener('click', (e) => {
        if (e.target === loginModal) loginModal.style.display = 'none';
        if (e.target === registerModal) registerModal.style.display = 'none';
    });

    // Handle registration
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        registerError.textContent = '';

        const username = document.getElementById('register-username').value;
        const password = document.getElementById('register-password').value;
        const confirmPassword = document.getElementById('register-password-confirm').value;

        if (password !== confirmPassword) {
            registerError.textContent = 'Passwords do not match';
            return;
        }

        try {
            // Validate password
            const validation = validatePassword(password);
            if (!validation.isValid) {
                registerError.textContent = validation.errors.join('\\n');
                return;
            }

            // Register user
            await registerUser(username, password);
            
            // Auto login after registration
            const loginResult = await loginUser(username, password);
            
            // Update UI
            registerModal.style.display = 'none';
            updateAuthUI(loginResult.username);
            registerForm.reset();
        } catch (error) {
            registerError.textContent = error.message;
        }
    });

    // Handle login
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        loginError.textContent = '';

        const username = document.getElementById('login-username').value;
        const password = document.getElementById('login-password').value;

        try {
            const result = await loginUser(username, password);
            loginModal.style.display = 'none';
            updateAuthUI(result.username);
            loginForm.reset();
        } catch (error) {
            loginError.textContent = error.message;
        }
    });

    // Handle logout
    logoutBtn.addEventListener('click', () => {
        logoutUser();
        updateAuthUI(null);
    });

    // Update UI based on auth state
    function updateAuthUI(username) {
        // Always ensure the container is visible
        if (authButtons) authButtons.style.display = 'block';
        if (username) {
            showLoginBtn.style.display = 'none';
            showRegisterBtn.style.display = 'none';
            userInfo.style.display = 'inline';
            usernameDisplay.textContent = username;

            // Show Admin button only for admins or moderators
            const user = getCurrentUser();
            const role = (user && user.role ? String(user.role) : 'user').toLowerCase();
            const isPrivileged = role === 'admin' || role === 'mod' || role === 'moderator';
            // Remove any existing admin/home/messages buttons
            const existingAdmin = document.getElementById('admin-link');
            if (existingAdmin) existingAdmin.remove();
            const existingHome = document.getElementById('home-link');
            if (existingHome) existingHome.remove();
            const existingMessages = document.getElementById('messages-link');
            if (existingMessages) existingMessages.remove();
            
            if (isPrivileged) {
                // Create a flex row for home + messages + admin buttons
                let btnRow = document.getElementById('admin-btn-row');
                if (btnRow) btnRow.remove();
                btnRow = document.createElement('div');
                btnRow.id = 'admin-btn-row';
                btnRow.style.display = 'flex';
                btnRow.style.justifyContent = 'center';
                btnRow.style.gap = '10px';
                btnRow.style.margin = '8px auto 0';

                // Home button (left)
                const homeBtn = document.createElement('button');
                homeBtn.id = 'home-link';
                homeBtn.textContent = 'Home';
                homeBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    // Detect if we're in a subdirectory and adjust path accordingly
                    const isInSubdir = window.location.pathname.includes('/threads/');
                    window.location.href = isInSubdir ? '../welcome.html' : './welcome.html';
                });
                btnRow.appendChild(homeBtn);

                // Messages button (middle)
                const messagesBtn = document.createElement('button');
                messagesBtn.id = 'messages-link';
                messagesBtn.textContent = 'Private Messages';
                messagesBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    if (window.DU && window.DU.messages && typeof window.DU.messages.openInbox === 'function') {
                        window.DU.messages.openInbox();
                    }
                });
                btnRow.appendChild(messagesBtn);

                // Members button (between Messages and Admin)
                const membersBtn = document.createElement('button');
                membersBtn.id = 'members-link';
                membersBtn.textContent = 'Members';
                membersBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    // Detect if we're in a subdirectory and adjust path accordingly
                    const isInSubdir = window.location.pathname.includes('/threads/');
                    window.location.href = isInSubdir ? '../members.html' : 'members.html';
                });
                btnRow.appendChild(membersBtn);

                // Admin button (right)
                const adminBtn = document.createElement('button');
                adminBtn.id = 'admin-link';
                adminBtn.textContent = 'Admin';
                adminBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    // Detect if we're in a subdirectory and adjust path accordingly
                    const isInSubdir = window.location.pathname.includes('/threads/');
                    window.location.href = isInSubdir ? '../admin.html' : 'admin.html';
                });
                btnRow.appendChild(adminBtn);

                userInfo && userInfo.appendChild(btnRow);
            } else {
                // Non-privileged users get just Messages button
                const messagesBtn = document.createElement('button');
                messagesBtn.id = 'messages-link';
                messagesBtn.textContent = 'Private Messages';
                messagesBtn.style.display = 'block';
                messagesBtn.style.margin = '8px auto 0';
                messagesBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    if (window.DU && window.DU.messages && typeof window.DU.messages.openInbox === 'function') {
                        window.DU.messages.openInbox();
                    }
                });
                userInfo && userInfo.appendChild(messagesBtn);
            }
        } else {
            showLoginBtn.style.display = 'inline';
            showRegisterBtn.style.display = 'inline';
            userInfo.style.display = 'none';
            usernameDisplay.textContent = '';
            const existingMessages2 = document.getElementById('messages-link');
            if (existingMessages2) existingMessages2.remove();
            const existingAdmin = document.getElementById('admin-link');
            if (existingAdmin) existingAdmin.remove();
            if (authButtons) authButtons.style.display = 'block';
        }
    }

    // Check initial auth state
    const currentUser = getCurrentUser();
    if (currentUser) {
        // getCurrentUser() now returns a user object; pass the username string to updateAuthUI
        updateAuthUI(currentUser.username);
    }
}

// --- Lightweight Admin Tools (frontend-only) ---
function openAdminTools() {
    ensureAdminToolsModal();
    const modal = document.getElementById('admin-tools-modal');
    if (modal) modal.style.display = 'block';
}

function ensureAdminToolsModal() {
    if (document.getElementById('admin-tools-modal')) return;
    const wrapper = document.createElement('div');
    wrapper.id = 'admin-tools-modal';
    wrapper.className = 'modal';
    wrapper.innerHTML = `
      <div class="modal-content" style="max-width:700px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <h2 style="margin:0">Admin Tools</h2>
          <span class="close" id="admin-tools-close" style="cursor:pointer">&times;</span>
        </div>
        <div id="admin-tools-status" class="status" style="min-height:20px;margin-bottom:8px;color:#0a192f"></div>
        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:12px;">
          <button id="admin-export">Export Data</button>
          <button id="admin-import">Import Data</button>
          <button id="admin-seed">Seed Demo Posts</button>
          <button id="admin-clear" style="background:#e53935">Clear Forum Data</button>
        </div>
        <label for="admin-data-area" style="display:block;margin:6px 0;font-weight:bold;">Data (JSON)</label>
        <textarea id="admin-data-area" rows="10" style="width:100%;"></textarea>
      </div>
    `;
    document.body.appendChild(wrapper);

    const close = document.getElementById('admin-tools-close');
    const status = document.getElementById('admin-tools-status');
    const dataArea = document.getElementById('admin-data-area');

    function setStatus(msg, isError) {
        status.textContent = msg || '';
        status.style.color = isError ? '#b91c1c' : '#0a192f';
    }

    // Close handlers
    close.addEventListener('click', () => wrapper.style.display = 'none');
    window.addEventListener('click', (e) => {
        if (e.target === wrapper) wrapper.style.display = 'none';
    });

    // Export data
    document.getElementById('admin-export').addEventListener('click', () => {
        try {
            const exportObj = {
                version: 1,
                exportedAt: new Date().toISOString(),
                posts: (typeof getAllPosts === 'function') ? getAllPosts() : JSON.parse(localStorage.getItem('du_posts')||'[]'),
                readFlags: Object.keys(localStorage).filter(k => k.startsWith('du_read_')).reduce((acc,k)=>{acc[k]=localStorage.getItem(k);return acc;}, {})
            };
            dataArea.value = JSON.stringify(exportObj, null, 2);
            setStatus('Exported current data to JSON area');
        } catch (e) {
            setStatus('Export failed: ' + e.message, true);
        }
    });

    // Import data
    document.getElementById('admin-import').addEventListener('click', () => {
        try {
            const obj = JSON.parse(dataArea.value || '{}');
            if (obj && Array.isArray(obj.posts)) {
                if (typeof saveAllPosts === 'function') {
                    saveAllPosts(obj.posts);
                } else {
                    localStorage.setItem('du_posts', JSON.stringify(obj.posts));
                }
            }
            if (obj && obj.readFlags && typeof obj.readFlags === 'object') {
                // Clear existing read flags first
                Object.keys(localStorage).forEach(k => { if (k.startsWith('du_read_')) localStorage.removeItem(k); });
                Object.keys(obj.readFlags).forEach(k => localStorage.setItem(k, obj.readFlags[k]));
            }
            if (window.DU && window.DU.forum && typeof DU.forum.initialize === 'function') {
                DU.forum.initialize();
            }
            setStatus('Imported data successfully');
        } catch (e) {
            setStatus('Import failed: ' + e.message, true);
        }
    });

    // Seed demo posts
    document.getElementById('admin-seed').addEventListener('click', () => {
        try {
            if (typeof initializeTestPosts === 'function') {
                initializeTestPosts();
                setStatus('Seeded demo posts');
            } else {
                setStatus('Seeding not available (initializeTestPosts missing)', true);
            }
        } catch (e) {
            setStatus('Seeding failed: ' + e.message, true);
        }
    });

    // Clear forum data
    document.getElementById('admin-clear').addEventListener('click', () => {
        try {
            localStorage.removeItem('du_posts');
            Object.keys(localStorage).forEach(k => { if (k.startsWith('du_read_')) localStorage.removeItem(k); });
            if (window.DU && window.DU.forum && typeof DU.forum.initialize === 'function') {
                DU.forum.initialize();
            }
            setStatus('Cleared posts and read flags');
        } catch (e) {
            setStatus('Clear failed: ' + e.message, true);
        }
    });
}