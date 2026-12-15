#!/bin/sh
# Base/app boundary check for plant-midi app (AGENTS.md "絶対ルール"). nodebase is embedded as a pinned package; nothing of it is copied or patched here.
cd "$(dirname "$0")/.." || exit 1
fail=0
# 1) nodebase is pinned to an exact commit (no range, no branch) in package.json and in the lockfile
pin=$(node -e 'const d=require("./package.json").dependencies||{};console.log(d.nodebase||"")')
case "$pin" in *"#"[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]*) ;; *) echo "NG: nodebase must be pinned to a commit (got: $pin)"; fail=1 ;; esac
sha=${pin##*#}
if [ -f package-lock.json ] && ! grep -q "nodebase.*$sha" package-lock.json; then echo "NG: package-lock.json does not resolve nodebase to the pinned commit $sha"; fail=1; fi
# 2) no copy of base packages in this repo, and no relative import of a base package (use the package name nodebase/...)
for d in core ui ui-model std app-kit; do [ -e "packages/$d" ] && { echo "NG: packages/$d is a copy of a base package"; fail=1; }; done
hits=$(grep -rnE "from ['\"](\.\./)+(nodebase|packages/(core|ui|ui-model|std|app-kit|output|lighting|gdtf|patch|actuator|analysis|testlab)(/|['\"]))" packages apps tools --include='*.ts' --include='*.tsx' 2>/dev/null)
[ -n "$hits" ] && { echo "$hits"; echo "NG: relative import of nodebase; import from 'nodebase/packages/...'"; fail=1; }
# 3) no app name inside the shared plugin code that is meant to stay app-neutral: only this app's own packages may say 'plantmidi'; the base is not edited here
# (the base's own neutrality is checked by running its script against the installed copy)
if [ -f node_modules/nodebase/tools/check-base-neutral.sh ]; then sh node_modules/nodebase/tools/check-base-neutral.sh || fail=1; else echo "NOTE: nodebase not installed; run npm install"; fi
# 4) UI: use the base's Controls (ActionButton / ToggleButton / ChoiceButton), no bare <button> in our packages
b=$(grep -rn "<button" packages apps --include='*.tsx' 2>/dev/null)
[ -n "$b" ] && { echo "$b"; echo "NG: bare <button>; use nodebase/packages/ui/src/Controls"; fail=1; }
# 5) Shared packages (candidates to move into nodebase) stay app-neutral: no import of plantmidi / apps, and no app words. Dependency goes one way: plantmidi -> shared.
for d in assistant-chat vision-points; do
  h=$(grep -rnE "from ['\"][^'\"]*(plantmidi|apps/)" packages/$d 2>/dev/null)
  [ -n "$h" ] && { echo "$h"; echo "NG: packages/$d imports app code"; fail=1; }
  w=$(grep -rniE "plantmidi|plant|MIDI board" packages/$d --include='*.ts' --include='*.json' 2>/dev/null)
  [ -n "$w" ] && { echo "$w"; echo "NG: packages/$d contains app words (plantmidi / plant / MIDI board)"; fail=1; }
done
[ $fail = 0 ] && echo "OK: boundary respected (nodebase pinned $sha, no copies)"
exit $fail
