// Test data generator for forum posts
window.DU = window.DU || {};
window.DU.testData = {
  // Add sample posts to a subcategory
  addSamplePosts: function(subcategoryId, count = 25) {
    const posts = JSON.parse(localStorage.getItem('du_posts') || '[]');
    const authors = ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Henry'];
    
    for (let i = 1; i <= count; i++) {
      const id = Date.now().toString() + Math.floor(Math.random() * 10000) + i;
      const author = authors[Math.floor(Math.random() * authors.length)];
      const post = {
        id: id,
        subcategory: subcategoryId,
        title: `Sample Post #${i} - ${subcategoryId}`,
        content: `<p>This is sample post number ${i} in the ${subcategoryId} category.</p><p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>`,
        author: author,
        createdAt: new Date(Date.now() - (count - i) * 3600000).toISOString(), // Spread over time
        updatedAt: new Date(Date.now() - (count - i) * 3600000).toISOString()
      };
      posts.push(post);
    }
    
    localStorage.setItem('du_posts', JSON.stringify(posts));
    console.log(`Added ${count} sample posts to ${subcategoryId}`);
    return posts.length;
  },
  
  // Clear all posts
  clearAllPosts: function() {
    localStorage.removeItem('du_posts');
    console.log('Cleared all posts');
  },
  
  // Add posts to multiple subcategories
  seedAllCategories: function() {
    const categories = ['overview', 'introductions', 'story', 'living'];
    categories.forEach(cat => {
      this.addSamplePosts(cat, 15);
    });
    console.log('Seeded all categories with sample posts');
  }
};

// Auto-run if page has hash #seed
if (window.location.hash === '#seed') {
  window.addEventListener('DOMContentLoaded', function() {
    console.log('Seeding test data...');
    window.DU.testData.seedAllCategories();
    // Remove hash and reload
    window.location.hash = '';
    window.location.reload();
  });
}
