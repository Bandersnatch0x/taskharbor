"""Build explicit, inspected source/runtime archives without publishing or installing."""
from datetime import datetime, timezone
import hashlib
import importlib.util
import json
from pathlib import Path, PurePosixPath, PureWindowsPath
import re
import shutil
import zipfile

ROOT = Path(__file__).resolve().parents[1]
TEXT = {'.md', '.ts', '.tsx', '.js', '.mjs', '.cjs', '.json', '.css', '.html', '.py', '.txt', '.svg'}
ROOT_FILES = ['README.md', 'PRODUCT.md', 'GLOSSARY.md', 'LICENSE', 'orca-plugin.json', 'package.json', 'package-lock.json', 'tsconfig.json', 'vite.config.ts', '.gitignore', '.gitattributes']
PUBLIC_DOCS = {
    'ARCHITECTURE.md', 'DELIVERY-AUDIT.md', 'DESIGN.md', 'DOMAIN.md',
    'HOST-ACCEPTANCE.md', 'ORCA-UI-SOURCE.md', 'PRODUCT-PLAN.md', 'README.md',
    'RELEASE.md', 'ROADMAP.md', 'SCREENSHOT-RECEIPT.json', 'SOURCE-LICENSE-AUDIT.md',
    'SOURCE-SEPARATION.md', 'TASKHARBOR-MIGRATION.md', 'THIRD-PARTY-NOTICES.md',
    'UI-DESIGN.md', 'VERIFICATION.md',
}
INTERNAL_SNAPSHOT = re.compile(
    r'^#{1,6}\s+.*(?:交付状态|修复状态|复审进度|阶段进度|当前候选状态|Log\b)|'
    r'F\d{2}[–—-]F\d{2}|\b(?:task|ctx)_[0-9a-f]{12}\b|'
    r'20\d{6}T\d{6}(?:\d+)?Z|'
    r'20\d{2}-\d{2}-\d{2}[^\n]*(?:当前决策|用户确认|用户将|已交付|原生|浏览器|接入外壳)',
    re.MULTILINE,
)
LEGACY = {
    'src/core/transfer.ts', 'src/core/transfer.test.ts', 'src/worker/collections.test.ts',
    'docs/THIRD-PARTY-NOTICES.md', 'docs/TASKHARBOR-MIGRATION.md', 'docs/DESIGN.md', 'docs/SOURCE-SEPARATION.md',
}
EXPLAINED_LEGACY_TEXT = {
    'README.md': ('[simple-todo](https://github.com/csavur/simple-todo)',),
    'docs/VERIFICATION.md': ('`simple-todo` 归属说明', '`simple-todo` 兼容接收', '`skills/simple-todo/SKILL.md`'),
    'src/core/collection-format.ts': ('simple-todo.collection',),
    'src/worker/rescue-backup.test.ts': ('simple-todo.collection',),
}
MACHINE_PATH = re.compile(r'(?<![\w])(?:[A-Z]:[/\\]|/(?:Users|home)/[^/\s]+/)')


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def manifest_asset_path(value):
    if not isinstance(value, str) or '\\' in value:
        raise ValueError('Manifest asset must be an existing file under assets/')
    posix = PurePosixPath(value)
    if (not value.startswith('assets/') or posix.is_absolute() or PureWindowsPath(value).drive
            or posix.as_posix() != value or '..' in posix.parts):
        raise ValueError('Manifest asset must be an existing file under assets/')
    path = Path(*posix.parts)
    candidate = ROOT / path
    assets_root = ROOT / 'assets'
    current = ROOT
    for part in path.parts:
        current /= part
        if current.is_symlink():
            raise ValueError('Manifest asset must be an existing file under assets/')
    resolved = candidate.resolve()
    if (assets_root.is_symlink() or not candidate.is_file()
            or not resolved.is_relative_to(assets_root.resolve())):
        raise ValueError('Manifest asset must be an existing file under assets/')
    return path


