#!/bin/bash
set -e
cd -- "$(dirname -- "$0")"
trap 'echo "启动失败，请查看上方错误。按回车关闭。"; read -r' ERR

if [ ! -x venv/bin/python ]; then
    echo '[Agora] 创建虚拟环境…'
    python3 -m venv venv
fi

if ! cmp -s requirements.txt venv/.reqs.stamp; then
    echo '[Agora] 安装依赖…'
    venv/bin/python -m pip install -r requirements.txt
    cp requirements.txt venv/.reqs.stamp
fi

echo '[Agora] 启动 http://localhost:5000（自动配置 Chrome 启动器）'
echo '以后打开 Chrome 即会自动启动 Agora。'
venv/bin/python app.py
