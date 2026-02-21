/**
 * Frontend: load items, add item, attempt transitions, show clear success/error feedback.
 */

const API = '/api';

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

function renderItem(item) {
  const li = document.createElement('li');
  li.className = 'item';
  li.dataset.id = item.id;

  const quickActions =
    item.allowedNextStatuses?.length > 0
      ? item.allowedNextStatuses
          .map(
            (s) =>
              `<button type="button" data-status="${s}">→ ${s.replace('_', ' ')}</button>`
          )
          .join('')
      : '';

  const statusClass = (item.status && /^todo|in_progress|done$/.test(item.status))
    ? `item-status status-${item.status}`
    : 'item-status';
  li.innerHTML = `
    <div class="item-header">
      <span class="item-title">${escapeHtml(item.title)}</span>
      <span class="${statusClass}">${escapeHtml(item.status)}</span>
    </div>
    <div class="item-actions">
      ${quickActions}
      <span class="action-or">or</span>
      <select class="status-select" data-id="${item.id}">
        <option value="">Set status…</option>
        <option value="todo" ${item.status === 'todo' ? 'selected' : ''}>todo</option>
        <option value="in_progress" ${item.status === 'in_progress' ? 'selected' : ''}>in_progress</option>
        <option value="done" ${item.status === 'done' ? 'selected' : ''}>done</option>
      </select>
      <button type="button" class="apply-status">Apply</button>
    </div>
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
    showMessage(`Updated to "${item.status}".`, false);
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

// Initial load
renderItemsList();
