"""Regenerate the three distributed screenshots and fingerprint their inputs."""
import argparse
from datetime import datetime, timezone
import hashlib
from importlib.metadata import version
import json
import os
from pathlib import Path
import platform
import shutil
import struct
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
RECEIPT = 'docs/SCREENSHOT-RECEIPT.json'
PROVENANCE = {
    'renderer': 'scripts/check-panel-visuals.py',
    'generation': 'scripts/capture-product-screenshots.py runs the production panel in isolated Chromium with a fixed clock and local in-memory assets.',
    'data': 'Synthetic tasks, workspace binding and review activity from the renderer fixture.',
    'host': 'Isolated mock; no real host, tasks or Agent sessions accessed.',
}
SHOTS = {
    'assets/taskharbor-panel.png': ('dark-1280-zh.png', 1280),
    'assets/taskharbor-calendar.png': ('dark-760-calendar.png', 760),
    'assets/taskharbor-review.png': ('dark-760-review.png', 760),
}


def fingerprint(path):
    raw = path.read_bytes()
    return {'bytes': len(raw), 'sha256': hashlib.sha256(raw).hexdigest()}


def inputs():
    paths = {ROOT / name for name in ('package.json', 'package-lock.json', 'tsconfig.json', 'orca-plugin.json')}
    for directory in ('src', 'panel', 'scripts'):
        paths.update(path for path in (ROOT / directory).rglob('*') if path.is_file() and '__pycache__' not in path.parts)
    return {path.relative_to(ROOT).as_posix(): fingerprint(path) for path in sorted(paths)}


def system_fonts():
    # System fallback fonts affect Chinese glyphs even when Geist is unchanged.
    fonts = Path(os.environ['WINDIR']) / 'Fonts'
    paths = sorted(path for path in fonts.iterdir() if path.suffix.lower() in ('.ttf', '.ttc', '.otf'))
    if not paths:
        raise RuntimeError('No Windows system fonts found; rendering environment is unproven.')
    return {path.name: fingerprint(path) for path in paths}


def png(path):
    raw = path.read_bytes()
    if raw[:16] != b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR':
        raise ValueError(f'Invalid PNG header: {path.name}')
    width, height = struct.unpack('>II', raw[16:24])
    return {**fingerprint(path), 'width': width, 'height': height}


def public_receipt(receipt: dict) -> dict:
    return {'schemaVersion': 2, 'provenance': dict(PROVENANCE), 'outputs': receipt['outputs']}


def verify(receipt: dict, root: Path | None = None) -> None:
    if (set(receipt) != {'schemaVersion', 'provenance', 'outputs'}
            or receipt['schemaVersion'] != 2 or receipt['provenance'] != PROVENANCE):
        raise ValueError('Invalid public receipt schema or provenance.')
    verify_outputs(receipt, root)


def verify_local(receipt: dict) -> None:
    if receipt['inputs'] != inputs():
        raise ValueError('Screenshot generation inputs changed.')
    if receipt['systemFonts'] != system_fonts():
        raise ValueError('System fallback fonts changed.')
    verify_outputs(receipt)


def verify_outputs(receipt: dict, root: Path | None = None) -> None:
    if set(receipt['outputs']) != set(SHOTS):
        raise ValueError('Receipt must cover exactly the three distributed screenshots.')
    for name, (source, width) in SHOTS.items():
        actual = png((root or ROOT) / name)
        expected = receipt['outputs'][name]
        if expected != {**actual, 'source': source} or (actual['width'], actual['height']) != (width, 900):
            raise ValueError(f'Screenshot does not match its receipt: {name}')


