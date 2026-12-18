const http=require('http');
const rooms=new Map();
const H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
function room(c){if(!rooms.has(c))rooms.set(c,{clients:new Map(),t:Date.now()});return rooms.get(c)}
setInterval(()=>{for(const[k,r]of rooms)if(!r.clients.size&&Date.now()-r.t>3600e3)rooms.delete(k)},600e3).unref();
process.on('uncaughtException',e=>console.log('ERR',e));
http.createServer((q,s)=>{
 const u=new URL(q.url,'http://x');
 if(q.method==='OPTIONS'){s.writeHead(204,H);return s.end()}
 const code=(u.searchParams.get('r')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8),me=(u.searchParams.get('me')||'').slice(0,20);
 if(u.pathname==='/events'&&code&&me){
  const r=room(code);if(r.clients.size>=2&&!r.clients.has(me)){s.writeHead(409,H);return s.end('full')}
  s.writeHead(200,{...H,'Content-Type':'text/event-stream','Cache-Control':'no-cache',Connection:'keep-alive'});
  s.write(':ok\n\n');r.clients.set(me,s);r.t=Date.now();
  for(const[id,c]of r.clients)if(id!==me){c.write('data:'+JSON.stringify({t:'peer',on:1})+'\n\n');s.write('data:'+JSON.stringify({t:'peer',on:1})+'\n\n')}
  const ka=setInterval(()=>s.write(':k\n\n'),20000);
  q.on('close',()=>{clearInterval(ka);if(r.clients.get(me)===s)r.clients.delete(me);for(const c of r.clients.values())c.write('data:'+JSON.stringify({t:'peer',on:0})+'\n\n')});return}
 if(u.pathname==='/msg'&&q.method==='POST'&&code&&me){let b='';q.on('data',d=>{b+=d;if(b.length>8000)q.destroy()});q.on('end',()=>{
  const r=rooms.get(code);if(r)for(const[id,c]of r.clients)if(id!==me)c.write('data:'+b+'\n\n');s.writeHead(204,H);s.end()});return}
 s.writeHead(200,{...H,'Content-Type':'text/plain'});s.end('Golden Ace Golf relay');
}).listen(Number(process.env.PORT)||8787,'0.0.0.0',()=>console.log('relay listening'));
