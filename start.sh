#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
[[ "$PORT" =~ ^[0-9]+$ ]] || { echo "PORT must be a number, got: $PORT" >&2; exit 1; }

run() { /usr/bin/time -p "$@"; }
run mkdir -p "$PROJECT_DIR/dist"

if [[ -f "$PROJECT_DIR/package.json" ]]; then
  if ! command -v npm >/dev/null 2>&1; then
    echo 'npm is required to build this project.' >&2
    exit 1
  fi
  if [[ -f "$PROJECT_DIR/package-lock.json" ]]; then
    run npm ci --no-audit --no-fund
  elif [[ -f "$PROJECT_DIR/yarn.lock" ]] && command -v yarn >/dev/null 2>&1; then
    run yarn install --non-interactive
  elif [[ -f "$PROJECT_DIR/pnpm-lock.yaml" ]] && command -v pnpm >/dev/null 2>&1; then
    run pnpm install --frozen-lockfile
  else
    run npm install --no-audit --no-fund
  fi
  if run node -e "const p=require('./package.json');process.exit(p.scripts&&p.scripts.build?0:1)"; then
    run npm run build
  else
    echo 'package.json must define a build script that writes a static site to dist/.' >&2
    exit 1
  fi
elif [[ -f "$PROJECT_DIR/index.html" ]]; then
  # Plain static projects are copied into the deployment directory without copying
  # generated output, repository metadata, or local dependencies into themselves.
  run bash -c 'tar -C "$1" --exclude=./dist --exclude=./node_modules --exclude=./.git --exclude=./.omgithub --exclude=./.agents -cf - . | tar -C "$1/dist" -xf -' _ "$PROJECT_DIR"
elif [[ ! -f "$PROJECT_DIR/dist/index.html" ]]; then
  # Keep an empty checkout bootable and diagnosable. A real project entrypoint
  # replaces this notice automatically as soon as source or build output exists.
  run tee "$PROJECT_DIR/dist/index.html" >/dev/null <<'HTML'
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#101b2c">
  <title>PlayGround — project is ready</title>
  <style>
    * { box-sizing: border-box }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px; color: #f4f7ff; background: radial-gradient(ellipse at 50% 20%, #294d63, #101b2c 65%); font: 16px/1.6 system-ui, sans-serif }
    main { width: min(680px, 100%); padding: clamp(24px, 6vw, 52px); border: 1px solid #ffffff24; border-radius: 24px; background: #101b2cdd; box-shadow: 0 24px 80px #0006 }
    .tag { color: #91e4bc; font-size: 12px; font-weight: 800; letter-spacing: .16em; text-transform: uppercase }
    h1 { margin: 12px 0; font-size: clamp(32px, 7vw, 54px); line-height: 1.05 }
    p { color: #c4d1df }
    code { color: #b8d7ff }
  </style>
</head>
<body><main><div class="tag">PlayGround</div><h1>Project is ready to run</h1><p>The checkout has no game source or generated <code>index.html</code> yet. Add the project files and this startup script will build and serve them from <code>dist/</code>.</p></main></body>
</html>
HTML
fi

if [[ ! -f "$PROJECT_DIR/dist/index.html" ]]; then
  echo "Build did not produce $PROJECT_DIR/dist/index.html" >&2
  exit 1
fi

WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
run mkdir -p "$WEB_DIR"
run node -e 'const fs=require("node:fs");const path=require("node:path");const out=path.resolve(process.argv[1]);fs.writeFileSync(path.join(process.argv[2],"deployment-output.json"),JSON.stringify({project:process.argv[3],directory:out},null,2)+"\n")' "$PROJECT_DIR/dist" "$WEB_DIR" "$PROJECT_DIR"

# Serve the built static directory in the foreground. This small server supports
# deep links and sets correct content types without adding runtime dependencies.
exec /usr/bin/time -p node -e '
const http=require("node:http"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve(process.argv[1]),port=Number(process.env.PORT||3000);
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json; charset=utf-8",".svg":"image/svg+xml",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".webp":"image/webp",".glb":"model/gltf-binary",".wasm":"application/wasm"};
http.createServer((req,res)=>{let pathname;try{pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname)}catch{res.writeHead(400).end("Bad request");return}
let file=path.resolve(root,"."+pathname);if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403).end("Forbidden");return}
try{if(fs.statSync(file).isDirectory())file=path.join(file,"index.html")}catch{file=path.join(root,"index.html")}
fs.readFile(file,(err,data)=>{if(err){res.writeHead(404,{"Content-Type":"text/plain; charset=utf-8"}).end("Not found");return}res.writeHead(200,{"Content-Type":types[path.extname(file).toLowerCase()]||"application/octet-stream","Cache-Control":"no-cache"});res.end(data)})
}).listen(port,"0.0.0.0",()=>console.log(`Serving ${root} on http://0.0.0.0:${port}`));
' "$PROJECT_DIR/dist"
