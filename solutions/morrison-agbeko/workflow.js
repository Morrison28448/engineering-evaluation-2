/**
 * Workflow transition logic: valid statuses, allowed transitions, and validation.
 * Transition rules are loaded from workflow-config.json when present.
 * Error codes: INVALID_STATUS, SELF_TRANSITION, INVALID_TRANSITION
 */

const fs = require('fs');
const path = require('path');

const DEFAULT_CONFIG = {
  validStatuses: ['todo', 'in_progress', 'done'],
  defaultStatus: 'todo',
  allowedTransitions: {
    todo: ['in_progress'],
    in_progress: ['todo', 'done'],
    done: [],
  },
};

/** Load config from workflow-config.json or use defaults */
function loadConfig() {
  const configPath = path.join(__dirname, 'workflow-config.json');
  try {
    if (fs.existsSync(configPath)) {
      const raw = fs.readFileSync(configPath, 'utf8');
      const config = JSON.parse(raw);
      const validStatuses = Array.isArray(config.validStatuses) ? config.validStatuses : DEFAULT_CONFIG.validStatuses;
      const allowedTransitions = config.allowedTransitions && typeof config.allowedTransitions === 'object'
        ? config.allowedTransitions
        : DEFAULT_CONFIG.allowedTransitions;
      return {
        validStatuses: [...validStatuses],
        defaultStatus: config.defaultStatus || DEFAULT_CONFIG.defaultStatus,
        allowedTransitions: { ...allowedTransitions },
      };
    }
  } catch (err) {
    console.warn('Workflow: could not load workflow-config.json, using defaults:', err.message);
  }
  return { ...DEFAULT_CONFIG, allowedTransitions: { ...DEFAULT_CONFIG.allowedTransitions } };
}

let cachedConfig = null;

function getConfig() {
  if (!cachedConfig) cachedConfig = loadConfig();
  return cachedConfig;
}

/** Reload config (e.g. after editing workflow-config.json). */
function reloadConfig() {
  cachedConfig = null;
  return getConfig();
}

const ErrorCodes = Object.freeze({
  INVALID_STATUS: 'INVALID_STATUS',
  SELF_TRANSITION: 'SELF_TRANSITION',
  INVALID_TRANSITION: 'INVALID_TRANSITION',
});

/**
 * Validates and performs a status transition using current config.
 * @param {string} currentStatus - Current status of the item
 * @param {string} nextStatus - Requested new status
 * @returns {{ success: boolean, errorCode?: string, message?: string, newStatus?: string }}
 */
function transition(currentStatus, nextStatus) {
  const config = getConfig();
  const VALID_STATUSES = config.validStatuses;
  const ALLOWED_TRANSITIONS = config.allowedTransitions;

  const from = currentStatus?.toLowerCase?.();
  const to = nextStatus?.toLowerCase?.();

  if (!VALID_STATUSES.includes(from)) {
    return {
      success: false,
      errorCode: ErrorCodes.INVALID_STATUS,
      message: `Invalid current status: "${currentStatus}". Must be one of: ${VALID_STATUSES.join(', ')}.`,
    };
  }

  if (!VALID_STATUSES.includes(to)) {
    return {
      success: false,
      errorCode: ErrorCodes.INVALID_STATUS,
      message: `Invalid target status: "${nextStatus}". Must be one of: ${VALID_STATUSES.join(', ')}.`,
    };
  }

  if (from === to) {
    return {
      success: false,
      errorCode: ErrorCodes.SELF_TRANSITION,
      message: 'Self-transitions are not allowed.',
    };
  }

  const allowed = ALLOWED_TRANSITIONS[from] || [];
  if (!allowed.includes(to)) {
    return {
      success: false,
      errorCode: ErrorCodes.INVALID_TRANSITION,
      message: `Transition from "${from}" to "${to}" is not allowed. Allowed: ${allowed.join(', ') || 'none'}.`,
    };
  }

  return { success: true, newStatus: to };
}

/**
 * Returns the list of statuses that are valid transition targets from the given status.
 */
function getAllowedNextStatuses(currentStatus) {
  const config = getConfig();
  const from = currentStatus?.toLowerCase?.();
  if (!config.validStatuses.includes(from)) return [];
  return [...(config.allowedTransitions[from] || [])];
}

/** Returns current valid statuses and default status for API/config endpoint */
function getWorkflowConfig() {
  const config = getConfig();
  return {
    validStatuses: config.validStatuses,
    defaultStatus: config.defaultStatus,
    allowedTransitions: config.allowedTransitions,
  };
}

module.exports = {
  loadConfig,
  getConfig,
  reloadConfig,
  ErrorCodes,
  transition,
  getAllowedNextStatuses,
  getWorkflowConfig,
};
