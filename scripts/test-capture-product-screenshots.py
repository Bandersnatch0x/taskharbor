"""Check that the receipt rejects changed inputs and screenshot bytes."""
from copy import deepcopy
import importlib.util
from pathlib import Path
import shutil
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('capture', Path(__file__).with_name('capture-product-screenshots.py'))
capture = importlib.util.module_from_spec(spec)
spec.loader.exec_module(capture)


class ReceiptTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        root = Path(directory.name)
        for name in ('package.json', 'package-lock.json', 'tsconfig.json', 'orca-plugin.json'):
            (root / name).write_text('{}', encoding='utf-8')
        (root / 'src').mkdir()
        (root / 'src/example.ts').write_text('export const fixture = true;', encoding='utf-8')
        (root / 'assets').mkdir()
        for name in capture.SHOTS:
            shutil.copyfile(capture.ROOT / name, root / name)
        patcher = patch.object(capture, 'ROOT', root)
        patcher.start()
        self.addCleanup(patcher.stop)
        self.fonts = {'example.ttf': {'bytes': 1, 'sha256': 'recorded-font'}}
        patcher = patch.object(capture, 'system_fonts', side_effect=lambda: self.fonts)
        patcher.start()
        self.addCleanup(patcher.stop)
        self.receipt = {
            'inputs': capture.inputs(), 'systemFonts': deepcopy(self.fonts),
            'outputs': {name: {**capture.png(root / name), 'source': source} for name, (source, _) in capture.SHOTS.items()},
        }

    def test_matching_inputs_and_images_pass(self):
        capture.verify_local(self.receipt)

    def test_changed_image_fails(self):
        path = capture.ROOT / next(iter(capture.SHOTS))
        path.write_bytes(path.read_bytes() + b'changed')
        with self.assertRaisesRegex(ValueError, 'Screenshot does not match its receipt'):
            capture.verify_local(self.receipt)

    def test_changed_fixture_fails(self):
        (capture.ROOT / 'src/example.ts').write_text('export const fixture = false;', encoding='utf-8')
        with self.assertRaisesRegex(ValueError, 'generation inputs changed'):
            capture.verify_local(self.receipt)

    def test_changed_font_fails(self):
        self.fonts['example.ttf']['sha256'] = 'different-font'
        with self.assertRaisesRegex(ValueError, 'fallback fonts changed'):
            capture.verify_local(self.receipt)

    def test_public_receipt_does_not_require_local_inputs_or_fonts(self):
        receipt = capture.public_receipt(self.receipt)
        with patch.object(capture, 'inputs', side_effect=AssertionError('local inputs accessed')), \
                patch.object(capture, 'system_fonts', side_effect=AssertionError('local fonts accessed')):
            capture.verify(receipt)

    def test_public_receipt_discards_machine_metadata(self):
        local = {**self.receipt, 'head': 'old-head', 'worktreeDirty': True,
                 'environment': {'python': 'local-version'}, 'localEvidence': '.scratch/example'}
        receipt = capture.public_receipt(local)
        self.assertEqual(set(receipt), {'schemaVersion', 'provenance', 'outputs'})
        self.assertEqual(receipt['outputs'], self.receipt['outputs'])
        self.assertIn('Synthetic', receipt['provenance']['data'])
        capture.verify(receipt)

    def test_public_receipt_rejects_machine_metadata(self):
        receipt = {**capture.public_receipt(self.receipt), 'systemFonts': self.fonts}
        with self.assertRaisesRegex(ValueError, 'public receipt schema'):
            capture.verify(receipt)

    def test_public_receipt_rejects_missing_provenance(self):
        receipt = capture.public_receipt(self.receipt)
        receipt.pop('provenance')
        with self.assertRaisesRegex(ValueError, 'public receipt schema'):
            capture.verify(receipt)

    def test_public_receipt_rejects_changed_image(self):
        receipt = capture.public_receipt(self.receipt)
        path = capture.ROOT / next(iter(capture.SHOTS))
        path.write_bytes(path.read_bytes() + b'changed')
        with self.assertRaisesRegex(ValueError, 'Screenshot does not match its receipt'):
            capture.verify(receipt)

    def test_missing_image_fails(self):
        (capture.ROOT / next(iter(capture.SHOTS))).unlink()
        with self.assertRaises(FileNotFoundError):
            capture.verify_local(self.receipt)

    def test_incomplete_receipt_fails(self):
        self.receipt['outputs'].pop(next(iter(capture.SHOTS)))
        with self.assertRaisesRegex(ValueError, 'exactly the three'):
            capture.verify_local(self.receipt)


if __name__ == '__main__':
    unittest.main()
