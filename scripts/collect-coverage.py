"""Collect verified V8 inputs and AST-remapped source line/branch coverage."""
import argparse
from datetime import datetime, timezone
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import sys
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[1]
NATIVE_COVERAGE_TIMEOUT_SECONDS = 300
BUNDLE_URL = '/panel/build/app.js'


def script_url(url):
    return url.removeprefix('http://panel.test').split('?', 1)[0].split('#', 1)[0]


def verified_script_source(session, script_id, url, expected):
    actual = session.send('Debugger.getScriptSource', {'scriptId': script_id})['scriptSource']
    if actual != expected:
        raise ValueError(f'Executed source differs from mapped source: {url}')


def utf16_units(text):
    raw = text.encode('utf-16-le')
    return [int.from_bytes(raw[index:index + 2], 'little') for index in range(0, len(raw), 2)]


def verify_mapping(source, stripped):
    original, generated = utf16_units(source), utf16_units(stripped)
    if len(original) != len(generated):
        raise ValueError('Type stripping changed UTF-16 length')
    for index, (before, after) in enumerate(zip(original, generated, strict=True)):
        if before != after and (not chr(after).isspace() or before in (10, 13) or after in (10, 13)):
            raise ValueError(f'Type stripping changed source position {index}')
    return generated


def covered_units(length, functions):
    covered = bytearray(length)
    ranges = [entry for function in functions for entry in function['ranges']]
    for entry in sorted(ranges, key=lambda item: item['endOffset'] - item['startOffset'], reverse=True):
        start, end = entry['startOffset'], entry['endOffset']
        if not 0 <= start <= end <= length:
            raise ValueError(f'Coverage range outside source: {start}:{end}/{length}')
        covered[start:end] = bytes([int(entry['count'] > 0)]) * (end - start)
    return covered


def merge_units(previous, current):
    return bytearray(left | right for left, right in zip(previous, current, strict=True))


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


class CoveredPage:
    def __init__(self, page, capture):
        self.page, self.capture = page, capture

    def __getattr__(self, name):
        return getattr(self.page, name)

    def goto(self, *args, **kwargs):
        self.capture()
        return self.page.goto(*args, **kwargs)

    def reload(self, *args, **kwargs):
        self.capture()
        return self.page.reload(*args, **kwargs)


class BrowserCoverage:
    def __init__(self, output, build=None):
        self.build = build
        self.output = output
        self.output.mkdir()
        self.sessions = []
        self.sources = {}
        self.coverage = {}
        self.functions = {}
        self.verified_scripts = {}
        self.samples = 0
        self.version = None
        self.complete = False
        self.bundle_loaded = False

    def attach(self, page, files):
        self.version = page.context.browser.version
        for url, (_, source) in files.items():
            if not (url.startswith('/src/') or url == BUNDLE_URL) or url in self.sources:
                continue
            path = self.build / 'app.js' if self.build and url == BUNDLE_URL else ROOT / url.lstrip('/')
            original = path.read_bytes().decode('utf-8')
            if url == BUNDLE_URL and original != source:
                raise ValueError('Served bundle differs from the built bundle')
            units = verify_mapping(original, source)
            self.sources[url] = (source, units)
            target = self.output / url.lstrip('/')
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(source.encode('utf-8'))
        session = page.context.new_cdp_session(page)
        self.verified_scripts[session] = set()
        # capture() verifies every executed script against its mapped source, so no
        # scriptParsed handler: that callback raced the page and asked for source of
        # scripts the debugger had already dropped ("No script for id").
        session.send('Debugger.enable')
        session.send('Profiler.enable')
        session.send('Profiler.startPreciseCoverage', {'callCount': True, 'detailed': True})
        self.sessions.append(session)
        return CoveredPage(page, lambda: self.capture(session))

    def capture(self, session):
        response = session.send('Profiler.takePreciseCoverage')
        entries = []
        for entry in response['result']:
            url = script_url(entry['url'])
            if url not in self.sources:
                continue
            _, units = self.sources[url]
            if entry['scriptId'] not in self.verified_scripts[session]:
                verified_script_source(session, entry['scriptId'], url, self.sources[url][0])
                self.verified_scripts[session].add(entry['scriptId'])
            if url == BUNDLE_URL:
                self.bundle_loaded = True
            current = covered_units(len(units), entry['functions'])
            self.coverage[url] = merge_units(self.coverage.get(url, bytearray(len(units))), current)
            functions = self.functions.setdefault(url, {})
            for function in entry['functions']:
                root = function['ranges'][0]
                key = root['startOffset'], root['endOffset']
                if key != (0, len(units)):
                    functions[key] = functions.get(key, False) or root['count'] > 0
            entries.append(entry)
        if entries:
            self.samples += 1
            write_json(self.output / f'sample-{self.samples:03}.json', {'timestamp': response['timestamp'], 'result': entries})

    def finish(self):
        for session in self.sessions:
            self.capture(session)
            session.send('Profiler.stopPreciseCoverage')
        self.complete = True

    def summary(self):
        files = []
        bundle = None
        for url, covered in sorted(self.coverage.items()):
            source, units = self.sources[url]
            meaningful = [index for index, unit in enumerate(units) if not chr(unit).isspace()]
            functions = self.functions[url]
            record = {
                'path': url.lstrip('/'),
                'generatedSha256': hashlib.sha256(source.encode('utf-8')).hexdigest(),
                'nonWhitespaceUtf16': {'hit': sum(covered[index] for index in meaningful), 'total': len(meaningful)},
                'observedFunctions': {'hit': sum(functions.values()), 'total': len(functions)},
            }
            if url == BUNDLE_URL:
                bundle = {**record, 'sourceMapping': 'coverage-build/app.js.map; source-level metrics in mergedCoverage'}
            else:
                files.append(record)
        return {
            'chromium': self.version,
            'complete': self.complete,
            'samples': self.samples,
            'bundleLoaded': self.bundle_loaded,
            'bundle': bundle,
            'files': files,
        }


