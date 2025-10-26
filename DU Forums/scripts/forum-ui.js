// Forum UI helper functions
window.DU = window.DU || {};
window.DU.forum = {
    // Initialize dropdown menus
    initializeDropdowns: function() {
        $('.dropdown-toggle').on('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            $(this).next('.dropdown-menu').toggle();
        });

        // Close dropdowns when clicking outside
        $(document).on('click', function(e) {
            if (!$(e.target).closest('.dropdown').length) {
                $('.dropdown-menu').hide();
            }
        });
    },

    // Initialize code editor features
    initializeCodeEditor: function(textarea) {
        if (!textarea) return;
        
        // Add tab support
        $(textarea).on('keydown', function(e) {
            if (e.keyCode === 9) { // tab key
                e.preventDefault();
                
                var start = this.selectionStart;
                var end = this.selectionEnd;
                
                $(this).val($(this).val().substring(0, start)
                    + "    "
                    + $(this).val().substring(end));
                
                this.selectionStart = this.selectionEnd = start + 4;
            }
        });
    },

    // Initialize all textareas that need code editing
    initializeAllCodeEditors: function() {
        $('textarea[data-code-editor]').each(function() {
            DU.forum.initializeCodeEditor(this);
        });
    },

    // Show/hide elements
    showElement: function(selector) {
        $(selector).show();
    },
    
    hideElement: function(selector) {
        $(selector).hide();
    },

    // Toggle element visibility
    toggleElement: function(selector) {
        $(selector).toggle();
    },

    // Initialize the forum UI
    initialize: function() {
        this.initializeDropdowns();
        this.initializeAllCodeEditors();
        
        // Initialize any tooltips
        $('[data-tooltip]').each(function() {
            $(this).tooltip({
                title: $(this).data('tooltip'),
                placement: $(this).data('tooltip-placement') || 'top'
            });
        });
    }
};

// Initialize when document is ready
$(document).ready(function() {
    if (window.DU && window.DU.forum) {
        window.DU.forum.initialize();
    }
});

// Forum UI logic for read/unread tracking
(function(window, $) {
  'use strict';

  // Utility: get/set read state in localStorage
  function getReadState(type, id) {
    const key = `du_read_${type}_${id}`;
    return localStorage.getItem(key) === '1';
  }
  function setReadState(type, id, val) {
    const key = `du_read_${type}_${id}`;
    localStorage.setItem(key, val ? '1' : '0');
  }
  function clearAllReadStates() {
    Object.keys(localStorage).forEach(k => {
      if (k.startsWith('du_read_')) localStorage.removeItem(k);
    });
  }
  function markAllAsRead() {
    $('.subcategory').each(function() {
      setReadState('forum', $(this).data('category'), true);
    });
    // You can extend for threads/posts as needed
    updateForumIconsAndBadges();
  }
  // Removed markAllAsUnread by request

  // UI: update forum icons based on read/unread state
  function updateForumIcons() {
    $('.subcategory').each(function() {
      const cat = $(this).data('category');
      if (getReadState('forum', cat)) {
        $(this).removeClass('unread').addClass('read');
      } else {
        $(this).removeClass('read').addClass('unread');
      }
    });
  }

  // Add notification badges to unread forums
  function updateNotificationBadges() {
    $('.subcategory').each(function() {
      const cat = $(this).data('category');
      let badge = $(this).find('.notif-badge');
      if (!getReadState('forum', cat)) {
        if (badge.length === 0) {
          badge = $('<span class="notif-badge" style="background:#e53935;color:#fff;border-radius:8px;padding:2px 6px;font-size:11px;margin-left:6px;">New</span>');
          $(this).append(badge);
        }
      } else {
        badge.remove();
      }
    });
  }

  // Add mark all as read/unread buttons
  function addMarkAllButtons() {
    if ($('#mark-all-controls').length) return;
    const controls = $('<div id="mark-all-controls" style="text-align:center;margin-bottom:16px;"></div>');
    const readBtn = $('<button type="button">Mark All as Read</button>').on('click', markAllAsRead);
    controls.append(readBtn);
    $('#categories').prepend(controls);
  }

  // (notifications bulk-read button removed per request)

  // Update both icons and badges
  function updateForumIconsAndBadges() {
    updateForumIcons();
    updateNotificationBadges();
  }

  // Consolidated initialization: extend existing DU.forum.initialize instead of overwriting
  window.DU = window.DU || {};
  window.DU.forum = window.DU.forum || {};
  const coreInitialize = window.DU.forum.initialize; // from helper block above
  window.DU.forum.initialize = function() {
    // Run original helper init if present (dropdowns, editors, tooltips)
    if (typeof coreInitialize === 'function') coreInitialize.call(window.DU.forum);


    // Then run read/unread UI wiring
    // Removed per request: do not render 'Mark All as Read' button anymore
    updateForumIconsAndBadges();
    $('.subcategory').off('click.duRead').on('click.duRead', function() {
      setReadState('forum', $(this).data('category'), true);
      updateForumIconsAndBadges();
    });
  };

})(window, jQuery);