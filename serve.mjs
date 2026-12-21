// Small dependency-free local static server. No user data is written by the server.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,dirname,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=dirname(fileURLToPath(import.meta.url));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
createServer(async(req,res)=>{try{const p=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!p.startsWith(root+sep)||!mime[extname(p)])throw Error();res.writeHead(200,{'Content-Type':mime[extname(p)],'X-Content-Type-Options':'nosniff'});res.end(await readFile(p));}catch{if(!res.headersSent)res.writeHead(404);res.end('Not found');}}).listen(Number(process.env.PORT||5180),'127.0.0.1',()=>console.log('Open http://localhost:5180'));
