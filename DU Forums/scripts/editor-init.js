// Editor initialization
function initializeEditor() {
    // Only initialize TinyMCE if it's available (avoid errors when cloud API key blocks usage)
    if (window.tinymce && typeof initializeTinyMCE === 'function') {
        try {
            initializeTinyMCE('#post-content');
        } catch (err) {
            console.warn('TinyMCE initialization failed:', err);
        }
    } else {
        // Fallback: leave the plain <textarea> usable for users to type content.
        console.info('TinyMCE not available — using plain textarea fallback for post content.');
    }

    // Add modal open handler to (re)initialize editor if TinyMCE is available
    $('#new-post-btn').on('click', function() {
        if (window.tinymce && typeof initializeTinyMCE === 'function' && !tinymce.get('post-content')) {
            try {
                initializeTinyMCE('#post-content');
            } catch (err) {
                console.warn('TinyMCE initialization on modal open failed:', err);
            }
        }
    });

    // Clean up TinyMCE instances when closing modals (only if TinyMCE exists)
    document.querySelectorAll('.close, .modal').forEach(element => {
        element.addEventListener('click', function(e) {
            if (e.target === this && window.tinymce) {
                try {
                    tinymce.remove('#post-content');
                    tinymce.remove('#edit-content');
                } catch (err) {
                    // ignore cleanup errors
                }
            }
        });
    });

    // Note: form submission for new posts is handled in subcategory.js which integrates TinyMCE content
}