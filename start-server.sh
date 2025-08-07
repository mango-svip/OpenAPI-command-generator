#!/bin/bash

echo "启动HTTP服务器在端口8000..."
echo "请在浏览器中访问: http://localhost:8000"

# 检查Python版本并启动相应的HTTP服务器
if command -v python3 &>/dev/null; then
    python3 -m http.server 8000
elif command -v python &>/dev/null; then
    python -m SimpleHTTPServer 8000
else
    echo "错误: 未找到Python。请安装Python或手动启动HTTP服务器。"
    exit 1
fi