def selected():
    source = {Path(name) for name in ROOT_FILES}
    for folder in ['src', 'scripts', 'docs', 'skills/taskharbor', 'assets', 'panel']:
        for path in (ROOT / folder).rglob('*'):
            rel = path.relative_to(ROOT)
            if not path.is_file() or '__pycache__' in rel.parts or rel.parts[:2] == ('docs', 'agents'):
                continue
            if path.suffix in {'.pyc', '.map'}:
                continue
            if rel.parts[0] == 'docs' and rel.relative_to('docs').as_posix() not in PUBLIC_DOCS:
                raise ValueError(f'Unreviewed public document: {rel.as_posix()}')
            source.add(rel)
    runtime = {Path('orca-plugin.json'), Path('LICENSE'), Path('docs/ORCA-UI-SOURCE.md')}
    runtime.update(path for path in source if (
        path.parts[0] == 'src' and '.test.' not in path.name and path.name != 'snapshot-fixture.ts' and path.suffix == '.ts'
        and (path.parts[1] in {'core', 'worker'} or path.name in {'worker.ts', 'protocol.ts'})
    ) or path.parts[0] == 'panel' or path.parts[:2] == ('skills', 'taskharbor'))
    manifest = json.loads((ROOT / 'orca-plugin.json').read_text(encoding='utf-8'))
    runtime.update({manifest_asset_path(manifest['icon']), manifest_asset_path(manifest['cover']['path'])})
    return source, runtime


def inspect(files):
    issues = []
    for rel in sorted(files):
        path = ROOT / rel
        if path.is_symlink() or not path.is_file():
            issues.append(f'Not a regular file: {rel}')
            continue
        if path.suffix not in TEXT:
            continue
        text = path.read_text(encoding='utf-8')
        if rel.parts[0] == 'docs' and INTERNAL_SNAPSHOT.search(text):
            issues.append(f'Internal stage snapshot: {rel}')
        if rel.as_posix() == 'docs/SCREENSHOT-RECEIPT.json':
            spec = importlib.util.spec_from_file_location('screenshot_receipt', Path(__file__).with_name('capture-product-screenshots.py'))
            capture = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(capture)
            try:
                capture.verify(json.loads(text), ROOT)
            except (ValueError, TypeError, KeyError, OSError) as error:
                issues.append(f'Internal screenshot receipt: {rel}: {error}')
        for number, line in enumerate(text.splitlines(), 1):
            # Named, synthetic test paths only; no blanket test-file exemption.
            scan = line
            if rel.as_posix() == 'src/worker/cli.test.ts':
                scan = scan.replace('Z:/missing-orca-fixture/not-an-executable', '')
            if rel.as_posix() == 'scripts/test-package-release.py':
                scan = scan.replace('C:/outside.png', '')
            for explained in EXPLAINED_LEGACY_TEXT.get(rel.as_posix(), ()):
                scan = scan.replace(explained, '')
            if rel.as_posix() in {'src/worker.test.ts', 'src/core/transfer.test.ts'}:
                scan = scan.replace('/home/me/.taskharbor/inbox.md', '')
            if MACHINE_PATH.search(scan) and rel.as_posix() != 'scripts/package-release.py':
                issues.append(f'Machine path: {rel}:{number}')
        if re.search(r'(?i)localledger', text) and rel.as_posix() != 'scripts/package-release.py':
            issues.append(f'Obsolete brand: {rel}')
        legacy_scan = text
        for explained in EXPLAINED_LEGACY_TEXT.get(rel.as_posix(), ()):
            legacy_scan = legacy_scan.replace(explained, '')
        if 'simple-todo' in legacy_scan and rel.as_posix() not in LEGACY and rel.as_posix() != 'scripts/package-release.py':
            issues.append(f'Unexplained legacy reference: {rel}')
        if path.suffix == '.md':
            links = re.findall(r'\]\(([^)]+)\)', text) + re.findall(r'(?:src|href)="([^"]+)"', text)
            for link in links:
                if re.match(r'\w+://|mailto:|#', link):
                    continue
                target = (path.parent / link.split('#')[0]).resolve()
                if not target.is_relative_to(ROOT) or target.relative_to(ROOT) not in files:
                    issues.append(f'Unshipped link: {rel} -> {link}')
    if issues:
        raise RuntimeError('\n'.join(issues))


