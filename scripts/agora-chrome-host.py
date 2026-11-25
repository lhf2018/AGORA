"""Handle the Chrome extension's one-shot request to start Agora."""

import json
import os
from pathlib import Path
import struct
import subprocess
import sys


def start_service():
    root = Path(__file__).resolve().parent.parent
    log_path = root / 'data' / 'chrome-launch.log'
    log_path.parent.mkdir(exist_ok=True)
    with log_path.open('ab') as log:
        subprocess.Popen(
            [sys.executable, '-u', str(root / 'app.py'), '--chrome'],
            cwd=root,
            env={**os.environ, 'PYTHONIOENCODING': 'utf-8'},
            stdin=subprocess.DEVNULL,
            stdout=log,
            stderr=subprocess.STDOUT,
            creationflags=subprocess.CREATE_NO_WINDOW,
        )


def main():
    stream = sys.stdin.buffer
    header = stream.read(4)
    if len(header) != 4:
        return

    size, = struct.unpack('<I', header)
    if not 0 < size <= 1024:
        return

    result = {'ok': False}
    try:
        if json.loads(stream.read(size)) == {'action': 'start'}:
            start_service()
            result['ok'] = True
    except (OSError, ValueError) as error:
        print(error, file=sys.stderr)

    payload = json.dumps(result).encode('utf-8')
    sys.stdout.buffer.write(struct.pack('<I', len(payload)) + payload)
    sys.stdout.buffer.flush()


if __name__ == '__main__':
    main()
