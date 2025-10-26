// Read/Unread post tracking functionality
class ReadTracker {
    constructor() {
        this.storageKey = 'forum_read_posts';
        this.readPosts = this.loadReadPosts();
    }

    // Load read posts from localStorage
    loadReadPosts() {
        const stored = localStorage.getItem(this.storageKey);
        return stored ? JSON.parse(stored) : {};
    }

    // Save read posts to localStorage
    saveReadPosts() {
        localStorage.setItem(this.storageKey, JSON.stringify(this.readPosts));
    }

    // Mark a post as read
    markAsRead(categoryKey, threadIndex) {
        const postKey = `${categoryKey}-${threadIndex}`;
        this.readPosts[postKey] = true;
        this.saveReadPosts();
    }

    // Check if a post has been read
    isRead(categoryKey, threadIndex) {
        const postKey = `${categoryKey}-${threadIndex}`;
        return !!this.readPosts[postKey];
    }

    // Update thread UI to show read/unread status
    updateThreadUI(threadElement, categoryKey, threadIndex) {
        if (this.isRead(categoryKey, threadIndex)) {
            threadElement.classList.add('read');
        } else {
            threadElement.classList.remove('read');
        }
    }

    // Clear all read status (for testing or user preference)
    clearReadStatus() {
        this.readPosts = {};
        this.saveReadPosts();
    }
}

// Initialize the read tracker
const readTracker = new ReadTracker();

// Add this to your existing thread click handler
document.addEventListener('DOMContentLoaded', () => {
    const threadsList = document.getElementById('threads-list');
    if (threadsList) {
        threadsList.addEventListener('click', e => {
            if (e.target.classList.contains('thread')) {
                const categoryKey = e.target.dataset.category;
                const threadIndex = parseInt(e.target.dataset.index);
                
                // Mark as read when clicked
                readTracker.markAsRead(categoryKey, threadIndex);
                readTracker.updateThreadUI(e.target, categoryKey, threadIndex);
            }
        });
    }
});