#!/bin/sh
# PreToolUse(Write|Edit)：阻擋對 .env / *.pem 的寫入（.env.example 除外）
input=$(cat)
fp=$(printf '%s' "$input" | node -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>{try{const j=JSON.parse(d);process.stdout.write((j.tool_input&&j.tool_input.file_path)||"")}catch(e){}})')
[ -z "$fp" ] && exit 0
base=$(basename "$fp")
case "$base" in
  .env.example) exit 0 ;;
  .env|.env.*|*.pem)
    echo "Blocked by hook: writing to $base is forbidden (secrets protection)" >&2
    exit 2 ;;
esac
exit 0
