import importlib.util
import json
from pathlib import Path
import re
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch


ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('package_release', Path(__file__).with_name('package-release.py'))
package_release = importlib.util.module_from_spec(spec)
spec.loader.exec_module(package_release)


class ReleaseAssetSelectionTests(unittest.TestCase):
    def test_source_archive_keeps_readme_assets_but_runtime_uses_manifest_assets(self):
        source, runtime = package_release.selected()
        manifest = json.loads((ROOT / 'orca-plugin.json').read_text(encoding='utf-8'))
        expected_runtime = {manifest['icon'], manifest['cover']['path']}
        source_assets = {path.as_posix() for path in source if path.parts[0] == 'assets'}
        runtime_assets = {path.as_posix() for path in runtime if path.parts[0] == 'assets'}

        readme = (ROOT / 'README.md').read_text(encoding='utf-8')
        linked_assets = set(re.findall(r'\]\((assets/[^)#]+)', readme))
        linked_assets.update(re.findall(r'<img\b[^>]*\bsrc=["\'](assets/[^"\']+)', readme, re.IGNORECASE))

        self.assertTrue(linked_assets <= source_assets)
        self.assertEqual(runtime_assets, expected_runtime)
        package_release.inspect(source)

    def test_selected_rejects_unreviewed_internal_document(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            docs = root / 'docs'
            docs.mkdir()
            (docs / 'phase-progress.md').write_text('# 阶段进度快照\n', encoding='utf-8')
            (root / 'assets').mkdir()
            (root / 'assets/icon.png').write_bytes(b'fixture')
            (root / 'orca-plugin.json').write_text(json.dumps({
                'icon': 'assets/icon.png', 'cover': {'path': 'assets/icon.png'},
            }), encoding='utf-8')
            with patch.object(package_release, 'ROOT', root):
                with self.assertRaisesRegex(ValueError, 'Unreviewed public document'):
                    package_release.selected()

    def test_inspect_rejects_internal_stage_snapshot(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            docs = root / 'docs'
            docs.mkdir()
            snapshot = docs / 'DELIVERY-AUDIT.md'
            snapshot.write_text('# 交付状态\n\n## 独立 UI 评审修复状态\nF01–F12 复审进度\n', encoding='utf-8')
            with patch.object(package_release, 'ROOT', root):
                with self.assertRaisesRegex(RuntimeError, 'Internal stage snapshot'):
                    package_release.inspect({Path('docs/DELIVERY-AUDIT.md')})

    def test_inspect_rejects_complete_machine_screenshot_receipt(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            docs = root / 'docs'
            docs.mkdir()
            (docs / 'SCREENSHOT-RECEIPT.json').write_text(json.dumps({
                'schemaVersion': 1, 'systemFonts': {}, 'worktreeDirty': True,
            }), encoding='utf-8')
            with patch.object(package_release, 'ROOT', root):
                with self.assertRaisesRegex(RuntimeError, 'Internal screenshot receipt'):
                    package_release.inspect({Path('docs/SCREENSHOT-RECEIPT.json')})

    def test_inspect_rejects_nested_machine_metadata_in_public_receipt(self):
        public = json.loads((ROOT / 'docs/SCREENSHOT-RECEIPT.json').read_text(encoding='utf-8'))
        for field in ('environment', 'systemFonts', 'inputs'):
            with self.subTest(field=field), TemporaryDirectory() as directory:
                root = Path(directory)
                (root / 'docs').mkdir()
                receipt = {**public, 'provenance': {**public['provenance'], field: {'local': 'metadata'}}}
                (root / 'docs/SCREENSHOT-RECEIPT.json').write_text(json.dumps(receipt), encoding='utf-8')
                with patch.object(package_release, 'ROOT', root):
                    with self.assertRaisesRegex(RuntimeError, 'Internal screenshot receipt'):
                        package_release.inspect({Path('docs/SCREENSHOT-RECEIPT.json')})

    def test_inspect_rejects_receipt_with_changed_image(self):
        public = json.loads((ROOT / 'docs/SCREENSHOT-RECEIPT.json').read_text(encoding='utf-8'))
        with TemporaryDirectory() as directory:
            root = Path(directory)
            (root / 'docs').mkdir()
            for name in public['outputs']:
                target = root / name
                target.parent.mkdir(exist_ok=True)
                target.write_bytes((ROOT / name).read_bytes())
            target = root / next(iter(public['outputs']))
            target.write_bytes(target.read_bytes() + b'changed')
            (root / 'docs/SCREENSHOT-RECEIPT.json').write_text(json.dumps(public), encoding='utf-8')
            with patch.object(package_release, 'ROOT', root):
                with self.assertRaisesRegex(RuntimeError, 'Screenshot does not match'):
                    package_release.inspect({Path('docs/SCREENSHOT-RECEIPT.json')})

    def test_source_selection_keeps_license_and_normal_docs(self):
        source, _ = package_release.selected()
        expected = {'LICENSE', 'GLOSSARY.md', 'panel/build/LICENSES.txt', 'panel/fonts/OFL.txt',
                    'docs/ORCA-UI-SOURCE.md', 'docs/THIRD-PARTY-NOTICES.md',
                    'docs/SOURCE-LICENSE-AUDIT.md', 'docs/README.md',
                    'docs/DELIVERY-AUDIT.md', 'docs/SCREENSHOT-RECEIPT.json'}
        self.assertTrue({Path(name) for name in expected} <= source)

    def test_manifest_asset_must_be_a_repository_relative_regular_file(self):
        self.assertEqual(package_release.manifest_asset_path('assets/taskharbor-icon.png'), Path('assets/taskharbor-icon.png'))
        for value in ('../README.md', '..\\README.md', str(ROOT / 'README.md'), 'C:/outside.png', '//server/share.png', 'assets/missing.png', None):
            with self.subTest(value=value), self.assertRaises(ValueError):
                package_release.manifest_asset_path(value)

    def test_manifest_asset_rejects_parent_directory_symlink(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            assets = root / 'assets'
            assets.mkdir()
            real = assets / 'real'
            real.mkdir()
            (real / 'private.svg').write_text('private\n', encoding='utf-8')
            try:
                (assets / 'link').symlink_to(real, target_is_directory=True)
            except OSError as error:
                self.fail(f'directory symlinks are required for this security test: {error}')
            with patch.object(package_release, 'ROOT', root):
                with self.assertRaises(ValueError):
                    package_release.manifest_asset_path('assets/link/private.svg')

    def test_selected_rejects_manifest_asset_symlink(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            assets = root / 'assets'
            assets.mkdir()
            real = assets / 'real'
            real.mkdir()
            (real / 'private.svg').write_text('private\n', encoding='utf-8')
            (assets / 'valid.svg').write_text('valid\n', encoding='utf-8')
            try:
                (assets / 'link').symlink_to(real, target_is_directory=True)
            except OSError as error:
                self.fail(f'directory symlinks are required for this security test: {error}')
            manifests = (
                {'icon': 'assets/link/private.svg', 'cover': {'path': 'assets/valid.svg'}},
                {'icon': 'assets/valid.svg', 'cover': {'path': 'assets/link/private.svg'}},
            )
            with patch.object(package_release, 'ROOT', root):
                for manifest in manifests:
                    (root / 'orca-plugin.json').write_text(json.dumps(manifest), encoding='utf-8')
                    with self.subTest(manifest=manifest), self.assertRaises(ValueError):
                        package_release.selected()

    def test_inspect_allows_explained_legacy_reference_in_verification_docs(self):
        legacy_name = 'simple-' + 'todo'
        with TemporaryDirectory() as directory:
            root = Path(directory)
            verification = root / 'docs' / 'VERIFICATION.md'
            verification.parent.mkdir()
            verification.write_text(
                f'A `{legacy_name}` 归属说明; `{legacy_name}` 兼容接收; '
                f'`skills/{legacy_name}/SKILL.md` baseline.\n',
                encoding='utf-8',
            )
            with patch.object(package_release, 'ROOT', root):
                package_release.inspect({Path('docs/VERIFICATION.md')})

    def test_inspect_rejects_unexplained_legacy_reference_in_verification_docs(self):
        legacy_name = 'simple-' + 'todo'
        with TemporaryDirectory() as directory:
            root = Path(directory)
            verification = root / 'docs' / 'VERIFICATION.md'
            verification.parent.mkdir()
            verification.write_text(
                f'A `{legacy_name}` 归属说明; new {legacy_name} brand.\n',
                encoding='utf-8',
            )
            with patch.object(package_release, 'ROOT', root):
                with self.assertRaisesRegex(RuntimeError, 'Unexplained legacy reference'):
                    package_release.inspect({Path('docs/VERIFICATION.md')})

    def test_inspect_allows_exact_upstream_attribution_in_readme(self):
        legacy_name = 'simple-' + 'todo'
        with TemporaryDirectory() as directory:
            root = Path(directory)
            readme = root / 'README.md'
            readme.write_text(
                f'Initial code came from [{legacy_name}](https://github.com/csavur/{legacy_name}).\n',
                encoding='utf-8',
            )
            with patch.object(package_release, 'ROOT', root):
                package_release.inspect({Path('README.md')})

    def test_inspect_rejects_other_legacy_reference_in_readme(self):
        legacy_name = 'simple-' + 'todo'
        with TemporaryDirectory() as directory:
            root = Path(directory)
            readme = root / 'README.md'
            readme.write_text(f'New brand: {legacy_name}.\n', encoding='utf-8')
            with patch.object(package_release, 'ROOT', root):
                with self.assertRaisesRegex(RuntimeError, 'Unexplained legacy reference'):
                    package_release.inspect({Path('README.md')})

    def test_inspect_ignores_only_the_synthetic_absolute_path_fixture(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            fixture = root / 'scripts' / 'test-package-release.py'
            fixture.parent.mkdir()
            fixture.write_text('C:' + '/outside.png\n', encoding='utf-8')
            with patch.object(package_release, 'ROOT', root):
                package_release.inspect({Path('scripts/test-package-release.py')})


if __name__ == '__main__':
    unittest.main()
