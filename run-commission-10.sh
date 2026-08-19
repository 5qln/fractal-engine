#!/bin/bash
export PATH="$HOME/.nvm/versions/node/v22.23.2/bin:$PATH"
export DEEPSEEK_API_KEY="$(grep DEEPSEEK_API_KEY ~/deepseek-harness/.env | cut -d= -f2)"
export DEEPSEEK_BASE_URL=http://127.0.0.1:4000
cd /home/deploy/fractal-engine
exec npx -y @deepseek-ai/dsh --profile headless "$(cat commission-10.txt)" > run-r12.log 2>&1
