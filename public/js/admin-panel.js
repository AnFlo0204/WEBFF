/**
 * Admin Panel — nhúng trong trang chính, kích hoạt khi nhập key Admin.
 */
(function () {
  const API = '/api/admin';
  let logsInterval = null;

  async function api(path, options = {}) {
    const res = await fetch(API + path, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'Lỗi API');
    return data;
  }

  function fmtDate(d) {
    if (!d) return '—';
    return new Date(d).toLocaleString('vi-VN');
  }

  function statusBadge(status) {
    const labels = {
      active: 'Hoạt động',
      banned: 'Đã ban',
      success: 'Thành công',
      failed_ip: 'Sai IP',
      failed_expired: 'Hết hạn',
      failed_banned: 'Bị khóa',
      failed_not_found: 'Không tồn tại',
    };
    return `<span class="adm-badge adm-badge--${status}">${labels[status] || status}</span>`;
  }

  function copyText(text) {
    navigator.clipboard?.writeText(text).then(() => alert('Đã copy IP: ' + text));
  }

  function showUserApp() {
    const root = document.getElementById('adminPanelRoot');
    const shell = document.getElementById('userAppShell');
    if (root) root.style.display = 'none';
    if (shell) shell.style.display = 'block';
    const exitBtn = document.getElementById('btnAdminExit');
    if (exitBtn) exitBtn.style.display = 'none';
    if (logsInterval) {
      clearInterval(logsInterval);
      logsInterval = null;
    }
  }

  function showAdminPanel() {
    const root = document.getElementById('adminPanelRoot');
    const shell = document.getElementById('userAppShell');
    if (shell) shell.style.display = 'none';
    if (root) root.style.display = 'block';
    const exitBtn = document.getElementById('btnAdminExit');
    if (exitBtn) exitBtn.style.display = 'block';
    loadKeys();
    loadFiles();
    loadIps();
    loadConfig();
    loadLogs();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function loadKeys() {
    const { data } = await api('/keys');
    const tbody = document.getElementById('keysTableBody');
    if (!tbody) return;

    tbody.innerHTML = data
      .map(
        (k) => `
      <tr>
        <td><code class="adm-key">${k.keyString}</code></td>
        <td>${statusBadge(k.status)}</td>
        <td class="adm-ip-cell">${k.boundIP ? `${k.boundIP} <button type="button" class="adm-btn adm-btn--warn" data-copy-ip="${k.boundIP}">Copy</button>` : '<span class="adm-muted">Chưa khóa IP</span>'}</td>
        <td class="adm-muted">${fmtDate(k.expiredAt)}</td>
        <td class="adm-actions">
          ${
            k.status === 'active'
              ? `<button type="button" class="adm-btn adm-btn--danger" data-ban="${k._id}">Ban</button>`
              : `<button type="button" class="adm-btn adm-btn--ok" data-activate="${k._id}">Kích hoạt</button>`
          }
          <button type="button" class="adm-btn adm-btn--warn" data-reset-ip="${k._id}">Reset IP</button>
        </td>
      </tr>`
      )
      .join('');

    tbody.querySelectorAll('[data-ban]').forEach((b) => {
      b.onclick = () => patchStatus(b.dataset.ban, 'banned');
    });
    tbody.querySelectorAll('[data-activate]').forEach((b) => {
      b.onclick = () => patchStatus(b.dataset.activate, 'active');
    });
    tbody.querySelectorAll('[data-reset-ip]').forEach((b) => {
      b.onclick = () => resetIp(b.dataset.resetIp);
    });
    tbody.querySelectorAll('[data-copy-ip]').forEach((b) => {
      b.onclick = () => copyText(b.dataset.copyIp);
    });
  }

  async function patchStatus(id, status) {
    await api(`/keys/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    loadKeys();
    loadIps();
  }

  async function resetIp(id) {
    await api(`/keys/${id}/reset-ip`, { method: 'PATCH' });
    loadKeys();
    loadIps();
  }

  function toggleFileSectionField() {
    const cat = document.getElementById('fileItemCategory')?.value;
    const wrap = document.getElementById('fileSectionWrap');
    const btnLabel = document.getElementById('fileItemBtnLabel');
    if (wrap) wrap.style.display = cat === 'premium' ? 'block' : 'none';
    if (btnLabel && !document.getElementById('editFileId')?.value) {
      btnLabel.value = cat === 'premium' ? 'Download' : 'Cài đặt';
    }
  }

  function clearFileForm() {
    document.getElementById('editFileId').value = '';
    document.getElementById('fileItemTitle').value = '';
    document.getElementById('fileItemUrl').value = '';
    document.getElementById('fileItemSection').value = '';
    document.getElementById('fileItemCategory').value = 'free';
    document.getElementById('fileItemBtnLabel').value = 'Cài đặt';
    document.getElementById('btnCancelEditFile').style.display = 'none';
    toggleFileSectionField();
  }

  async function loadFiles() {
    const filter = document.getElementById('fileFilterCategory')?.value || 'all';
    const { data } = await api('/files?category=' + filter);
    const titleInput = document.getElementById('admFreeSectionTitle');
    const premTitle = document.getElementById('admPremiumMainTitle');
    if (titleInput) titleInput.value = data.freeSectionTitle || '';
    if (premTitle) premTitle.value = data.premiumMainTitle || '';

    const tbody = document.getElementById('filesTableBody');
    if (!tbody) return;

    if (!data.items.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="adm-muted" style="text-align:center;padding:20px;">Chưa có mục nào — thêm bên trên</td></tr>';
      return;
    }

    tbody.innerHTML = data.items
      .map(
        (f) => `
      <tr>
        <td>${f.category === 'premium' ? '<span class="adm-badge adm-badge--failed_ip">VIP</span>' : '<span class="adm-badge adm-badge--success">Free</span>'}</td>
        <td class="adm-muted" style="font-size:11px;max-width:120px;">${f.sectionTitle || '—'}</td>
        <td><strong style="color:#38bdf8;">${f.title}</strong></td>
        <td class="adm-muted" style="max-width:160px;overflow:hidden;text-overflow:ellipsis;">${f.downloadUrl}</td>
        <td>${f.buttonLabel}</td>
        <td class="adm-actions">
          <button type="button" class="adm-btn adm-btn--ok" data-edit-file="${f._id}">Sửa</button>
          <button type="button" class="adm-btn adm-btn--danger" data-del-file="${f._id}">Xóa</button>
        </td>
      </tr>`
      )
      .join('');

    tbody.querySelectorAll('[data-edit-file]').forEach((btn) => {
      btn.onclick = () => {
        const item = data.items.find((x) => x._id === btn.dataset.editFile);
        if (!item) return;
        document.getElementById('editFileId').value = item._id;
        document.getElementById('fileItemCategory').value = item.category || 'free';
        document.getElementById('fileItemSection').value = item.sectionTitle || '';
        document.getElementById('fileItemTitle').value = item.title;
        document.getElementById('fileItemUrl').value = item.downloadUrl;
        document.getElementById('fileItemBtnLabel').value = item.buttonLabel;
        document.getElementById('btnCancelEditFile').style.display = 'inline-block';
        toggleFileSectionField();
        document.getElementById('fileItemTitle').scrollIntoView({ behavior: 'smooth' });
      };
    });

    tbody.querySelectorAll('[data-del-file]').forEach((btn) => {
      btn.onclick = async () => {
        if (!confirm('Xóa mục này?')) return;
        await api(`/files/${btn.dataset.delFile}`, { method: 'DELETE' });
        loadFiles();
      };
    });
  }

  async function loadIps() {
    const { data } = await api('/ips');
    const summaryEl = document.getElementById('ipSummaryCards');
    if (summaryEl) {
      const s = data.summary;
      summaryEl.innerHTML = `
        <div class="adm-stat-card"><span>Tổng Key</span><strong>${s.totalKeys}</strong></div>
        <div class="adm-stat-card"><span>Đã khóa IP</span><strong>${s.keysWithBoundIp}</strong></div>
        <div class="adm-stat-card"><span>Chưa khóa IP</span><strong>${s.keysWithoutIp}</strong></div>
        <div class="adm-stat-card"><span>IP trong log</span><strong>${s.uniqueIpsInLogs}</strong></div>
      `;
    }

    const boundBody = document.getElementById('boundIpTableBody');
    if (boundBody) {
      if (!data.boundKeys.length) {
        boundBody.innerHTML = '<tr><td colspan="5" class="adm-muted" style="text-align:center;padding:20px;">Chưa có key nào khóa IP</td></tr>';
      } else {
        boundBody.innerHTML = data.boundKeys
          .map(
            (k) => `
        <tr>
          <td><code class="adm-key">${k.keyString}</code></td>
          <td class="adm-ip-cell">${k.boundIP} <button type="button" class="adm-btn adm-btn--warn" data-copy-ip="${k.boundIP}">Copy</button></td>
          <td>${statusBadge(k.status)}</td>
          <td class="adm-muted">${fmtDate(k.expiredAt)}</td>
          <td class="adm-actions"><button type="button" class="adm-btn adm-btn--warn" data-reset-ip-bound="${k._id}">Reset IP</button></td>
        </tr>`
          )
          .join('');
        boundBody.querySelectorAll('[data-copy-ip]').forEach((b) => {
          b.onclick = () => copyText(b.dataset.copyIp);
        });
        boundBody.querySelectorAll('[data-reset-ip-bound]').forEach((b) => {
          b.onclick = async () => {
            await api(`/keys/${b.dataset.resetIpBound}/reset-ip`, { method: 'PATCH' });
            loadKeys();
            loadIps();
          };
        });
      }
    }

    const statsBody = document.getElementById('ipStatsTableBody');
    if (statsBody) {
      statsBody.innerHTML = (data.ipRanking || [])
        .slice(0, 50)
        .map(
          (row) => `
        <tr>
          <td class="adm-ip-cell">${row.ip}</td>
          <td>${row.loginAttempts}</td>
          <td class="adm-muted">${fmtDate(row.lastSeen)}</td>
          <td class="adm-muted" style="font-size:11px;">${row.keysUsed.join(', ')}</td>
        </tr>`
        )
        .join('');
    }

    const logsBody = document.getElementById('ipLogsTableBody');
    if (logsBody) {
      logsBody.innerHTML = (data.recentLogs || [])
        .slice(0, 100)
        .map(
          (l) => `
        <tr>
          <td><code class="adm-key">${l.keyUsed}</code></td>
          <td class="adm-ip-cell">${l.ipAddress}</td>
          <td>${statusBadge(l.status)}</td>
          <td class="adm-muted">${fmtDate(l.timestamp)}</td>
        </tr>`
        )
        .join('');
    }
  }

  async function loadConfig() {
    const { data } = await api('/config');
    const titleEl = document.getElementById('admDownloadTitle');
    const linkEl = document.getElementById('admDownloadLink');
    if (titleEl) titleEl.value = data.downloadTitle || '';
    if (linkEl) linkEl.value = data.downloadLink || '';
  }

  async function loadLogs() {
    const { data } = await api('/logs');
    const tbody = document.getElementById('logsTableBody');
    if (!tbody) return;
    tbody.innerHTML = data
      .map(
        (l) => `
      <tr>
        <td><code class="adm-key">${l.keyUsed}</code></td>
        <td class="adm-ip-cell">${l.ipAddress}</td>
        <td>${statusBadge(l.status)}</td>
        <td class="adm-muted">${fmtDate(l.timestamp)}</td>
      </tr>`
      )
      .join('');
  }

  function bindTabs() {
    document.querySelectorAll('.adm-tab').forEach((btn) => {
      btn.onclick = () => {
        const tab = btn.dataset.tab;
        document.querySelectorAll('.adm-tab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        document.querySelectorAll('.adm-tab-panel').forEach((p) => p.classList.remove('active'));
        document.getElementById('adm-tab-' + tab)?.classList.add('active');
        if (tab === 'logs') loadLogs();
        if (tab === 'files') loadFiles();
        if (tab === 'ips') loadIps();
        if (tab === 'keys') loadKeys();
      };
    });
  }

  function bindEvents() {
    document.getElementById('btnCreateKey')?.addEventListener('click', async () => {
      const durationDays = Number(document.getElementById('newKeyDuration')?.value);
      const msg = document.getElementById('createKeyMsg');
      try {
        const res = await api('/keys', { method: 'POST', body: JSON.stringify({ durationDays }) });
        if (msg) {
          msg.textContent = 'Key mới: ' + res.data.keyString;
          msg.className = 'adm-msg adm-msg--ok';
          msg.style.display = 'block';
        }
        loadKeys();
        loadIps();
      } catch (e) {
        if (msg) {
          msg.textContent = e.message;
          msg.className = 'adm-msg adm-msg--err';
          msg.style.display = 'block';
        }
      }
    });

    document.getElementById('btnSaveConfig')?.addEventListener('click', async () => {
      const msg = document.getElementById('configMsg');
      try {
        await api('/config', {
          method: 'POST',
          body: JSON.stringify({
            downloadTitle: document.getElementById('admDownloadTitle')?.value,
            downloadLink: document.getElementById('admDownloadLink')?.value,
          }),
        });
        if (msg) {
          msg.textContent = 'Đã lưu cấu hình.';
          msg.className = 'adm-msg adm-msg--ok';
          msg.style.display = 'block';
        }
      } catch (e) {
        if (msg) {
          msg.textContent = e.message;
          msg.className = 'adm-msg adm-msg--err';
          msg.style.display = 'block';
        }
      }
    });

    document.getElementById('fileItemCategory')?.addEventListener('change', toggleFileSectionField);
    document.getElementById('fileFilterCategory')?.addEventListener('change', loadFiles);

    document.getElementById('btnSaveFreeSectionTitle')?.addEventListener('click', async () => {
      const msg = document.getElementById('fileItemMsg');
      try {
        await api('/files/section-title', {
          method: 'POST',
          body: JSON.stringify({
            freeSectionTitle: document.getElementById('admFreeSectionTitle')?.value,
            premiumMainTitle: document.getElementById('admPremiumMainTitle')?.value,
          }),
        });
        if (msg) {
          msg.textContent = 'Đã lưu tiêu đề khu vực Free.';
          msg.className = 'adm-msg adm-msg--ok';
          msg.style.display = 'block';
        }
      } catch (e) {
        if (msg) {
          msg.textContent = e.message;
          msg.className = 'adm-msg adm-msg--err';
          msg.style.display = 'block';
        }
      }
    });

    document.getElementById('btnSaveFileItem')?.addEventListener('click', async () => {
      const msg = document.getElementById('fileItemMsg');
      const id = document.getElementById('editFileId')?.value;
      const category = document.getElementById('fileItemCategory')?.value || 'free';
      const body = {
        title: document.getElementById('fileItemTitle')?.value,
        downloadUrl: document.getElementById('fileItemUrl')?.value,
        buttonLabel: document.getElementById('fileItemBtnLabel')?.value,
        category,
        sectionTitle: document.getElementById('fileItemSection')?.value,
      };
      try {
        if (id) {
          await api(`/files/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
          if (msg) {
            msg.textContent = 'Đã cập nhật mục.';
            msg.className = 'adm-msg adm-msg--ok';
            msg.style.display = 'block';
          }
        } else {
          await api('/files', { method: 'POST', body: JSON.stringify(body) });
          if (msg) {
            msg.textContent = 'Đã thêm mục mới.';
            msg.className = 'adm-msg adm-msg--ok';
            msg.style.display = 'block';
          }
        }
        clearFileForm();
        loadFiles();
      } catch (e) {
        if (msg) {
          msg.textContent = e.message;
          msg.className = 'adm-msg adm-msg--err';
          msg.style.display = 'block';
        }
      }
    });

    document.getElementById('btnCancelEditFile')?.addEventListener('click', clearFileForm);
    document.getElementById('btnRefreshLogs')?.addEventListener('click', loadLogs);
    document.getElementById('btnRefreshIps')?.addEventListener('click', loadIps);

    document.getElementById('btnAdminLogout')?.addEventListener('click', async () => {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
      showUserApp();
      if (typeof window.resetForm === 'function') window.resetForm();
    });
  }

  async function checkSession() {
    try {
      const res = await fetch('/api/admin/me', { credentials: 'include' });
      const json = await res.json();
      if (json.isAdmin) showAdminPanel();
    } catch (_) {}
  }

  function enter() {
    showAdminPanel();
    if (!logsInterval) {
      logsInterval = setInterval(() => {
        const logsTab = document.getElementById('adm-tab-logs');
        const ipsTab = document.getElementById('adm-tab-ips');
        if (logsTab?.classList.contains('active')) loadLogs();
        if (ipsTab?.classList.contains('active')) loadIps();
      }, 8000);
    }
  }

  function init() {
    bindTabs();
    bindEvents();
    toggleFileSectionField();
    checkSession();
  }

  window.AdminPanel = { init, enter, showUserApp, showAdminPanel };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
