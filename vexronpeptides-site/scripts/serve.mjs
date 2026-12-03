import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const base=path.resolve('dist');
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.pdf':'application/pdf','.mp4':'video/mp4'};
const server=http.createServer((req,res)=>{let p=path.resolve(base,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!p.startsWith(base+path.sep)&&p!==base){res.writeHead(403).end();return;}if(fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,'index.html');if(!fs.existsSync(p)){res.writeHead(404,{'Content-Type':'text/html'}).end(fs.readFileSync(path.join(base,'404.html')));return;}res.writeHead(200,{'Content-Type':types[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(res);});
const initialPort=Number(process.env.PORT ?? 4173);
if(!Number.isInteger(initialPort)||initialPort<1||initialPort>65535){
  console.error('PORT must be an integer between 1 and 65535.');
  process.exit(1);
}
let port=initialPort;
server.on('error',error=>{
  if(error.code==='EADDRINUSE'&&port<Math.min(initialPort+20,65535)){
    console.log(`Port ${port} is in use; trying ${port+1}…`);
    port++;
    server.listen(port,'127.0.0.1');
    return;
  }
  console.error(`Unable to start local preview on port ${port}: ${error.message}`);
  process.exit(1);
});
server.on('listening',()=>console.log(`Local: http://127.0.0.1:${server.address().port}`));
server.listen(port,'127.0.0.1');

