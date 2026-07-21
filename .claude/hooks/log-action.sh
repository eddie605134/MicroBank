#!/bin/sh
# PostToolUse(*)：append 一行 JSON 到 .claude/logs/actions.jsonl
root="${CLAUDE_PROJECT_DIR:-$(pwd)}"
mkdir -p "$root/.claude/logs"
LOG_FILE="$root/.claude/logs/actions.jsonl" node -e '
let d="";
process.stdin.on("data",c=>d+=c).on("end",()=>{
  let j={};try{j=JSON.parse(d)}catch(e){}
  const ti=j.tool_input||{};
  const line=JSON.stringify({
    ts:new Date().toISOString(),
    tool:j.tool_name,
    file:ti.file_path,
    command:ti.command&&String(ti.command).slice(0,200),
    description:ti.description
  });
  require("fs").appendFileSync(process.env.LOG_FILE,line+"\n");
});'
exit 0
