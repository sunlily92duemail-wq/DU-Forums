// Handle subcategory post listings and navigation
let currentPage = 1;
const POSTS_PER_PAGE = 10;

function initializeSubcategoryPage() {
    // Get subcategory ID from the URL
    const urlParams = new URLSearchParams(window.location.search);
    const subcategoryId = urlParams.get('id');
    
    if (!subcategoryId) {
        showError('Subcategory not found');
        return;
    }

    // Restrict access to chat rooms for non-privileged users
    const chatRoomIds = ["chat-overview","chat-docs","chat-ops","chat-ra-reports"];
    if (chatRoomIds.includes(subcategoryId)) {
        const user = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
        const role = (user && user.role ? String(user.role) : 'user').toLowerCase();
        const isPrivileged = role === 'admin' || role === 'mod' || role === 'moderator';
        if (!isPrivileged) {
            showError('This category is only accessible to admins and moderators.');
            return;
        }
    }

    // Update breadcrumb and title
    updatePageInfo(subcategoryId);
    
    // Load and display posts
    displayPosts(subcategoryId, currentPage);

    // Setup back button
    $('#back-to-forum').on('click', () => {
        window.location.href = '../index.html';
    });

    // Setup new post functionality
    setupNewPostModal(subcategoryId);
}

function updatePageInfo(subcategoryId) {
    // Get page title from global config
    const pageTitle = (window.DU && window.DU.subcategoryTitles && window.DU.subcategoryTitles[subcategoryId]) || 'Forum Subcategory';
    $('#subcategory-title').text(pageTitle);
    document.title = `${pageTitle} - DU Forums`;

    // Update breadcrumb
    $('#current-page').text(pageTitle);
}

async function displayPosts(subcategoryId, page = 1) {
    const allPosts = getSubcategoryPosts(subcategoryId);
    const postsContainer = document.getElementById('posts-list');
    const paginationContainer = document.getElementById('pagination-controls');

    console.log(`Subcategory: ${subcategoryId}, Total posts: ${allPosts ? allPosts.length : 0}`);

    if (!allPosts || allPosts.length === 0) {
        postsContainer.innerHTML = '<p class="no-posts">No posts in this category yet.</p>';
        if (paginationContainer) paginationContainer.innerHTML = '';
        return;
    }

    // Calculate pagination
    const totalPages = Math.ceil(allPosts.length / POSTS_PER_PAGE);
    currentPage = Math.min(Math.max(1, page), totalPages); // clamp to valid range
    const startIdx = (currentPage - 1) * POSTS_PER_PAGE;
    const endIdx = startIdx + POSTS_PER_PAGE;
    const posts = allPosts.slice(startIdx, endIdx);

    console.log(`Page ${currentPage}/${totalPages}, showing posts ${startIdx}-${endIdx}`);

    const postsHTML = posts.map(post => `
        <article class="post" data-post-id="${post.id}">
            <div class="post-header">
                <h3 class="post-title">${post.title}</h3>
                <span class="post-meta">
                    Posted by ${post.author || 'Unknown'} on ${formatDate(post.createdAt)}
                </span>
            </div>
            <div class="post-preview">${(post.content || '').replace(/<[^>]+>/g, '').substring(0, 150)}...</div>
            <div class="post-footer">
                <button class="view-post-btn" data-post-id="${post.id}">View</button>
                <button class="edit-post-btn" data-post-id="${post.id}">Edit</button>
                <button class="delete-post-btn" data-post-id="${post.id}">Delete</button>
            </div>
        </article>
    `).join('');

    postsContainer.innerHTML = postsHTML;

    // Render pagination controls
    renderPagination(subcategoryId, currentPage, totalPages);

    // Add click handlers to posts
    document.querySelectorAll('.view-post-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const postId = btn.dataset.postId;
            showPostDetail(postId, subcategoryId);
        });
    });
    document.querySelectorAll('.edit-post-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const postId = btn.dataset.postId;
            showEditPostModal(postId, subcategoryId);
        });
    });
    document.querySelectorAll('.delete-post-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const postId = btn.dataset.postId;
            if (confirm('Are you sure you want to delete this post?')) {
                deletePost(postId);
                displayPosts(subcategoryId, currentPage);
            }
        });
    });
}

