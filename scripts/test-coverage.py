import importlib.util
import hashlib
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch


spec = importlib.util.spec_from_file_location('coverage_collector', Path(__file__).with_name('collect-coverage.py'))
collector = importlib.util.module_from_spec(spec)
spec.loader.exec_module(collector)


class CoverageTests(unittest.TestCase):
    def test_bundle_only_drift_is_rejected_without_source_changes(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            content = {
                'src/example.ts': 'export const ready = true',
                'vite.config.ts': 'export default {}',
                'package.json': '{}',
                'scripts/check-panel-targets.py': '',
                'scripts/collect-coverage.py': '',
                'scripts/capture-native-coverage.mjs': '',
                'scripts/native-coverage-hooks.mjs': '',
                'scripts/summarize-coverage.mjs': '',
                'scripts/build-coverage.mjs': '',
                'scripts/test-build-coverage.mjs': '',
                'scripts/test-coverage-summary.mjs': '',
                'package-lock.json': '{}',
                'panel/index.html': '', 'panel/panel.css': '',
                'panel/build/app.js': 'console.log(true)',
                'panel/build/controls.css': 'body {}',
                'panel/fonts/Geist-Variable.woff2': 'font fixture',
                '.scratch/react-render/dialog-markup.js': '',
                '.scratch/react-render/view-markup.js': '',
                '.scratch/react-render/chunks/shared.js': 'export const shared = true',
            }
            for name, value in content.items():
                path = root / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(value, encoding='utf-8')
            build_inputs = {name: hashlib.sha256(content[name].encode()).hexdigest()
                            for name in ['src/example.ts', 'vite.config.ts']}
            (root / 'panel/build/inputs.json').write_text(json.dumps(build_inputs), encoding='utf-8')
            with patch.object(collector, 'ROOT', root):
                before = collector.input_fingerprints([root / 'src/example.ts'], [])
                for name in ['panel/build/app.js', 'panel/build/controls.css',
                             'panel/fonts/Geist-Variable.woff2', 'vite.config.ts',
                             'panel/build/inputs.json', '.scratch/react-render/view-markup.js']:
                    self.assertIn(name, before)
                self.assertEqual(collector.changed_inputs(before), [])
                shared = '.scratch/react-render/chunks/shared.js'
                self.assertIn(shared, before)
                (root / shared).write_text('export const shared = false', encoding='utf-8')
                self.assertEqual(collector.changed_inputs(before), [shared])
                (root / shared).write_text(content[shared], encoding='utf-8')
                (root / 'panel/build/app.js').write_text('console.log(false)', encoding='utf-8')
                self.assertEqual(collector.changed_inputs(before), ['panel/build/app.js'])
                (root / 'src/example.ts').write_text('export const ready = false', encoding='utf-8')
                with self.assertRaisesRegex(ValueError, 'build inputs'):
                    collector.input_fingerprints([root / 'src/example.ts'], [])

    def test_executed_bundle_source_is_verified_and_raw_ranges_are_retained(self):
        source = 'const title = "📒";\r\n'
        units = collector.utf16_units(source)

        class Session:
            actual = 'wrong bundle'

            def send(self, method, params=None):
                if method == 'Debugger.getScriptSource':
                    return {'scriptSource': self.actual}
                if method == 'Profiler.takePreciseCoverage':
                    return {'timestamp': 1, 'result': [{
                        'scriptId': 'bundle-1', 'url': 'http://panel.test/panel/build/app.js',
                        'functions': [{'ranges': [{'startOffset': 0, 'endOffset': len(units), 'count': 1}]}],
                    }]}
                raise AssertionError(method)

        with tempfile.TemporaryDirectory() as temporary:
            output = Path(temporary) / 'browser'
            coverage = collector.BrowserCoverage(output)
            coverage.sources['/panel/build/app.js'] = (source, units)
            session = Session()
            coverage.verified_scripts[session] = set()
            with self.assertRaisesRegex(ValueError, 'Executed source differs'):
                coverage.capture(session)
            self.assertFalse(coverage.summary()['bundleLoaded'])
            session.actual = source
            coverage.capture(session)
            summary = coverage.summary()
            self.assertTrue(summary['bundleLoaded'])
            self.assertEqual(summary['files'], [])
            self.assertEqual(summary['bundle']['generatedSha256'], hashlib.sha256(source.encode()).hexdigest())
            sample = json.loads((output / 'sample-001.json').read_text(encoding='utf-8'))
            self.assertEqual(sample['result'][0]['scriptId'], 'bundle-1')

    def test_browser_loads_isolated_bundle_and_rejects_release_bytes(self):
        class Session:
            def on(self, *args):
                pass

            def send(self, *args):
                return {}

        class Context:
            browser = type('Browser', (), {'version': 'fixture'})()

            def new_cdp_session(self, page):
                return Session()

        page = type('Page', (), {'context': Context()})()
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            build = root / 'coverage-build'
            build.mkdir()
            (build / 'app.js').write_text('const coverage = true', encoding='utf-8')
            coverage = collector.BrowserCoverage(root / 'browser', build)
            coverage.attach(page, {collector.BUNDLE_URL: ('text/javascript', 'const coverage = true')})
            self.assertEqual(coverage.sources[collector.BUNDLE_URL][0], 'const coverage = true')
            self.assertEqual((root / 'browser/panel/build/app.js').read_text(), 'const coverage = true')
            wrong = collector.BrowserCoverage(root / 'wrong', build)
            with self.assertRaisesRegex(ValueError, 'Served bundle differs'):
                wrong.attach(page, {collector.BUNDLE_URL: ('text/javascript', 'const release = true')})

    def test_production_inventory_includes_tsx_and_excludes_nonproduction_files(self):
        (collector.ROOT / '.scratch').mkdir(exist_ok=True)
        with tempfile.TemporaryDirectory(dir=collector.ROOT / '.scratch') as temporary:
            root = Path(temporary)
            for name in ['src/core/task.ts', 'src/ui/panel.tsx', 'src/ui/nested/card.tsx',
                         'src/core/task.test.ts', 'src/ui/panel.test.tsx', 'src/ui/render.d.ts',
                         'src/core/snapshot-fixture.ts', 'src/ui/panel.css', 'other/outside.tsx']:
                path = root / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text('', encoding='utf-8')
            with patch.object(collector, 'ROOT', root):
                self.assertEqual(
                    [path.relative_to(root).as_posix() for path in collector.production_files()],
                    ['src/core/snapshot-fixture.ts', 'src/core/task.ts', 'src/ui/nested/card.tsx',
                     'src/ui/panel.tsx', 'src/ui/render.d.ts'],
                )

    def test_script_url_strips_origin_query_and_fragment(self):
        self.assertEqual(
            collector.script_url('http://panel.test/src/worker/transfers.ts?cache=1#source'),
            '/src/worker/transfers.ts',
        )

    def test_script_url_preserves_root_relative_bundle_path(self):
        self.assertEqual(collector.script_url('/panel/build/app.js'), '/panel/build/app.js')

    def test_unseen_script_is_verified_from_its_source(self):
        class Session:
            def send(self, method, params):
                self.assertEqual(method, 'Debugger.getScriptSource')
                self.assertEqual(params, {'scriptId': 'script-1'})
                return {'scriptSource': 'const ready = true'}

            def assertEqual(self, left, right):
                unittest.TestCase().assertEqual(left, right)

        collector.verified_script_source(Session(), 'script-1', '/src/example.ts', 'const ready = true')
        with self.assertRaises(ValueError):
            collector.verified_script_source(Session(), 'script-1', '/src/example.ts', 'const ready = false')

    def test_utf16_mapping_preserves_astral_and_crlf(self):
        source = 'const title: string = "📒";\r\n'
        stripped = 'const title         = "📒";\r\n'
        units = collector.verify_mapping(source, stripped)
        self.assertEqual(len(units), len(stripped) + 1)
        self.assertEqual(units[-2:], [13, 10])

    def test_mapping_rejects_shift_rewrite_and_line_change(self):
        for source, stripped in [('abc', 'ab'), ('abc', 'abd'), ('ab\nc', 'ab c')]:
            with self.subTest(source=source), self.assertRaises(ValueError):
                collector.verify_mapping(source, stripped)

    def test_nested_ranges_and_repeated_samples(self):
        functions = [
            {'ranges': [{'startOffset': 0, 'endOffset': 12, 'count': 1}]},
            {'ranges': [{'startOffset': 2, 'endOffset': 10, 'count': 0}]},
            {'ranges': [{'startOffset': 4, 'endOffset': 6, 'count': 1}]},
        ]
        first = collector.covered_units(12, functions)
        self.assertEqual(list(first), [1, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1])
        second = collector.covered_units(12, [{'ranges': [
            {'startOffset': 0, 'endOffset': 12, 'count': 0},
            {'startOffset': 6, 'endOffset': 8, 'count': 1},
        ]}])
        self.assertEqual(list(collector.merge_units(first, second)), [1, 1, 0, 0, 1, 1, 1, 1, 0, 0, 1, 1])
        self.assertEqual(collector.merge_units(first, first), first)

    def test_out_of_bounds_ranges_fail(self):
        for start, end in [(-1, 2), (2, 1), (0, 4)]:
            with self.subTest(start=start, end=end), self.assertRaises(ValueError):
                collector.covered_units(3, [{'ranges': [{'startOffset': start, 'endOffset': end, 'count': 1}]}])

    def test_navigation_captures_before_old_document_is_replaced(self):
        class Page:
            current = 'blank'

            def goto(self, url):
                self.current = url
                return 'loaded'

            def reload(self):
                self.current += '-reloaded'

        page = Page()
        captures = []
        wrapped = collector.CoveredPage(page, lambda: captures.append(page.current))
        self.assertEqual(wrapped.goto('first'), 'loaded')
        wrapped.reload()
        wrapped.goto('second')
        self.assertEqual(captures, ['blank', 'first', 'first-reloaded'])
        self.assertEqual(wrapped.current, 'second')

    def test_samples_with_different_source_lengths_cannot_merge(self):
        with self.assertRaises(ValueError):
            collector.merge_units(bytearray(1), bytearray(2))


if __name__ == '__main__':
    unittest.main()
