// Notifications (bell) for unread messages and post reports (frontend-only)
(function(window, document){
  'use strict';

  const REPORTS_KEY = 'du_reports';
  const POLL_MS = 2500;

  // Utils
  function getCurrentUser(){
    try { return (window.getCurrentUser && window.getCurrentUser()) || null; } catch { return null; }
  }
  function getInboxUnreadCount(){
    const user = getCurrentUser();
    if (!user || !user.username || !window.DU || !DU.messages || typeof DU.messages.getInbox !== 'function') return 0;
    try {
      const inbox = DU.messages.getInbox(user.username) || [];
      return inbox.filter(m => !m.read).length;
    } catch { return 0; }
  }
  function getAllReports(){
    try { return JSON.parse(localStorage.getItem(REPORTS_KEY) || '[]'); } catch { return []; }
  }
  function saveAllReports(arr){
    localStorage.setItem(REPORTS_KEY, JSON.stringify(arr||[]));
  }
  function addReport(rep){
    const arr = getAllReports();
    const id = 'r_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2,8);
    arr.push(Object.assign({ id, date: new Date().toISOString(), handled:false }, rep || {}));
    saveAllReports(arr);
    // notify listeners
    try { document.dispatchEvent(new CustomEvent('du:reports-updated')); } catch {}
    return id;
  }
  function getPendingReports(){
    return getAllReports().filter(r => !r.handled);
  }
  function canModerate(){
    const u = getCurrentUser();
    const role = (u && u.role ? String(u.role) : 'user').toLowerCase();
    return role === 'admin' || role === 'mod' || role === 'moderator';
  }

  // UI elements
  function ensureStyles(){
    if (document.getElementById('du-notify-styles')) return;
    const css = `
      .du-bell{position:fixed;top:12px;right:12px;z-index:9999;background:#0a192f;color:#e5f0ff;border:1px solid #3b82f6;border-radius:999px;padding:8px 10px;font-size:14px;line-height:1;cursor:pointer;display:flex;align-items:center;gap:8px;box-shadow:0 2px 8px rgba(0,0,0,0.25)}
      .du-bell-badge{background:#ef4444;color:#fff;border-radius:999px;padding:2px 6px;font-size:12px;min-width:18px;text-align:center}
      .du-bell-panel{position:fixed;top:48px;right:12px;z-index:9999;background:#0f243a;color:#e5f0ff;border:1px solid #3b82f6;border-radius:8px;min-width:260px;box-shadow:0 4px 16px rgba(0,0,0,0.35);display:none}
      .du-bell-panel header{padding:8px 10px;border-bottom:1px solid #1e3a8a;font-weight:600}
      .du-bell-panel .row{display:flex;justify-content:space-between;align-items:center;padding:10px}
      .du-bell-panel .row + .row{border-top:1px solid #1e3a8a}
      .du-bell-panel .row .meta{opacity:0.9}
      .du-link-btn{background:#1e40af;color:#fff;border:none;border-radius:6px;padding:6px 10px;cursor:pointer}
      .du-link-btn:hover{background:#1b39a0}
      @media (max-width:600px){ .du-bell{top:auto;bottom:12px;} .du-bell-panel{top:auto;bottom:48px;} }
      .du-modal{position:fixed;inset:0;background:rgba(0,0,0,0.5);display:none;z-index:10000}
      .du-modal .content{background:#0f243a;color:#e5f0ff;border:1px solid #3b82f6;max-width:800px;margin:8vh auto;padding:14px;border-radius:8px}
      .du-table{width:100%;border-collapse:collapse}
      .du-table th,.du-table td{border-bottom:1px solid #1e3a8a;padding:8px;text-align:left;vertical-align:top}
      .du-actions{display:flex;gap:8px;flex-wrap:wrap}
    `;
    const style = document.createElement('style');
    style.id = 'du-notify-styles';
    style.textContent = css;
    document.head.appendChild(style);
  }

  function ensureBell(){
    if (document.getElementById('du-bell')) return;
    ensureStyles();
    const btn = document.createElement('button');
    btn.id = 'du-bell';
    btn.className = 'du-bell';
    btn.setAttribute('aria-label', 'Notifications');
    btn.innerHTML = `<span aria-hidden="true">🔔</span> <span class="du-bell-badge" id="du-bell-badge">0</span>`;

  // Place bell inside header bar at top right
  let bellBar = document.getElementById('notif-bell-bar');
  if (!bellBar) {
    bellBar = document.createElement('div');
    bellBar.id = 'notif-bell-bar';
    bellBar.style.position = 'absolute';
    bellBar.style.top = '10px';
    bellBar.style.right = '10px';
    bellBar.style.zIndex = '1000';
    const headerContent = document.querySelector('.header-content');
    if (headerContent) {
      headerContent.style.position = 'relative';
      headerContent.appendChild(bellBar);
    } else {
      document.body.appendChild(bellBar);
    }
  }
  bellBar.innerHTML = '';
  bellBar.appendChild(btn);

    const panel = document.createElement('div');
    panel.id = 'du-bell-panel';
    panel.className = 'du-bell-panel';
    panel.innerHTML = `
      <header>Notifications</header>
      <div class="row">
        <div>
          <div><strong>Messages</strong></div>
          <div class="meta"><span id="du-meta-msg">0</span> unread</div>
        </div>
        <button class="du-link-btn" id="du-open-inbox">Open Inbox</button>
      </div>
      <div class="row" id="du-row-reports" style="display:none;">
        <div>
          <div><strong>Reports</strong></div>
          <div class="meta"><span id="du-meta-rep">0</span> pending</div>
        </div>
        <button class="du-link-btn" id="du-open-reports">Open Reports</button>
      </div>
    `;
    document.body.appendChild(panel);

    btn.addEventListener('click', function(){
      panel.style.display = (panel.style.display === 'none' || !panel.style.display) ? 'block' : 'none';
    });
    document.addEventListener('click', function(e){
      if (!panel.contains(e.target) && e.target !== btn) {
        panel.style.display = 'none';
      }
    });
    document.getElementById('du-open-inbox').addEventListener('click', function(){
      if (window.DU && DU.messages && typeof DU.messages.openInbox === 'function') DU.messages.openInbox();
      panel.style.display = 'none';
    });
    document.getElementById('du-open-reports').addEventListener('click', function(){
      openReportsModal();
      panel.style.display = 'none';
    });
  }

  function refresh(){
    const u = getCurrentUser();
    const bell = document.getElementById('du-bell');
    const badge = document.getElementById('du-bell-badge');
    const metaMsg = document.getElementById('du-meta-msg');
    const metaRep = document.getElementById('du-meta-rep');
    const rowRep = document.getElementById('du-row-reports');
    if (!bell) return;
    if (!u) { bell.style.display = 'none'; return; }
    bell.style.display = 'flex';
    const unread = getInboxUnreadCount();
    const repCount = canModerate() ? getPendingReports().length : 0;
    const total = unread + repCount;
    if (badge) badge.textContent = String(total);
    if (metaMsg) metaMsg.textContent = String(unread);
    if (rowRep) rowRep.style.display = canModerate() ? 'flex' : 'none';
    if (metaRep) metaRep.textContent = String(repCount);
  }

  function ensureReportsModal(){
    if (document.getElementById('du-reports-modal')) return;
    ensureStyles();
    const modal = document.createElement('div');
    modal.id = 'du-reports-modal';
    modal.className = 'du-modal';
    modal.innerHTML = `
      <div class="content">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <h3 style="margin:0">Pending Reports</h3>
          <button class="du-link-btn" id="du-reports-close">Close</button>
        </div>
        <div id="du-reports-wrap"></div>
      </div>
    `;
    document.body.appendChild(modal);
    document.getElementById('du-reports-close').addEventListener('click', function(){ modal.style.display = 'none'; });
    modal.addEventListener('click', function(e){ if (e.target === modal) modal.style.display = 'none'; });
  }

  function openReportsModal(){
    if (!canModerate()) return;
    ensureReportsModal();
    const modal = document.getElementById('du-reports-modal');
    const wrap = document.getElementById('du-reports-wrap');
    const reps = getPendingReports().sort((a,b)=> new Date(b.date) - new Date(a.date));
    if (reps.length === 0) {
      wrap.innerHTML = '<p>No pending reports.</p>';
    } else {
      wrap.innerHTML = `
        <table class="du-table">
          <thead>
            <tr><th>Date</th><th>Post</th><th>Reason</th><th>By</th><th>Actions</th></tr>
          </thead>
          <tbody>
          ${reps.map(r => `
            <tr data-id="${r.id}">
              <td>${new Date(r.date).toLocaleString()}</td>
              <td><div><strong>${escapeHtml(r.postTitle || '(untitled)')}</strong></div><div style="opacity:.85">in ${escapeHtml(r.subcategoryId||'')}</div></td>
              <td>${escapeHtml(r.reason)}${r.details ? `<div style="opacity:.85;margin-top:4px;white-space:pre-wrap;">${escapeHtml(r.details)}</div>` : ''}</td>
              <td>${escapeHtml(r.reportedBy || 'Anonymous')}</td>
              <td>
                <div class="du-actions">
                  <button class="du-link-btn du-handle">Mark Handled</button>
                  <button class="du-link-btn du-delete" style="background:#b91c1c">Delete</button>
                </div>
              </td>
            </tr>
          `).join('')}
          </tbody>
        </table>
      `;
      wrap.querySelectorAll('.du-handle').forEach(btn => btn.addEventListener('click', function(){
        const tr = this.closest('tr');
        const id = tr.getAttribute('data-id');
        const arr = getAllReports();
        const r = arr.find(x=>x.id===id);
        if (r) { r.handled = true; saveAllReports(arr); }
        document.dispatchEvent(new CustomEvent('du:reports-updated'));
        openReportsModal();
      }));
      wrap.querySelectorAll('.du-delete').forEach(btn => btn.addEventListener('click', function(){
        const tr = this.closest('tr');
        const id = tr.getAttribute('data-id');
        const arr = getAllReports().filter(x=>x.id!==id);
        saveAllReports(arr);
        document.dispatchEvent(new CustomEvent('du:reports-updated'));
        openReportsModal();
      }));
    }
    modal.style.display = 'block';
  }

  function escapeHtml(s){ return String(s||'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c])); }

  // Initialize
  function init(){
    ensureBell();
    refresh();
    // Poll for changes
    setInterval(refresh, POLL_MS);
    // Storage and custom events
    window.addEventListener('storage', function(e){ if (e && (e.key === REPORTS_KEY || e.key === 'du_messages')) refresh(); });
    document.addEventListener('du:reports-updated', refresh);
    document.addEventListener('visibilitychange', function(){ if (!document.hidden) refresh(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  // Expose API
  window.DU = window.DU || {};
  DU.notifications = {
    refresh: refresh,
    addReport: addReport,
    getReports: getAllReports,
    openReports: openReportsModal
  };

})(window, document);
