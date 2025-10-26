// Forum data structure
const forumData = {
  overview: {
    title: "Depression Forums - An Overview",
    threads: [
      {
        title: "Welcome to the Overview Forum",
        content: `
          <p>Hello everyone! This is the first post in the Overview forum.</p>
          <p>Here we discuss the basics of how this community works.</p>
          <div class="reply"><strong>User1:</strong> Welcome aboard!</div>
          <div class="reply"><strong>User2:</strong> Glad to be here!</div>
        `
      },
      {
        title: "Forum Rules and Guidelines",
        content: `
          <p>Please read the rules before posting.</p>
          <div class="reply"><strong>Moderator:</strong> Thank you for following the community guidelines.</div>
        `
      }
    ]
  },
  introductions: {
    title: "New Member Introductions",
    threads: [
      {
        title: "Say Hello!",
        content: `
          <p>Introduce yourself here. Tell us your story.</p>
          <div class="reply"><strong>User3:</strong> Hello everyone! Happy to be here.</div>
        `
      },
      {
        title: "Tips for New Members",
        content: `
          <p>Some quick tips for getting started on the forum.</p>
          <div class="reply"><strong>User4:</strong> Thanks! This really helps new users.</div>
        `
      }
    ]
  },
  profiles: {
    title: "Profiles",
    threads: [
      {
        title: "How to Edit Your Profile",
        content: `
          <p>Go to your settings to update your bio and profile photo.</p>
          <div class="reply"><strong>Admin:</strong> Remember to save changes!</div>
        `
      }
    ]
  }
};

// UI references
const categoriesSection = document.getElementById("categories");
const threadsSection = document.getElementById("threads");
const threadViewSection = document.getElementById("thread-view");

const threadsTitle = document.getElementById("threads-title");
const threadsList = document.getElementById("threads-list");
const threadTitle = document.getElementById("thread-title");
const threadContent = document.getElementById("thread-content");

// Buttons
const backToCategories = document.getElementById("back-to-categories");
const backToThreads = document.getElementById("back-to-threads");

// Subcategory click handler
document.querySelectorAll(".subcategory").forEach(button => {
  button.addEventListener("click", () => {
    const categoryKey = button.dataset.category;
    const category = forumData[categoryKey];
    if (!category) return;

    // Populate threads
    threadsTitle.textContent = category.title;
    threadsList.innerHTML = category.threads
      .map((thread, i) => `<li><button class="thread" data-category="${categoryKey}" data-index="${i}">${thread.title}</button></li>`)
      .join("");

    // Switch views
    categoriesSection.style.display = "none";
    threadsSection.style.display = "block";
  });
});

// Thread click handler (delegation)
threadsList.addEventListener("click", e => {
  if (e.target.classList.contains("thread")) {
    const categoryKey = e.target.dataset.category;
    const threadIndex = e.target.dataset.index;
    const thread = forumData[categoryKey].threads[threadIndex];

    threadTitle.textContent = thread.title;
    threadContent.innerHTML = thread.content;

    // Switch views
    threadsSection.style.display = "none";
    threadViewSection.style.display = "block";
  }
});

// Back buttons
backToCategories.addEventListener("click", () => {
  threadsSection.style.display = "none";
  categoriesSection.style.display = "block";
});

backToThreads.addEventListener("click", () => {
  threadViewSection.style.display = "none";
  threadsSection.style.display = "block";
});