def production_files():
    return sorted(path for path in (ROOT / 'src').rglob('*')
                  if path.suffix in ('.ts', '.tsx')
                  and not path.name.endswith(('.test.ts', '.test.tsx')))


def input_fingerprints(sources, tests, build=None):
    build_inputs = json.loads((ROOT / 'panel/build/inputs.json').read_text(encoding='utf-8'))
    paths = {*sources, *(Path(path) for path in tests), *(ROOT / name for name in build_inputs),
             *(ROOT / '.scratch/react-render').rglob('*.js'),
             *(ROOT / name for name in ['scripts/check-panel-targets.py', 'scripts/collect-coverage.py',
                                       'scripts/capture-native-coverage.mjs', 'scripts/native-coverage-hooks.mjs',
                                       'scripts/summarize-coverage.mjs', 'scripts/build-coverage.mjs',
                                       'scripts/test-build-coverage.mjs',
                                       'scripts/test-coverage-summary.mjs', 'package-lock.json',
                                       'package.json', 'panel/index.html', 'panel/panel.css',
                                       'panel/build/inputs.json', 'panel/build/app.js', 'panel/build/controls.css',
                                       'panel/fonts/Geist-Variable.woff2',
                                       '.scratch/react-render/dialog-markup.js', '.scratch/react-render/view-markup.js'])}
    if build:
        paths.update(path for path in build.rglob('*') if path.is_file())
    hashes = {path.relative_to(ROOT).as_posix(): hashlib.sha256(path.read_bytes()).hexdigest()
              for path in sorted(paths)}
    if any(hashes[name] != digest for name, digest in build_inputs.items()):
        raise ValueError('Panel build inputs are stale; rebuild before collecting coverage')
    return hashes