def main():
    # Guard the two most important scanner boundaries without external fixtures.
    assert MACHINE_PATH.search('C:/Users/example/private')
    assert not MACHINE_PATH.search('./taskharbor-plugin')
    assert not MACHINE_PATH.search('https://example.com')
    manifest = json.loads((ROOT / 'orca-plugin.json').read_text(encoding='utf-8'))
    assert manifest['id'] == 'taskharbor'
    source, runtime = selected()
    inspect(source)
    required = [manifest['main'], manifest['icon'], manifest['cover']['path'], 'panel/build/app.js', 'panel/build/controls.css', 'panel/build/LICENSES.txt', 'panel/build/dependencies.json']
    assert all(Path(name) in runtime and (ROOT / name).is_file() for name in required)
    cover = (ROOT / manifest['cover']['path']).read_bytes()
    assert cover[:8] == b'\x89PNG\r\n\x1a\n'
    assert int.from_bytes(cover[16:20], 'big') >= 800 and int.from_bytes(cover[20:24], 'big') >= 500
    assert not any('.test.' in str(path) or path.parts[0] in {'node_modules', '.scratch', '.agents'} for path in runtime)
    dependencies = json.loads((ROOT / 'panel/build/dependencies.json').read_text())
    inputs = json.loads((ROOT / 'panel/build/inputs.json').read_text())
    assert inputs and all(digest(ROOT / path) == value for path, value in inputs.items()), 'Stale build; run the complete gate again.'
    assert {'react', 'react-dom', '@radix-ui/react-dialog'} <= {item['name'] for item in dependencies}
    assert 'Lovecast Inc.' in (ROOT / 'panel/build/LICENSES.txt').read_text(encoding='utf-8')
    assert all('orca/testing' not in (ROOT / path).read_text(encoding='utf-8') for path in runtime if path.suffix == '.ts')
    run = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')
    output = ROOT / '.scratch' / 'release' / f"taskharbor-{manifest['version']}-{run}"
    output.mkdir(parents=True, exist_ok=False)
    inventory = {}
    sums = []
    for kind, files in [('source', source), ('plugin', runtime)]:
        folder = output / f'taskharbor-{kind}'
        archive = output / f'taskharbor-{kind}.zip'
        inventory[kind] = []
        with zipfile.ZipFile(archive, 'w', compression=zipfile.ZIP_DEFLATED) as zipped:
            for rel in sorted(files):
                target = folder / rel
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(ROOT / rel, target)
                zipped.write(target, f'{folder.name}/{rel.as_posix()}')
                inventory[kind].append({'path': rel.as_posix(), 'sha256': digest(target), 'bytes': target.stat().st_size})
        with zipfile.ZipFile(archive) as zipped:
            assert zipped.testzip() is None
            assert len(zipped.namelist()) == len(files)
            for row in inventory[kind]:
                assert hashlib.sha256(zipped.read(f"{folder.name}/{row['path']}")).hexdigest() == row['sha256']
        sums.append(f'{digest(archive)}  {archive.name}')
    (output / 'inventory.json').write_text(json.dumps(inventory, indent=2) + '\n', encoding='utf-8', newline='\n')
    (output / 'SHA256SUMS.txt').write_text('\n'.join(sums) + '\n', encoding='utf-8', newline='\n')
    print(output.relative_to(ROOT).as_posix())
    print(json.dumps({kind: len(rows) for kind, rows in inventory.items()}))


if __name__ == '__main__':
    main()
