// Initialize TinyMCE
function initializeTinyMCE(selector) {
    tinymce.init({
        selector: selector,
        plugins: 'anchor autolink charmap codesample emoticons link lists searchreplace table visualblocks wordcount',
        toolbar: 'undo redo | blocks | bold italic underline strikethrough | link | align lineheight | numlist bullist indent outdent | emoticons charmap | removeformat',
        height: 400,
        menubar: false,
        statusbar: false,
        content_style: 'body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; font-size: 16px; }',
        paste_data_images: true,
        paste_as_text: false,
        browser_spellcheck: true
    });

    // Remove native required attribute from the hidden textarea when TinyMCE replaces it
    try {
        const el = document.querySelector(selector);
        if (el && el.hasAttribute('required')) {
            el.removeAttribute('required');
        }
    } catch (e) {
        // ignore
    }
}

// Show post detail modal
async function showPostDetail(postId, subcategoryId) {
    const post = await getPost(postId);
    if (!post) return;

    // Match IDs in threads/subcategory.html
    const titleEl = document.getElementById('detail-title');
    const authorEl = document.getElementById('detail-author');
    const dateEl = document.getElementById('detail-date');
    const contentEl = document.getElementById('detail-content');
    if (titleEl) titleEl.textContent = post.title;
    if (authorEl) authorEl.textContent = post.author && post.author.username ? post.author.username : (post.author || 'Unknown');
    if (dateEl) dateEl.textContent = formatDate(post.createdAt || post.date);
    if (contentEl) contentEl.innerHTML = post.content || '';

    // Set up action buttons
    document.getElementById('edit-post-btn').onclick = () => showEditPost(postId, subcategoryId);
    document.getElementById('delete-post-btn').onclick = () => confirmDeletePost(postId, subcategoryId);
    document.getElementById('report-post-btn').onclick = () => showReportPost(postId, subcategoryId);

    // Show post detail modal
    const postDetailModal = document.getElementById('post-detail-modal');
    postDetailModal.style.display = 'block';
}

// Show edit post modal
async function showEditPost(postId, subcategoryId) {
    const post = await getPost(postId);
    if (!post) return;

        // Populate title field (fallback-safe IDs)
        const editTitleEl = document.getElementById('edit-post-title') || document.getElementById('edit-title');
        if (editTitleEl) editTitleEl.value = post.title;

        // Initialize TinyMCE for edit content using the existing textarea id 'edit-content'
        if (window.tinymce) {
            if (!tinymce.get('edit-content')) {
                initializeTinyMCE('#edit-content');
            }

            // Set content after a short delay to ensure TinyMCE is ready
            setTimeout(() => {
                if (tinymce.get('edit-content')) tinymce.get('edit-content').setContent(post.content || '');
            }, 100);
        } else {
            // Fallback to plain textarea with id 'edit-content'
            const editContentEl = document.getElementById('edit-content');
            if (editContentEl) editContentEl.value = post.content || '';
        }

    // Set up form submission
    const editForm = document.getElementById('edit-post-form');
    editForm.onsubmit = (e) => {
        e.preventDefault();
        submitEditPost(postId, subcategoryId);
    };

    // Show edit modal
    document.getElementById('post-detail-modal').style.display = 'none';
    document.getElementById('edit-post-modal').style.display = 'block';
}

// Submit edited post
async function submitEditPost(postId, subcategoryId) {
    const editTitleEl = document.getElementById('edit-post-title') || document.getElementById('edit-title');
    const title = (editTitleEl ? editTitleEl.value : '').trim();

    // Get content from TinyMCE if present, otherwise from plain textarea
    let content = '';
    if (window.tinymce && tinymce.get('edit-content')) {
        content = tinymce.get('edit-content').getContent();
    } else {
        const editContentEl = document.getElementById('edit-content');
        content = editContentEl ? editContentEl.value : '';
    }

    const plainTextLength = (content || '').replace(/<[^>]+>/g, '').trim().length;
    const htmlLength = (content || '').length;
    if (!title || title.length < 5) {
        alert('Title must be at least 5 characters long');
        return;
    }
    if (plainTextLength < 20) {
        alert('Content must be at least 20 characters long');
        return;
    }
    if (htmlLength > 60000) {
        alert('Content must be 60,000 characters or fewer');
        return;
    }

    try {
        await updatePost(postId, subcategoryId, { title, content });
        document.getElementById('edit-post-modal').style.display = 'none';
        await displayPosts(subcategoryId);
    } catch (err) {
        alert(err.message || 'Failed to update post');
    }
}

