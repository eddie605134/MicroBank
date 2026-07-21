#!/bin/sh
# PostToolUse(Write|Edit)：對 *.ts 跑 prettier + 最近 tsconfig 的 tsc --noEmit（僅回報，不阻擋）
input=$(cat)
fp=$(printf '%s' "$input" | node -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>{try{const j=JSON.parse(d);process.stdout.write((j.tool_input&&j.tool_input.file_path)||"")}catch(e){}})')
case "$fp" in
  *.ts) ;;
  *) exit 0 ;;
esac
[ -f "$fp" ] || exit 0
root="${CLAUDE_PROJECT_DIR:-$(pwd)}"
if [ -f "$root/node_modules/.bin/prettier" ]; then
  "$root/node_modules/.bin/prettier" --log-level warn --write "$fp" 2>&1
fi
dir=$(dirname "$fp")
while [ "$dir" != "/" ] && [ "$dir" != "." ]; do
  if [ -f "$dir/tsconfig.json" ]; then
    if [ -f "$root/node_modules/.bin/tsc" ]; then
      out=$("$root/node_modules/.bin/tsc" --noEmit -p "$dir/tsconfig.json" 2>&1) || echo "tsc --noEmit failed for $dir: $out"
    fi
    break
  fi
  [ "$dir" = "$root" ] && break
  dir=$(dirname "$dir")
done
exit 0