function renderPagination(subcategoryId, current, total) {
    const container = document.getElementById('pagination-controls');
    console.log(`Rendering pagination: current=${current}, total=${total}, container exists=${!!container}`);
    
    if (!container) {
        console.error('Pagination container not found!');
        return;
    }
    
    if (total <= 1) {
        container.innerHTML = '';
        console.log('Only 1 page or less, hiding pagination');
        return;
    }

    let html = '<div style="display:inline-flex;gap:6px;align-items:center;">';
    
    // Previous button
    if (current > 1) {
        html += `<button class="page-btn" data-page="${current - 1}" style="padding:6px 12px;cursor:pointer;">← Prev</button>`;
    }

    // Page numbers (show max 7 with ellipsis)
    const maxButtons = 7;
    let startPage = Math.max(1, current - Math.floor(maxButtons / 2));
    let endPage = Math.min(total, startPage + maxButtons - 1);
    
    if (endPage - startPage < maxButtons - 1) {
        startPage = Math.max(1, endPage - maxButtons + 1);
    }

    if (startPage > 1) {
        html += `<button class="page-btn" data-page="1" style="padding:6px 10px;cursor:pointer;">1</button>`;
        if (startPage > 2) html += '<span style="padding:0 4px;">...</span>';
    }

    for (let p = startPage; p <= endPage; p++) {
        const isActive = p === current;
        html += `<button class="page-btn" data-page="${p}" style="padding:6px 10px;cursor:pointer;${isActive ? 'background:#3b82f6;color:#fff;font-weight:bold;' : ''}">${p}</button>`;
    }

    if (endPage < total) {
        if (endPage < total - 1) html += '<span style="padding:0 4px;">...</span>';
        html += `<button class="page-btn" data-page="${total}" style="padding:6px 10px;cursor:pointer;">${total}</button>`;
    }

    // Next button
    if (current < total) {
        html += `<button class="page-btn" data-page="${current + 1}" style="padding:6px 12px;cursor:pointer;">Next →</button>`;
    }

    html += '</div>';
    container.innerHTML = html;

    // Wire up click handlers
    container.querySelectorAll('.page-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const page = parseInt(this.dataset.page, 10);
            displayPosts(subcategoryId, page);
            // Scroll to top of posts
            document.getElementById('posts-list').scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });
}

function showError(message) {
    const container = document.getElementById('posts-container');
    container.innerHTML = `
        <div class="error-message">
            <p>${message}</p>
            <button id="back-to-forum">Return to Forum</button>
        </div>
    `;
}

function setupNewPostModal(subcategoryId) {
    const modal = document.getElementById('new-post-modal');
    const newPostBtn = document.getElementById('new-post-btn');
    const closeBtn = modal.querySelector('.close');
    const cancelBtn = modal.querySelector('.cancel-btn');
    const form = document.getElementById('new-post-form');
    const errorElement = document.getElementById('post-error');

    // Check if user is logged in
    if (!isLoggedIn()) {
        newPostBtn.addEventListener('click', () => {
            alert('Please log in to create a post');
        });
        return;
    }

    // Show modal
    newPostBtn.addEventListener('click', () => {
        modal.style.display = 'block';
    });

    // Hide modal
    [closeBtn, cancelBtn].forEach(btn => {
        btn.addEventListener('click', () => {
            modal.style.display = 'none';
            form.reset();
            errorElement.textContent = '';
        });
    });

    // Close on outside click
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.style.display = 'none';
            form.reset();
            errorElement.textContent = '';
        }
    });

    // Handle form submission
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const title = document.getElementById('post-title').value.trim();
        const content = ((window.tinymce && tinymce.get('post-content')) ? tinymce.get('post-content').getContent() : document.getElementById('post-content').value).trim();

        // Validate
        if (title.length < 5) {
            errorElement.textContent = 'Title must be at least 5 characters long';
            return;
        }
        const plainTextLength = (content || '').replace(/<[^>]+>/g, '').length;
        if (plainTextLength < 20) {
            errorElement.textContent = 'Content must be at least 20 characters long';
            return;
        }
        if ((content || '').length > 60000) {
            errorElement.textContent = 'Content must be 60,000 characters or fewer';
            return;
        }

        try {
            addPost(subcategoryId, {
                title,
                content,
                author: localStorage.getItem('du_username') || 'User'
            });
            displayPosts(subcategoryId, 1); // Reset to page 1 after adding new post
            modal.style.display = 'none';
            form.reset();
            errorElement.textContent = '';
            if (window.tinymce && tinymce.get('post-content')) tinymce.get('post-content').setContent('');
        } catch (err) {
            errorElement.textContent = err.message || 'Failed to create post';
        }
    });

}

function showEditPostModal(postId, subcategoryId) {
    const modal = document.getElementById('edit-post-modal');
    const closeBtn = modal.querySelector('.close');
    const cancelBtn = modal.querySelector('.cancel-btn');
    const form = document.getElementById('edit-post-form');
    const errorElement = document.getElementById('edit-error');
    const post = getPost(postId);
    if (!post) return;

    document.getElementById('edit-title').value = post.title;
    document.getElementById('edit-content').value = post.content;
    modal.style.display = 'block';

    function closeModal() {
        modal.style.display = 'none';
        form.reset();
        errorElement.textContent = '';
    }
    [closeBtn, cancelBtn].forEach(btn => {
        btn.onclick = closeModal;
    });
    window.onclick = function(e) {
        if (e.target === modal) closeModal();
    };

    form.onsubmit = function(e) {
        e.preventDefault();
        const title = document.getElementById('edit-title').value.trim();
        const content = document.getElementById('edit-content').value.trim();
        if (title.length < 5) {
            errorElement.textContent = 'Title must be at least 5 characters long';
            return;
        }
        const plainTextLength = (content || '').replace(/<[^>]+>/g, '').length;
        if (plainTextLength < 20) {
            errorElement.textContent = 'Content must be at least 20 characters long';
            return;
        }
        if ((content || '').length > 60000) {
            errorElement.textContent = 'Content must be 60,000 characters or fewer';
            return;
        }
        updatePost(postId, {
            title,
            content
        });
        displayPosts(subcategoryId, currentPage); // Keep current page after edit
        closeModal();
    };
}