// Show delete confirmation
async function confirmDeletePost(postId, subcategoryId) {
    if (confirm('Are you sure you want to delete this post? This action cannot be undone.')) {
        try {
            await deletePost(postId);
            document.getElementById('post-detail-modal').style.display = 'none';
            await displayPosts(subcategoryId);
        } catch (err) {
            alert(err.message || 'Failed to delete post');
        }
    }
}

// Show report post modal
function showReportPost(postId, subcategoryId) {
    const hidden = document.getElementById('report-post-id');
    if (hidden) hidden.value = postId;
    const detail = document.getElementById('post-detail-modal');
    if (detail) detail.style.display = 'none';
    const modal = document.getElementById('report-post-modal');
    if (modal) modal.style.display = 'block';
}

// Submit post report
async function submitReport(postId, subcategoryId) {
    const reason = (document.getElementById('report-reason')?.value || '').trim();
    const details = (document.getElementById('report-details')?.value || '').trim();
    if (!reason) { alert('Please select a reason'); return; }
    // details optional; keep as provided

    try {
        const post = (typeof getPost === 'function') ? await getPost(postId) : null;
        const user = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
        // Build report object compatible with notifications module
        const rep = {
            postId: postId,
            subcategoryId: subcategoryId || (new URLSearchParams(window.location.search).get('id') || ''),
            postTitle: post && post.title ? post.title : '',
            reason: reason,
            details: details,
            reportedBy: (user && user.username) ? user.username : (localStorage.getItem('du_username') || 'Anonymous')
        };
        // Save to localStorage (du_reports)
        try {
            if (window.DU && DU.notifications && typeof DU.notifications.addReport === 'function') {
                DU.notifications.addReport(rep);
            } else {
                const key = 'du_reports';
                const arr = JSON.parse(localStorage.getItem(key) || '[]');
                arr.push(Object.assign({ id: 'r_'+Date.now().toString(36) }, rep, { date: new Date().toISOString(), handled:false }));
                localStorage.setItem(key, JSON.stringify(arr));
                // emit event best-effort
                try { document.dispatchEvent(new CustomEvent('du:reports-updated')); } catch {}
            }
        } catch (e) { /* ignore */ }

        const modal = document.getElementById('report-post-modal');
        if (modal) modal.style.display = 'none';
        alert('Thank you for your report. Our moderators will review it shortly.');
        // Reset form
        const form = document.getElementById('report-post-form');
        if (form) form.reset();
    } catch (err) {
        alert(err.message || 'Failed to submit report');
    }
}

// Modal close handlers
document.querySelectorAll('.close-modal').forEach(button => {
    button.onclick = function() {
        this.closest('.modal').style.display = 'none';
    };
});

// Close modals when clicking outside
window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
    }
};

// Wire up report form submit and cancel once DOM is ready
document.addEventListener('DOMContentLoaded', function(){
    const form = document.getElementById('report-post-form');
    if (form) {
        form.addEventListener('submit', function(e){
            e.preventDefault();
            const postId = (document.getElementById('report-post-id')?.value) || null;
            const subcategoryId = new URLSearchParams(window.location.search).get('id');
            if (!postId) { alert('No post selected to report.'); return; }
            submitReport(postId, subcategoryId);
        });
        const cancelBtn = form.querySelector('.cancel-btn');
        if (cancelBtn) cancelBtn.addEventListener('click', function(){
            const modal = document.getElementById('report-post-modal');
            if (modal) modal.style.display = 'none';
            form.reset();
        });
    }
});