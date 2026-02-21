/**
 * Optional: run test_cases.json against workflow.transition().
 * Usage: node validate.js
 */

const fs = require('fs');
const path = require('path');
const { transition } = require('./workflow');

const testPath = path.join(__dirname, 'test_cases.json');
const cases = JSON.parse(fs.readFileSync(testPath, 'utf8'));

let passed = 0;
let failed = 0;

cases.forEach((c, i) => {
  const result = transition(c.from, c.to);
  const expectSuccess = c.expect === 'success';
  const expectCode = expectSuccess ? null : c.expect;
  const ok =
    expectSuccess
      ? result.success && result.newStatus === c.to
      : !result.success && result.errorCode === expectCode;

  if (ok) {
    passed++;
    console.log(`  [${i + 1}] ${c.from} → ${c.to}: ${c.expect} ✓`);
  } else {
    failed++;
    console.log(
      `  [${i + 1}] ${c.from} → ${c.to}: expected ${c.expect}, got success=${result.success}${result.errorCode ? ` errorCode=${result.errorCode}` : ''} ✗`
    );
  }
});

console.log('\n' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
