// Frontend-only Private Messages (localStorage)
(function(window, document){
  'use strict';

  const STORAGE_KEY = 'du_messages';

  function uid(){
    return 'm_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2,8);
  }

  function getAllMessages(){
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch(e){ return []; }
  }
  function saveAllMessages(arr){
    localStorage.setItem(STORAGE_KEY, JSON.stringify(arr||[]));
  }

  function getCurrentUser(){
    try { return (window.getCurrentUser && window.getCurrentUser()) || null; } catch(e){ return null; }
  }

  function getInbox(username){
    return getAllMessages().filter(m => m.to === username && !m.toDeleted);
  }
  function getSent(username){
    return getAllMessages().filter(m => m.from === username && !m.fromDeleted);
  }
  function sendMessage(to, subject, body){
    const user = getCurrentUser();
    if (!user || !user.username) throw new Error('You must be logged in to send messages');
    const msg = {
      id: uid(),
      from: user.username,
      to: (to||'').trim(),
      subject: (subject||'').trim() || '(no subject)',
      body: (body||'').trim(),
      date: new Date().toISOString(),
      read: false,
      toDeleted: false,
      fromDeleted: false
    };
    const all = getAllMessages();
    all.push(msg);
    saveAllMessages(all);
    return msg;
  }
  function markRead(id){
    const all = getAllMessages();
    const m = all.find(x => x.id === id);
    if (m) { m.read = true; saveAllMessages(all); }
  }
  function deleteMessage(id, asUser){
    const all = getAllMessages();
    const m = all.find(x => x.id === id);
    if (m) {
      if (asUser === m.to) m.toDeleted = true;
      if (asUser === m.from) m.fromDeleted = true;
      // Hard delete if both sides deleted
      if (m.toDeleted && m.fromDeleted) {
        saveAllMessages(all.filter(x => x.id !== id));
      } else {
        saveAllMessages(all);
      }
    }
  }

  function ensureModal(){
    if (document.getElementById('messages-modal')) return;
    const wrap = document.createElement('div');
    wrap.id = 'messages-modal';
    wrap.className = 'modal';
    wrap.innerHTML = `
      <div class="modal-content" style="max-width:800px">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h2 style="margin:0">Private Messages</h2>
          <span class="close" id="messages-close" style="cursor:pointer">&times;</span>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 14px;">
          <button id="tab-inbox">Inbox</button>
          <button id="tab-sent">Sent</button>
          <button id="tab-compose">Compose</button>
        </div>
        <div id="messages-status" class="error" style="min-height:18px;"></div>
        <div id="messages-view" style="max-height:50vh; overflow:auto;"></div>
      </div>`;
    document.body.appendChild(wrap);

    document.getElementById('messages-close').addEventListener('click', ()=> wrap.style.display='none');
    window.addEventListener('click', (e)=>{ if (e.target === wrap) wrap.style.display='none'; });

    document.getElementById('tab-inbox').addEventListener('click', openInbox);
    document.getElementById('tab-sent').addEventListener('click', openSent);
    document.getElementById('tab-compose').addEventListener('click', function(){ openCompose(); });
  }

  function open(){ ensureModal(); document.getElementById('messages-modal').style.display='block'; }

  function openInbox(){
    open();
    const user = getCurrentUser();
    const view = document.getElementById('messages-view');
    if (!user) { view.innerHTML = '<p>Please log in to view messages.</p>'; return; }
    const msgs = getInbox(user.username).sort((a,b)=> new Date(b.date)-new Date(a.date));
    if (msgs.length === 0) { view.innerHTML = '<p>No messages.</p>'; return; }
    view.innerHTML = msgs.map(m => `
      <div class="card" data-id="${m.id}" style="margin:10px 0;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div>
            <strong>From:</strong> ${escapeHtml(m.from)}<br/>
            <strong>Subject:</strong> ${escapeHtml(m.subject)}<br/>
            <small>${new Date(m.date).toLocaleString()}</small>
          </div>
          <div>
            <button class="open-msg">Open</button>
            <button class="del-msg" style="background:#e53935">Delete</button>
          </div>
        </div>
        <div class="msg-body" style="display:none;margin-top:8px;white-space:pre-wrap;"></div>
      </div>
    `).join('');
    view.querySelectorAll('.open-msg').forEach(btn => btn.addEventListener('click', function(){
      const card = this.closest('.card');
      const id = card.getAttribute('data-id');
      const all = getAllMessages();
      const m = all.find(x=>x.id===id);
      if (!m) return;
      card.querySelector('.msg-body').textContent = m.body;
      card.querySelector('.msg-body').style.display = 'block';
      markRead(id);
    }));
    view.querySelectorAll('.del-msg').forEach(btn => btn.addEventListener('click', function(){
      const card = this.closest('.card');
      const id = card.getAttribute('data-id');
      deleteMessage(id, user.username);
      openInbox();
    }));
  }

  function openSent(){
    open();
    const user = getCurrentUser();
    const view = document.getElementById('messages-view');
    if (!user) { view.innerHTML = '<p>Please log in to view messages.</p>'; return; }
    const msgs = getSent(user.username).sort((a,b)=> new Date(b.date)-new Date(a.date));
    if (msgs.length === 0) { view.innerHTML = '<p>No sent messages.</p>'; return; }
    view.innerHTML = msgs.map(m => `
      <div class="card" data-id="${m.id}" style="margin:10px 0;">
        <div><strong>To:</strong> ${escapeHtml(m.to)}<br/><strong>Subject:</strong> ${escapeHtml(m.subject)}<br/><small>${new Date(m.date).toLocaleString()}</small></div>
        <div class="msg-body" style="margin-top:8px;white-space:pre-wrap;">${escapeHtml(m.body)}</div>
      </div>
    `).join('');
  }

  function openCompose(prefillTo){
    open();
    const user = getCurrentUser();
    const view = document.getElementById('messages-view');
    if (!user) { view.innerHTML = '<p>Please log in to send messages.</p>'; return; }
    view.innerHTML = `
      <form id="compose-form" class="card" style="margin:10px 0;">
        <div class="form-group">
          <label for="pm-to">To</label>
          <input type="text" id="pm-to" required />
        </div>
        <div class="form-group">
          <label for="pm-subject">Subject</label>
          <input type="text" id="pm-subject" placeholder="(no subject)" />
        </div>
        <div class="form-group">
          <label for="pm-body">Message</label>
          <textarea id="pm-body" rows="6" required></textarea>
        </div>
        <div class="form-actions">
          <button type="submit">Send</button>
        </div>
        <p class="error" id="pm-error"></p>
        <p class="success" id="pm-success" style="color:#1b5e20;"></p>
      </form>`;
    const toInput = document.getElementById('pm-to');
    if (prefillTo) toInput.value = prefillTo;
    document.getElementById('compose-form').addEventListener('submit', function(e){
      e.preventDefault();
      const to = document.getElementById('pm-to').value.trim();
      const subject = document.getElementById('pm-subject').value;
      const body = document.getElementById('pm-body').value;
      const err = document.getElementById('pm-error');
      const ok = document.getElementById('pm-success');
      err.textContent = '';
      ok.textContent = '';
      if (!to) { err.textContent = 'Recipient is required'; return; }
      if (!body || body.trim().length < 1) { err.textContent = 'Message cannot be empty'; return; }
      try {
        sendMessage(to, subject, body);
        ok.textContent = 'Message sent';
        this.reset();
      } catch (e) {
        err.textContent = e.message || 'Failed to send message';
      }
    });
  }

  function escapeHtml(s){
    return String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
  }

  window.DU = window.DU || {};
  window.DU.messages = {
    open: open,
    openInbox: openInbox,
    openSent: openSent,
    openCompose: openCompose,
    sendMessage: sendMessage,
    getInbox: getInbox,
    getSent: getSent
  };

})(window, document);
