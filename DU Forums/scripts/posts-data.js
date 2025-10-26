// Sample posts data structure for forum subcategories
const forumPosts = {
    'overview': [
        {
            id: 1,
            title: 'Welcome to Depression Forums',
            author: 'Admin',
            date: '2025-10-01',
            content: 'Welcome to our supportive community. Here you\'ll find resources and connections to help you on your journey.',
            replies: 5,
            lastReply: '2025-10-23'
        },
        {
            id: 2,
            title: 'Forum Guidelines and Rules',
            author: 'Moderator',
            date: '2025-10-02',
            content: 'Please read our community guidelines for a safe and supportive environment.',
            replies: 2,
            lastReply: '2025-10-20'
        }
    ],
    'introductions': [
        {
            id: 1,
            title: 'New Member from London',
            author: 'JohnD',
            date: '2025-10-15',
            content: 'Hi everyone, I\'m John from London. Looking forward to being part of this community.',
            replies: 3,
            lastReply: '2025-10-16'
        }
    ],
    'story': [
        {
            id: 1,
            title: 'My Journey with Depression',
            author: 'Sarah123',
            date: '2025-10-10',
            content: 'I wanted to share my experience and how I\'ve been managing...',
            replies: 8,
            lastReply: '2025-10-22'
        }
    ],
    'living': [
        {
            id: 1,
            title: 'Daily Coping Strategies',
            author: 'Mindful2025',
            date: '2025-10-18',
            content: 'Here are some strategies that have helped me in my daily life...',
            replies: 12,
            lastReply: '2025-10-23'
        }
    ]
};

// Helper function to get posts for a specific subcategory
function getSubcategoryPosts(subcategoryId) {
    return forumPosts[subcategoryId] || [];
}

// Helper function to format date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });
}