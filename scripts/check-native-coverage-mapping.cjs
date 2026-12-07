const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { SourceMap } = require('node:module');
const { spawnSync } = require('node:child_process');
const { fileURLToPath } = require('node:url');

async function main() {
  const [register, evidenceRun] = process.argv.slice(2);
  assert.ok(register?.startsWith('file:'), 'Pass the installed Orca register file URL');
  assert.equal(process.version, 'v24.19.0', 'Recalibrate the internal Node coverage API before using another version');
  const { TestCoverage } = require('internal/test_runner/coverage');
  const { transformPluginSourceForTest } = await import(new URL('./orca-test-hooks.mjs', register).href);
  const root = path.resolve(__dirname, '..');
  const output = path.join(root, '.scratch', 'coverage-calibration', new Date().toISOString().replaceAll(/[:.]/g, '-'));
  fs.mkdirSync(output, { recursive: true });
  const fixture = path.join(output, 'fixture.ts');
  const source = [
    'type RecordShape = { label: string }',
    "const marker: RecordShape = { label: '📒' }",
    'function choose(flag: boolean): string {',
    '  if (flag) {',
    '    return marker.label',
    '  }',
    "  return 'cold branch'",
    '}',
    'function neverCalled(): string {',
    "  return 'cold function'",
    '}',
    "if (choose(true) !== '📒') throw new Error('calibration failed')",
    '',
  ].join('\n');
  fs.writeFileSync(fixture, source);
  const nativeDirectory = path.join(output, 'native');
  const result = spawnSync(process.execPath, ['--enable-source-maps', '--import', register, fixture], {
    cwd: root,
    env: { ...process.env, ORCA_PLUGIN_TEST_ROOT: root, NODE_V8_COVERAGE: nativeDirectory },
    encoding: 'utf8', timeout: 60000,
  });
  fs.writeFileSync(path.join(output, 'fixture.log'), (result.stdout || '') + (result.stderr || ''));
  assert.ifError(result.error);
  assert.equal(result.status, 0, 'Calibration fixture failed to execute');
  const records = fs.readdirSync(nativeDirectory).filter(name => name.endsWith('.json'))
    .map(name => JSON.parse(fs.readFileSync(path.join(nativeDirectory, name), 'utf8')));
  const generated = transformPluginSourceForTest(path.relative(root, fixture).replaceAll('\\', '/'), source);
  const [fixtureUrl, cached] = records.flatMap(record => Object.entries(record['source-map-cache'] || {}))
    .find(([url]) => fileURLToPath(url) === fixture);
  assert.equal(cached.data.sourcesContent[0], source);
  const mapping = new SourceMap(cached.data);
  const offset = generated.indexOf('function choose');
  const preceding = generated.slice(0, offset).split('\n');
  const direct = mapping.findEntry(preceding.length - 1, preceding.at(-1).length);
  assert.equal(direct.originalLine + 1, 3, 'The direct source mapping is incorrect');
  const raw = records.flatMap(record => record.result).find(entry => entry.url === fixtureUrl);
  const coldBranch = raw.functions.find(entry => entry.functionName === 'choose').ranges.find(entry => entry.count === 0);
  assert.ok(generated.slice(coldBranch.startOffset, coldBranch.endOffset).includes("return 'cold branch'"));
  const coverage = new TestCoverage(nativeDirectory, undefined, {
    cwd: root, sourceMaps: true,
    coverageIncludeGlobs: [path.relative(root, fixture).replaceAll('\\', '/')],
  });
  const summary = coverage.summary();
  assert.equal(summary.files.length, 1);
  const file = summary.files[0];
  assert.equal(file.functions.find(entry => entry.name === 'neverCalled').count, 0);
  const observed = {
    functionStartLine: file.functions.find(entry => entry.name === 'choose').line,
    coldBranchLineCount: file.lines.find(entry => entry.line === 7).count,
    coldFunctionLineCount: file.lines.find(entry => entry.line === 10).count,
  };
  const expected = { functionStartLine: 3, coldBranchLineCount: 0, coldFunctionLineCount: 0 };
  const differences = Object.keys(expected).filter(key => observed[key] !== expected[key]);
  let projectEvidence = null;
  if (evidenceRun) {
    const evidence = path.resolve(root, evidenceRun);
    const hashes = JSON.parse(fs.readFileSync(path.join(evidence, 'sources.json'), 'utf8'));
    const mapped = new Set();
    for (const name of fs.readdirSync(path.join(evidence, 'native')).filter(name => name.endsWith('.json'))) {
      const record = JSON.parse(fs.readFileSync(path.join(evidence, 'native', name), 'utf8'));
      for (const [url, cache] of Object.entries(record['source-map-cache'] || {})) {
        const relative = path.relative(root, fileURLToPath(url)).replaceAll('\\', '/');
        if (!(relative in hashes)) continue;
        assert.equal(cache.data.sourcesContent.length, 1);
        const original = cache.data.sourcesContent[0];
        assert.equal(crypto.createHash('sha256').update(original).digest('hex'), hashes[relative], `Mapping source mismatch: ${relative}`);
        mapped.add(relative);
      }
    }
    const manifest = JSON.parse(fs.readFileSync(path.join(evidence, 'summary.json'), 'utf8'));
    assert.deepEqual([...mapped].sort(), manifest.native.loaded);
    projectEvidence = { run: manifest.run, mapped: [...mapped].sort(), sourcesMatchRunFingerprints: true };
  }
  const report = {
    node: process.version, register, directSourceMapPassed: true, rawColdBranchPassed: true,
    expected, observed, differences, qualifiedForMergedSourceCoverage: differences.length === 0,
    projectEvidence,
    limitation: 'Uses the version-pinned internal Node reporter for diagnosis; does not modify the SDK or product.',
  };
  fs.writeFileSync(path.join(output, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
  fs.writeFileSync(path.join(output, 'result.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ output, ...report, projectEvidence: projectEvidence && { run: projectEvidence.run, mappedFiles: projectEvidence.mapped.length } }));
  process.exitCode = differences.length ? 1 : 0;
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
