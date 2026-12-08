// Máy chủ tĩnh nhỏ cho kiểm thử bản web: phục vụ thư mục gốc tại http://127.0.0.1:5555
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), T = {".html":"text/html",".js":"text/javascript",".json":"application/json",".webmanifest":"application/manifest+json",".png":"image/png"};
http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/^\/+/, "") || "index.html");
  if(!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); }
  r.writeHead(200, {"content-type": T[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(r);
}).listen(5555, "127.0.0.1");
