import http from 'node:http';
import {readFileSync,statSync} from 'node:fs';
import {extname,resolve} from 'node:path';
const port=Number(process.env.VW_PORT||17825),origin='http://127.0.0.1:'+port;
const ASSETS={fetch:async req=>{
 const path=new URL(req.url).pathname;
 const file=resolve('site','.'+path+(path.endsWith('/')?'index.html':''));
 if(!file.startsWith(resolve('site')+'/')||file.includes('/_'))return new Response(null,{status:404});
 const mime={'.woff2':'font/woff2','.webp':'image/webp','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json','.xml':'application/rss+xml','.svg':'image/svg+xml','.pdf':'application/pdf'}[extname(file)];
 try{return new Response(readFileSync(file),{headers:{'Content-Type':mime,'Cache-Control':'no-store'}})}
 catch{return new Response(null,{status:404})}
}};
let time,worker;
http.createServer(async(req,res)=>{
 try{
 if(req.headers.host!=='127.0.0.1:'+port){res.writeHead(403);return res.end()}
 // Reproduce a lost connection during a public app navigation in the loopback preview only.
 if(req.url==="/es/library/?offline-check"){res.destroy();return}
 const mod=statSync('site/_worker.js').mtimeMs;
 if(time!==mod){worker=await import('./site/_worker.js?t='+mod);time=mod}
 const body=[];for await(const chunk of req)body.push(chunk);
 const request=new Request(origin+req.url,{method:req.method,headers:{...req.headers,'cf-connecting-ip':'loopback'},body:body.length?Buffer.concat(body):undefined});
 const out=await worker.handle(request,{ASSETS});
 res.writeHead(out.status,Object.fromEntries(out.headers));res.end(Buffer.from(await out.arrayBuffer()));
 }catch(e){console.error(e.message);res.writeHead(500);res.end()}
}).listen(port,'127.0.0.1',()=>console.log('Local archive review only',origin));
