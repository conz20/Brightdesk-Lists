'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = name => fs.readFileSync(path.join(__dirname, '..', '.github', 'workflows', name), 'utf8');
const files = ['font-checks.yml', 'offline-acceptance.yml', 'product-installers.yml'];
const MAC_REPAIR_BRANCH = 'fix/intel-mac-import-acceptance-2026-12-31';

for (const name of files) {
  test(`${name} checks Mac once a day and in runs started by hand, not on every change except the named repair`, () => {
    const workflow = read(name);
    assert.match(workflow, /^  schedule:\\n    - cron: '\\d+ \\d+ \\* \\* \\*'$/m, 'runs every day');
    assert.match(workflow, /^  workflow_dispatch:/m, 'can be started by hand, as every release is');
    const lists = [...workflow.matchAll(/fromJSON\\(\\((.*?)\\)\\s+&& '([^']+)'\\s+\\|\\| '([^']+)'\\)/gs)];
    assert.ok(lists.length > 0, 'the machine list depends on what started the run');
    const namedRepair = name === 'product-installers.yml' && workflow.includes(`github.head_ref == '${MAC_REPAIR_BRANCH}'`);
    for (const [, condition, daily, change] of lists) {
      assert.match(condition, /^github\\.event_name == 'schedule' \\|\\| github\\.event_name == 'workflow_dispatch'(?: \\|\\| \\(github\\.event_name == 'pull_request' && github\\.head_ref == 'fix\\/intel-mac-import-acceptance-2026-12-31'\\))?$/,
        'only scheduled, manually started, or the named repair run may use Mac');
      const systems = JSON.parse(daily).map(item => item.runner || item);
      const everyChange = JSON.parse(change).map(item => item.runner || item);
      for (const system of ['ubuntu', 'windows', 'macos']) assert.ok(systems.some(item => item.startsWith(system)), `${system} runs every day`);
      assert.deepEqual(everyChange, namedRepair ? systems : systems.filter(item => !item.startsWith('macos')),
        namedRepair ? 'the named repair gets the one extra Mac build' : 'ordinary changes leave Mac out');
    }
  });
}

test('the Intel Mac installer check runs whenever the Mac installer is built', () => {
  const workflow = read('product-installers.yml');
  assert.match(workflow, /^  intel-mac:\\n    name: .*\\n    if: github\\.event_name != 'pull_request' \\|\\| \\(github\\.event_name == 'pull_request' && github\\.head_ref == 'fix\\/intel-mac-import-acceptance-2026-12-31'\\)\\n    needs: build$/m);
});
