"""Register the Agora native messaging host for Google Chrome on macOS."""

import hashlib
import json
import os
from pathlib import Path
import shlex
import subprocess
import sys


def main():
    if sys.platform != 'darwin':
        raise SystemExit('This installer is for macOS. On Windows, run install-chrome-host.ps1.')

    scripts = Path(__file__).resolve().parent
    project = scripts.parent
    python = project / 'venv' / 'bin' / 'python'
    if not python.is_file() or not os.access(python, os.X_OK):
        raise SystemExit('Create the Agora virtual environment first: python3 -m venv venv')

    dependencies = 'import flask, flask_caching, requests, feedparser, dateutil'
    if subprocess.run([str(python), '-c', dependencies]).returncode:
        raise SystemExit('Install Agora dependencies: venv/bin/python -m pip install -r requirements.txt')

    # Chromium hashes the absolute path of an unpacked extension on macOS.
    extension = (project / 'chrome-extension').resolve(strict=True)
    digest = hashlib.sha256(os.fsencode(extension)).hexdigest()[:32]
    extension_id = digest.translate(str.maketrans('0123456789abcdef', 'abcdefghijklmnop'))

    directory = Path.home() / 'Library/Application Support/Google/Chrome/NativeMessagingHosts'
    directory.mkdir(parents=True, exist_ok=True)
    launcher = directory / 'agora-chrome-host.sh'
    command = shlex.join([str(python), str(scripts / 'agora-chrome-host.py')])
    launcher.write_text(f'#!/bin/sh\nexec {command}\n', encoding='utf-8')
    launcher.chmod(0o700)

    name = 'com.agora.local'
    manifest = {
        'name': name,
        'description': 'Starts the local Agora service for the Chrome extension',
        'path': str(launcher),
        'type': 'stdio',
        'allowed_origins': [f'chrome-extension://{extension_id}/'],
    }
    (directory / f'{name}.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
    print(f'Agora Chrome launcher registered for {extension_id}.')
    print(f'Load this unpacked extension in Chrome: {extension}')


if __name__ == '__main__':
    main()
