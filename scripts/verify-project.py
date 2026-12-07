"""Run the project gate, preserving complete logs and exit codes for every check."""
import argparse
from contextlib import redirect_stdout
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]


def executable(name):
    resolved = shutil.which(name)
    if not resolved:
        raise RuntimeError(f'Required command not found: {name}')
    return resolved


def diff_check():
    failures = []
    for arguments in (['diff', '--check'], ['diff', '--cached', '--check']):
        result = subprocess.run([executable('git'), *arguments], cwd=ROOT, capture_output=True, text=True, check=False)
        if result.returncode:
            failures.append(result.stdout or result.stderr)

    untracked = subprocess.run(
        [executable('git'), 'ls-files', '--others', '--exclude-standard', '-z'],
        cwd=ROOT, capture_output=True, check=True,
    ).stdout.decode().split('\0')
    for name in filter(None, untracked):
        path = ROOT / name
        if not path.is_file():
            continue
        try:
            text = path.read_text(encoding='utf-8')
        except UnicodeDecodeError:
            continue
        for line_number, line in enumerate(text.splitlines(), 1):
            if line.endswith((' ', '\t')) or ' \t' in line:
                failures.append(f'{name}:{line_number}: whitespace error')
    if failures:
        print('\n'.join(failures), end='' if failures[-1].endswith('\n') else '\n')
        return 1
    return 0


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--only', choices=['types', 'native', 'manifest', 'release-selection', 'browser', 'visual', 'diff'])
    args = parser.parse_args()
    run = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
    output = ROOT / '.scratch' / 'verification' / run
    output.mkdir(parents=True)
    results = []
    commands = {
        'build': (lambda: [executable('node'), 'scripts/build-panel.mjs'], 120),
        'types': (lambda: [executable('tsc'), '--noEmit', '--noUnusedLocals', '--noUnusedParameters'], 180),
        'native': (lambda: [executable(os.environ.get('ORCA_CLI_COMMAND', 'orca')), 'plugin', 'test', '.'], 180),
        'manifest': (lambda: [executable(os.environ.get('ORCA_CLI_COMMAND', 'orca')), 'plugin', 'check', '.'], 60),
        'release-selection': (lambda: [sys.executable, '-B', '-X', 'utf8', 'scripts/test-package-release.py'], 30),
        'browser': (lambda: [sys.executable, '-B', '-X', 'utf8', 'scripts/check-panel-targets.py'], 360),
        'visual': (lambda: [sys.executable, '-B', '-X', 'utf8', 'scripts/check-panel-visuals.py', '--out', str(output / 'visual')], 900),
        'diff': (None, 30)
    }
    for name, (command, timeout) in commands.items():
        if args.only and name != args.only and not (name == 'build' and args.only != 'diff'):
            continue
        log = output / f'{name}.log'
        with log.open('w', encoding='utf-8') as stream:
            try:
                if name == 'diff':
                    with redirect_stdout(stream):
                        code = diff_check()
                else:
                    process = subprocess.run(command(), cwd=ROOT, stdout=stream, stderr=subprocess.STDOUT, timeout=timeout, check=False)
                    code = process.returncode
            except (OSError, RuntimeError, subprocess.TimeoutExpired) as error:
                stream.write(f'{type(error).__name__}: {error}\n')
                code = -1
        raw = log.read_bytes()
        results.append({'check': name, 'status': 'passed' if code == 0 else 'failed', 'exitCode': code, 'log': str(log.relative_to(ROOT)), 'sha256': hashlib.sha256(raw).hexdigest(), 'bytes': len(raw)})
        print(f'{name}: {results[-1]["status"]} — {log}', flush=True)
        if name == 'build' and code != 0:
            break  # A stale bundle is never acceptable test input.
    report = {'run': run, 'completeSuite': args.only is None, 'results': results}
    (output / 'result.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    return 0 if all(result['status'] == 'passed' for result in results) else 1


if __name__ == '__main__':
    raise SystemExit(main())
