#!/bin/zsh
cd -- "${0:A:h}" || exit 1
print 'FBTI 本地预览：请保持此终端窗口打开。'
print '启动后在浏览器访问 http://127.0.0.1:5173/#/'
print '停止预览请按 Control + C。'
python3 scripts/serve.py
print '\n服务已停止，按回车关闭窗口。'
read
