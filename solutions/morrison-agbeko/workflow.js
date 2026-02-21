/**
 * Workflow transition logic: valid statuses, allowed transitions, and validation.
 * Error codes: INVALID_STATUS, SELF_TRANSITION, INVALID_TRANSITION
 */

const VALID_STATUSES = Object.freeze(['todo', 'in_progress', 'done']);

/** Allowed transitions: fromStatus -> list of valid toStatus values */
const ALLOWED_TRANSITIONS = Object.freeze({
  todo: ['in_progress'],
  in_progress: ['todo', 'done'],
  done: [],
});

const ErrorCodes = Object.freeze({
  INVALID_STATUS: 'INVALID_STATUS',
  SELF_TRANSITION: 'SELF_TRANSITION',
  INVALID_TRANSITION: 'INVALID_TRANSITION',
});

/**
 * Validates and performs a status transition.
 * @param {string} currentStatus - Current status of the item
 * @param {string} nextStatus - Requested new status
 * @returns {{ success: boolean, errorCode?: string, message?: string, newStatus?: string }}
 */
function transition(currentStatus, nextStatus) {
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
  const from = currentStatus?.toLowerCase?.();
  if (!VALID_STATUSES.includes(from)) return [];
  return [...(ALLOWED_TRANSITIONS[from] || [])];
}

module.exports = {
  VALID_STATUSES,
  ALLOWED_TRANSITIONS,
  ErrorCodes,
  transition,
  getAllowedNextStatuses,
};