def changed_inputs(fingerprints):
    return [name for name, digest in fingerprints.items()
            if hashlib.sha256((ROOT / name).read_bytes()).hexdigest() != digest]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--register', required=True, help='File URL of the installed orca-test-register.mjs')
    args = parser.parse_args()
    run = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
    output = ROOT / '.scratch' / 'coverage' / run
    native = output / 'native'
    native.mkdir(parents=True)
    sources = production_files()
    fingerprints = {path.relative_to(ROOT).as_posix(): hashlib.sha256(path.read_bytes()).hexdigest() for path in sources}
    write_json(output / 'sources.json', fingerprints)
    tests = sorted(str(path) for path in (ROOT / 'src').rglob('*.test.ts'))
    write_json(output / 'tests.json', {str(Path(path).relative_to(ROOT)): hashlib.sha256(Path(path).read_bytes()).hexdigest() for path in tests})
    build = output / 'coverage-build'
    with (output / 'build-coverage.log').open('w', encoding='utf-8') as log:
        subprocess.run(['node', 'scripts/build-coverage.mjs', str(build)], cwd=ROOT,
                       stdout=log, stderr=subprocess.STDOUT, timeout=120, check=True)
    proof = json.loads((build / 'proof.json').read_text(encoding='utf-8'))
    input_hashes = input_fingerprints(sources, tests, build)
    write_json(output / 'inputs.json', input_hashes)
    with (output / 'calibration.log').open('w', encoding='utf-8') as log:
        subprocess.run(['node', '--test', '--test-timeout=60000', 'scripts/test-coverage-summary.mjs',
                        'scripts/test-build-coverage.mjs'],
                       cwd=ROOT, stdout=log, stderr=subprocess.STDOUT, timeout=60, check=True)
    command = ['node', '--enable-source-maps', '--import', args.register,
               '--import', (ROOT / 'scripts/capture-native-coverage.mjs').as_uri(),
               '--test', '--test-timeout=60000', *tests]
    environment = {**os.environ, 'ORCA_PLUGIN_TEST_ROOT': str(ROOT), 'NODE_V8_COVERAGE': str(native)}
    print(f'Coverage output: {output}', flush=True)
    sdk_native = output / 'native-sdk'
    sdk_native.mkdir()
    with (output / 'native-sdk.log').open('w', encoding='utf-8') as log:
        sdk_result = subprocess.run(command, cwd=ROOT, env={**environment,
            'NODE_V8_COVERAGE': str(sdk_native), 'TASKHARBOR_COVERAGE_SDK_BASELINE': '1'},
            stdout=log, stderr=subprocess.STDOUT, timeout=NATIVE_COVERAGE_TIMEOUT_SECONDS, check=False)
    if sdk_result.returncode:
        raise RuntimeError(f'SDK execution baseline failed: {output / "native-sdk.log"}')
    source_urls = {path.as_uri(): str(path) for path in sources}
    sdk_execution = {}
    for record_path in sorted(sdk_native.glob('coverage-*.json')):
        pid = record_path.name.split('-')[1]
        for entry in json.loads(record_path.read_text(encoding='utf-8'))['result']:
            source = source_urls.get(entry['url'])
            if source is None:
                continue
            captured = sdk_native / 'scripts' / pid / (hashlib.sha256(entry['url'].encode()).hexdigest() + '.js')
            digest = hashlib.sha256(captured.read_bytes()).hexdigest()
            if source in sdk_execution and sdk_execution[source]['sha256'] != digest:
                raise ValueError(f'Different SDK execution bytes: {source}')
            sdk_execution[source] = {'path': str(captured), 'sha256': digest}
    if not sdk_execution:
        raise RuntimeError('No actual SDK execution counterparts captured')
    write_json(output / 'sdk-execution.json', sdk_execution)
    print(f'SDK baseline exit 0; {len(sdk_execution)} actual execution counterparts', flush=True)
    environment['TASKHARBOR_COVERAGE_SDK_BASELINE'] = '0'
    environment['TASKHARBOR_COVERAGE_BUILD'] = str(build)
    with (output / 'native.log').open('w', encoding='utf-8') as log:
        native_result = subprocess.run(command, cwd=ROOT, env=environment, stdout=log, stderr=subprocess.STDOUT, timeout=NATIVE_COVERAGE_TIMEOUT_SECONDS, check=False)
    loaded = set()
    urls = {path.as_uri(): path.relative_to(ROOT).as_posix() for path in sources}
    for path in native.glob('coverage-*.json'):
        for entry in json.loads(path.read_text(encoding='utf-8'))['result']:
            url = unquote(entry['url'])
            for source_url, name in urls.items():
                if url == unquote(source_url):
                    loaded.add(name)
    if not loaded:
        raise RuntimeError('No native production coverage was captured')
    print(f'Native exit {native_result.returncode}; {len(loaded)} production modules observed', flush=True)
    with (output / 'browser.log').open('w', encoding='utf-8') as log:
        browser_result = subprocess.run([sys.executable, '-B', '-X', 'utf8', str(Path(__file__).resolve()), '--browser-output', str(output / 'browser')],
                                        cwd=ROOT, env={**os.environ, 'TASKHARBOR_COVERAGE_BUILD': str(build)},
                                        stdout=log, stderr=subprocess.STDOUT, timeout=360, check=False)
    browser = json.loads((output / 'browser' / 'summary.json').read_text(encoding='utf-8'))
    browser_loaded = {entry['path'] for entry in browser['files']}
    if (not browser['bundleLoaded'] or not browser['bundle'] or browser['samples'] < 2
            or browser['bundle']['generatedSha256'] != proof['generated']['app.js']):
        raise RuntimeError('Built panel bundle or navigation coverage is missing')
    with (output / 'source-summary.log').open('w', encoding='utf-8') as log:
        source_result = subprocess.run(['node', 'scripts/summarize-coverage.mjs', str(output)], cwd=ROOT,
                                      stdout=log, stderr=subprocess.STDOUT, timeout=300, check=False)
    merged = json.loads((output / 'coverage-summary.json').read_text(encoding='utf-8')) if source_result.returncode == 0 else None
    changed = changed_inputs(input_hashes)
    report = {
        'run': run, 'productionFiles': list(fingerprints),
        'releaseInputProof': {'matched': proof['matched'], 'inputCount': proof['inputCount'],
                              'path': 'coverage-build/proof.json'},
        'sourceStable': not changed, 'changedDuringCollection': changed,
        'environment': {'node': subprocess.check_output(['node', '--version'], text=True).strip(), 'python': sys.version, 'register': args.register},
        'native': {'exitCode': native_result.returncode, 'loaded': sorted(loaded), 'unloaded': sorted(fingerprints.keys() - loaded), 'sourceMapping': 'Oxc execution map; runtime AST equals SDK output; Inspector bytes verified'},
        'browser': {**browser, 'exitCode': browser_result.returncode,
                    'sourceMapping': 'verified non-minified execution bytes and sourcesContent; app.js.map'},
        'passed': bool(merged and merged['passed'] and not changed and browser['complete']
                       and not native_result.returncode and not browser_result.returncode),
        'mergedCoverage': merged,
        'sourceSummary': {'exitCode': source_result.returncode, 'log': 'source-summary.log'},
        'sdkBaseline': {'exitCode': sdk_result.returncode, 'executionCounterparts': len(sdk_execution)},
        'limitations': ['Span metrics include comments and punctuation; they are not line, statement or branch coverage.',
                        'Function entries are those observed by V8, not a static inventory.',
                        'Source metrics use sourcemap-remapped V8 data and include zero baselines for all production files.',
                        'Tests use isolated host substitutes; no real Orca host or independent review.'],
    }
    write_json(output / 'summary.json', report)
    write_json(output / 'evidence.json', {str(path.relative_to(output)): {'bytes': path.stat().st_size, 'sha256': hashlib.sha256(path.read_bytes()).hexdigest()}
                                        for path in sorted(output.rglob('*')) if path.is_file()})
    print(f'Browser exit {browser_result.returncode}; {len(browser_loaded)} modules, {browser["samples"]} samples; summary: {output / "summary.json"}', flush=True)
    if changed:
        print(f'FAILED: inputs changed during collection: {changed}', flush=True)
    if source_result.returncode:
        print(f'FAILED: source conversion; no coverage percentage emitted; see {output / "source-summary.log"}', flush=True)
    return native_result.returncode or browser_result.returncode or source_result.returncode or int(not browser['complete'] or bool(changed) or not merged['passed'])


def browser_main(output):
    spec = importlib.util.spec_from_file_location('panel_checks', Path(__file__).with_name('check-panel-targets.py'))
    panel = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(panel)
    build = Path(os.environ['TASKHARBOR_COVERAGE_BUILD'])
    original_assets = panel.assets

    def coverage_assets():
        files = original_assets()
        for name, mime in [('app.js', 'text/javascript'), ('controls.css', 'text/css')]:
            files[f'/panel/build/{name}'] = (mime, (build / name).read_bytes().decode('utf-8'))
        return files

    panel.assets = coverage_assets
    coverage = BrowserCoverage(output, build)
    try:
        panel.main(coverage)
    finally:
        write_json(output / 'summary.json', coverage.summary())


if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == '--browser-output':
        browser_main(Path(sys.argv[2]))
    else:
        raise SystemExit(main())
