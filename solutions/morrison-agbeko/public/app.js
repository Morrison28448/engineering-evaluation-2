/**
 * Frontend: load workflow config, items, add item, transitions, transition history, clear feedback.
 */

const API = '/api';

/** Current workflow config from server (validStatuses, allowedTransitions). */
let workflowConfig = { validStatuses: ['todo', 'in_progress', 'done'], allowedTransitions: {} };

function showMessage(text, isError = false) {
  const el = document.getElementById('message');
  el.textContent = text;
  el.className = 'message' + (text ? (isError ? ' error' : ' success') : '');
}

function clearMessage() {
  showMessage('');
}

/** Parse response as JSON; avoid "Unexpected end of JSON input" when body is empty or not JSON. */
async function parseJson(res) {
  const text = await res.text();
  if (!text || !text.trim()) return null;
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('Server did not return valid JSON. Is the app running? Run `npm start` and open http://localhost:3000');
  }
}

async function fetchWorkflowConfig() {
  const res = await fetch(`${API}/workflow`);
  const data = await parseJson(res);
  if (!res.ok || !data) throw new Error(data?.message || 'Failed to load workflow config');
  return data;
}

async function fetchItems() {
  let res;
  try {
    res = await fetch(`${API}/items`);
  } catch (err) {
    throw new Error('Cannot reach the server. Run `npm start` in the solution folder, then open http://localhost:3000');
  }
  const data = await parseJson(res);
  if (!res.ok) throw new Error(data?.message || 'Failed to load items');
  if (!data || !Array.isArray(data.items)) throw new Error('Invalid response from server. Run `npm start` and open http://localhost:3000');
  return data;
}

async function addItem(title) {
  const res = await fetch(`${API}/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  });
  const data = await parseJson(res);
  if (!res.ok) throw new Error(data?.message || 'Failed to add item');
  return data;
}

async function transitionItem(id, status) {
  const res = await fetch(`${API}/items/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  const data = await parseJson(res);
  if (!res.ok) {
    const msg = data?.errorCode ? `${data.errorCode}: ${data.message || 'Transition failed'}` : (data?.message || 'Transition failed');
    throw new Error(msg);
  }
  return data;
}

function formatStatusLabel(status) {
  return (status || '').replace(/_/g, ' ');
}

function formatHistoryTime(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' });
  } catch {
    return iso;
  }
}

function renderItem(item) {
  const li = document.createElement('li');
  li.className = 'item';
  li.dataset.id = item.id;

  const allowed = item.allowedNextStatuses || [];
  const quickActions =
    allowed.length > 0
      ? allowed
          .map((s) => `<button type="button" class="btn-transition" data-status="${escapeHtml(s)}">→ ${escapeHtml(formatStatusLabel(s))}</button>`)
          .join('')
      : '';

  const statusClass = item.status && workflowConfig.validStatuses.includes(item.status)
    ? `item-status status-${item.status}`
    : 'item-status';

  const options = workflowConfig.validStatuses.map((s) => {
    const disabled = s === item.status ? ' disabled' : '';
    return `<option value="${escapeHtml(s)}"${disabled}>${escapeHtml(formatStatusLabel(s))}</option>`;
  }).join('');

  const history = item.history || [];
  const historyHtml = history.length > 0
    ? `
    <div class="item-history">
      <button type="button" class="history-toggle" aria-expanded="false" aria-controls="history-${item.id}">
        <span class="history-toggle-text">Show transition history</span>
        <span class="history-count">${history.length}</span>
      </button>
      <ul id="history-${item.id}" class="history-list" hidden>
        ${history.slice().reverse().map((h) => `
          <li class="history-entry">
            <span class="history-transition">${escapeHtml(h.from)} → ${escapeHtml(h.to)}</span>
            <time class="history-time" datetime="${escapeHtml(h.at)}">${escapeHtml(formatHistoryTime(h.at))}</time>
          </li>
        `).join('')}
      </ul>
    </div>
    `
    : '<div class="item-history item-history-empty"><span class="history-empty">No transitions yet</span></div>';

  li.innerHTML = `
    <div class="item-header">
      <span class="item-title">${escapeHtml(item.title)}</span>
      <span class="${statusClass}" aria-label="Current status">${escapeHtml(formatStatusLabel(item.status))}</span>
    </div>
    <div class="item-actions">
      <span class="actions-label">Change status:</span>
      ${quickActions}
      <span class="action-or">or</span>
      <select class="status-select" data-id="${item.id}" aria-label="Select new status">
        <option value="">Choose status…</option>
        ${options}
      </select>
      <button type="button" class="apply-status">Apply</button>
    </div>
    ${historyHtml}
  `;

  li.querySelectorAll('.item-actions button[data-status]').forEach((btn) => {
    btn.addEventListener('click', () => handleTransition(item.id, btn.dataset.status));
  });

  const select = li.querySelector('.status-select');
  const applyBtn = li.querySelector('.apply-status');
  applyBtn.addEventListener('click', () => {
    const status = select.value;
    if (!status) return;
    handleTransition(item.id, status);
  });

  const toggleBtn = li.querySelector('.history-toggle');
  const historyList = li.querySelector('.history-list');
  if (toggleBtn && historyList) {
    toggleBtn.addEventListener('click', () => {
      const expanded = historyList.hidden;
      historyList.hidden = !expanded;
      toggleBtn.setAttribute('aria-expanded', String(expanded));
      const textSpan = toggleBtn.querySelector('.history-toggle-text');
      if (textSpan) textSpan.textContent = expanded ? 'Hide transition history' : 'Show transition history';
    });
  }

  return li;
}

function escapeHtml(s) {
  const div = document.createElement('div');
  div.textContent = s;
  return div.innerHTML;
}

async function handleTransition(id, status) {
  clearMessage();
  try {
    const { item } = await transitionItem(id, status);
    showMessage(`Status updated to "${formatStatusLabel(item.status)}".`, false);
    renderItemsList();
  } catch (err) {
    showMessage(err.message || 'Transition failed.', true);
  }
}

async function renderItemsList() {
  const list = document.getElementById('items-list');
  try {
    const { items } = await fetchItems();
    list.innerHTML = '';
    items.forEach((item) => list.appendChild(renderItem(item)));
  } catch (err) {
    const msg = err.message || 'Failed to load items.';
    list.innerHTML = '';
    showMessage(msg, true);
  }
}

async function init() {
  try {
    workflowConfig = await fetchWorkflowConfig();
  } catch {
    // keep defaults if server doesn't expose /api/workflow yet
  }
  await renderItemsList();
}

document.getElementById('add-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = document.getElementById('new-title');
  const title = input.value.trim();
  if (!title) return;
  clearMessage();
  try {
    await addItem(title);
    input.value = '';
    showMessage('Item added.', false);
    renderItemsList();
  } catch (err) {
    showMessage(err.message || 'Failed to add item.', true);
  }
});

// Initial load: fetch workflow then items
init();
