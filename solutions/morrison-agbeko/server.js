/**
 * Backend: in-memory items store + workflow transition API.
 * Serves static frontend from ./public.
 */

const express = require('express');
const path = require('path');
const { transition, getAllowedNextStatuses, getWorkflowConfig } = require('./workflow');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const { defaultStatus } = getWorkflowConfig();

// In-memory store: id -> { id, title, status, history }
// history: [{ from, to, at }] — transition history
let items = new Map();
let nextId = 1;

// Seed with a couple of items (with empty history for initial status)
items.set(1, { id: 1, title: 'Sample task', status: 'todo', history: [] });
items.set(2, { id: 2, title: 'Another item', status: 'in_progress', history: [] });
nextId = 3;

/** GET /api/workflow — workflow config (valid statuses, allowed transitions) */
app.get('/api/workflow', (req, res) => {
  res.json(getWorkflowConfig());
});

/** GET /api/items — list all items (with allowed next statuses and history) */
app.get('/api/items', (req, res) => {
  const list = Array.from(items.values()).map((item) => ({
    ...item,
    allowedNextStatuses: getAllowedNextStatuses(item.status),
    history: item.history || [],
  }));
  res.json({ items: list });
});

/** POST /api/items — create item (default status from config) */
app.post('/api/items', (req, res) => {
  const title = req.body?.title?.trim() || 'Untitled';
  const id = nextId++;
  const item = { id, title, status: defaultStatus, history: [] };
  items.set(id, item);
  res.status(201).json({
    item: {
      ...item,
      allowedNextStatuses: getAllowedNextStatuses(item.status),
    },
  });
});

/**
 * PATCH /api/items/:id — transition item to a new status.
 * Body: { status: "<valid status>" }
 * Records transition in item history.
 */
app.patch('/api/items/:id', (req, res) => {
  const id = Number(req.params.id);
  const item = items.get(id);
  if (!item) {
    return res.status(404).json({ success: false, errorCode: 'NOT_FOUND', message: 'Item not found.' });
  }

  const nextStatus = req.body?.status;
  const result = transition(item.status, nextStatus);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      errorCode: result.errorCode,
      message: result.message,
    });
  }

  const previousStatus = item.status;
  item.status = result.newStatus;
  item.history = item.history || [];
  item.history.push({
    from: previousStatus,
    to: result.newStatus,
    at: new Date().toISOString(),
  });

  const updated = {
    ...item,
    allowedNextStatuses: getAllowedNextStatuses(item.status),
  };
  res.json({ success: true, item: updated });
});

app.listen(PORT, () => {
  console.log(`Workflow playground running at http://localhost:${PORT}`);
});
