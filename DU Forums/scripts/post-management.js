
// LocalStorage-based post management for demo
function getAllPosts() {
    return JSON.parse(localStorage.getItem('du_posts') || '[]');
}

function saveAllPosts(posts) {
    localStorage.setItem('du_posts', JSON.stringify(posts));
}

function getSubcategoryPosts(subcategoryId) {
    const posts = getAllPosts();
    if (!subcategoryId) return posts;
    return posts.filter(p => String(p.subcategory) === String(subcategoryId));
}

function getPost(postId) {
    const posts = getAllPosts();
    return posts.find(p => String(p.id) === String(postId)) || null;
}

function addPost(subcategoryId, post) {
    const posts = getAllPosts();
    const id = Date.now().toString() + Math.floor(Math.random()*1000);
    const newPost = {
        id,
        subcategory: subcategoryId,
        title: post.title,
        content: post.content,
        author: post.author || 'User',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    posts.push(newPost);
    saveAllPosts(posts);
    return newPost;
}

function updatePost(postId, updates) {
    const posts = getAllPosts();
    const idx = posts.findIndex(p => String(p.id) === String(postId));
    if (idx === -1) return null;
    posts[idx] = {
        ...posts[idx],
        ...updates,
        updatedAt: new Date().toISOString()
    };
    saveAllPosts(posts);
    return posts[idx];
}

function deletePost(postId) {
    let posts = getAllPosts();
    posts = posts.filter(p => String(p.id) !== String(postId));
    saveAllPosts(posts);
    return true;
}

// Helper function to format dates
function formatDate(date) {
    if (!date) return '';
    return new Date(date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Example posts for testing
function initializeTestPosts() {
    if (getAllPosts().length === 0) {
        addPost(1, {
            title: "Welcome to the Forum",
            content: "This is a test post to demonstrate the forum functionality. Feel free to interact with it!",
            author: "Admin"
        });
        addPost(1, {
            title: "Forum Rules and Guidelines",
            content: "Please read and follow our community guidelines to ensure a positive experience for everyone.",
            author: "Moderator"
        });
    }
}