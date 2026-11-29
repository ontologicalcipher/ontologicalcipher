// Zero-dependency static server: MIME types, HEAD, Range (video), gzip, ETag/304, security headers, /api/health.
const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib');
const ROOT=__dirname,PORT=process.env.PORT||3000;
const TYPES={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json','.txt':'text/plain; charset=utf-8','.xml':'application/xml',
'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.ico':'image/x-icon','.svg':'image/svg+xml','.pdf':'application/pdf','.mp4':'video/mp4','.webm':'video/webm','.woff2':'font/woff2'};
const GZ=new Set(['.html','.css','.js','.json','.webmanifest','.txt','.xml','.svg']);
const PRIVATE=new Set(['server.js','package.json','package-lock.json','render.yaml','README.md']);
const SEC={'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'strict-origin-when-cross-origin','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Cross-Origin-Opener-Policy':'same-origin',
'Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"};
function serve(req,res,file,st,code){
  const ext=path.extname(file),h={...SEC,'Content-Type':TYPES[ext]||'application/octet-stream','Accept-Ranges':'bytes','Last-Modified':st.mtime.toUTCString()};
  if(req.headers['x-forwarded-proto']==='https')h['Strict-Transport-Security']='max-age=31536000';
  if(code===200){h['Cache-Control']=ext==='.html'||ext==='.json'?'no-cache':'public, max-age=86400';h.ETag=`W/"${st.size}-${Math.floor(st.mtimeMs)}"`;
    if(req.headers['if-none-match']===h.ETag){res.writeHead(304,h);return res.end();}}
  else h['Cache-Control']='no-cache';
  let start=0,end=st.size-1,status=code;
  const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'');
  if(m&&code===200&&(m[1]||m[2])){ if(m[1]){start=+m[1];end=m[2]?Math.min(+m[2],end):end;}else{start=Math.max(0,st.size-+m[2]);}
    if(start>end||start>=st.size){res.writeHead(416,{...h,'Content-Range':`bytes */${st.size}`});return res.end();}
    status=206;h['Content-Range']=`bytes ${start}-${end}/${st.size}`;}
  const gz=status===200&&GZ.has(ext)&&/\bgzip\b/.test(req.headers['accept-encoding']||'');
  if(GZ.has(ext))h.Vary='Accept-Encoding';
  if(gz)h['Content-Encoding']='gzip';else h['Content-Length']=end-start+1;
  res.writeHead(status,h);
  if(req.method==='HEAD')return res.end();
  const s=fs.createReadStream(file,{start,end});s.on('error',()=>res.destroy());
  gz?s.pipe(zlib.createGzip()).pipe(res):s.pipe(res);
}
http.createServer((req,res)=>{
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{...SEC,Allow:'GET, HEAD'});return res.end();}
  let p;try{p=decodeURIComponent(new URL(req.url,'http://x').pathname);}catch{res.writeHead(400,SEC);return res.end();}
  if(p.includes('\0')){res.writeHead(400,SEC);return res.end();}
  if(p==='/api/health'){const b='{"status":"ok"}';res.writeHead(200,{...SEC,'Content-Type':'application/json','Cache-Control':'no-store','Content-Length':b.length});return res.end(req.method==='HEAD'?undefined:b);}
  if(p.endsWith('/'))p+='index.html';
  const file=path.join(ROOT,path.normalize(p)),rel=path.relative(ROOT,file);
  const ok=!rel.startsWith('..')&&!PRIVATE.has(rel)&&!rel.split(path.sep).some(s=>s.startsWith('.'))&&TYPES[path.extname(file)];
  fs.stat(file,(e,st)=>{
    if(ok&&!e&&st.isFile())return serve(req,res,file,st,200);
    const nf=path.join(ROOT,'404.html');
    fs.stat(nf,(e2,s2)=>{if(e2){res.writeHead(404,{...SEC,'Content-Type':'text/plain'});return res.end('Not found');}serve(req,res,nf,s2,404);});
  });
}).on('clientError',(e,s)=>s.destroy()).listen(PORT,()=>console.log('Ontological Cipher on http://localhost:'+PORT));