def capture():
    from playwright.sync_api import sync_playwright

    started = datetime.now(timezone.utc)
    output = ROOT / '.scratch/screenshots' / started.strftime('%Y%m%dT%H%M%S%fZ')
    output.mkdir(parents=True)
    before = inputs()
    fonts = system_fonts()
    with sync_playwright() as driver:
        with driver.chromium.launch() as browser:
            browser_version = browser.version
            processes = browser.new_browser_cdp_session().send('SystemInfo.getProcessInfo')['processInfo']
            pid, = [int(process['id']) for process in processes if process['type'] == 'browser']
            binary = Path(subprocess.check_output(['powershell', '-NoProfile', '-NonInteractive', '-Command', f'(Get-Process -Id {pid}).Path'], text=True).strip())
            executable = {'fileName': binary.name, **fingerprint(binary)}
    receipt = {
        'schemaVersion': 1,
        'startedAt': started.isoformat(),
        'command': 'python -B scripts/capture-product-screenshots.py',
        'rendererCommand': ['python', '-B', '-X', 'utf8', 'scripts/check-panel-visuals.py', '--out', (output / 'render').relative_to(ROOT).as_posix()],
        'rendererEnvironment': {'DEBUG': 'pw:browser'},
        'head': subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip(),
        'worktreeDirty': bool(subprocess.check_output(['git', 'status', '--porcelain'], cwd=ROOT)),
        'environment': {
            'python': platform.python_version(),
            'node': subprocess.check_output(['node', '--version'], text=True).strip(),
            'playwright': version('playwright'),
            'chromium': browser_version,
            'chromiumExecutable': executable,
            'platform': {'system': platform.system(), 'release': platform.release(), 'version': platform.version(), 'machine': platform.machine()},
        },
        'settings': {
            'theme': 'dark', 'viewportHeight': 900, 'fullPage': True,
            'locale': 'en-US', 'documentLanguage': 'zh-CN', 'timezone': 'Asia/Shanghai',
            'colorScheme': 'dark', 'reducedMotion': 'reduce', 'serviceWorkers': 'block',
            'clockInstalledAt': '2026-11-19T06:20:00Z', 'clockPausedAt': '2026-11-20T06:20:00Z',
            'data': 'Synthetic tasks, workspace binding and review activity from the renderer fixture.',
            'network': 'All requests routed to local in-memory assets; unknown URLs aborted.',
            'host': 'Isolated mock; no real host, tasks or Agent sessions accessed.',
        },
        'inputs': before, 'systemFonts': fonts,
    }
    (output / 'before.json').write_text(json.dumps(receipt, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    with (output / 'render.log').open('w', encoding='utf-8') as stream:
        subprocess.run([sys.executable, '-B', '-X', 'utf8', *receipt['rendererCommand'][4:]], cwd=ROOT, env={**os.environ, **receipt['rendererEnvironment']}, stdout=stream, stderr=subprocess.STDOUT, check=True, timeout=420)
    launches = [line for line in (output / 'render.log').read_text(encoding='utf-8').splitlines() if '<launching>' in line]
    if not launches or not all(str(binary).casefold() in line.casefold() for line in launches):
        raise ValueError('Renderer browser executable does not match the recorded binary.')
    after_executable = {'fileName': binary.name, **fingerprint(binary)}
    if before != inputs() or fonts != system_fonts() or executable != after_executable:
        raise ValueError('Rendering inputs changed during generation; screenshots were not replaced.')
    receipt['inputsStableDuringGeneration'] = True
    receipt['outputs'] = {}
    for name, (source, width) in SHOTS.items():
        actual = png(output / 'render' / source)
        if (actual['width'], actual['height']) != (width, 900):
            raise ValueError(f'Unexpected screenshot dimensions: {source}')
        receipt['outputs'][name] = {**actual, 'source': source}
    for name, (source, _) in SHOTS.items():
        previous = output / 'previous' / Path(name).name
        previous.parent.mkdir(exist_ok=True)
        shutil.copyfile(ROOT / name, previous)
        shutil.copyfile(output / 'render' / source, ROOT / name)
    receipt['completedAt'] = datetime.now(timezone.utc).isoformat()
    receipt['localEvidence'] = output.relative_to(ROOT).as_posix()
    verify_local(receipt)
    (output / 'receipt.json').write_text(json.dumps(receipt, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    public = public_receipt(receipt)
    verify(public)
    (ROOT / RECEIPT).write_text(json.dumps(public, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
    return public


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Check public provenance and distributed PNGs without local fonts or rendering.')
    args = parser.parse_args()
    result = json.loads((ROOT / RECEIPT).read_text(encoding='utf-8')) if args.check else capture()
    verify(result)
    print(f'PASS: three screenshot receipts; {RECEIPT}')
