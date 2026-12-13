import http from 'node:http';
import dns from 'node:dns/promises';
import net from 'node:net';

const PORT=8765;
function publicIP(value){
  if(net.isIPv4(value)){const p=value.split('.').map(Number);return !(p[0]===10||p[0]===127||p[0]===0||p[0]===169&&p[1]===254||p[0]===172&&p[1]>=16&&p[1]<=31||p[0]===192&&p[1]===168||p[0]>=224)}
  if(net.isIPv6(value)){const x=value.toLowerCase();return !(x==='::1'||x==='::'||x.startsWith('fc')||x.startsWith('fd')||x.startsWith('fe80:')||x.startsWith('::ffff:'))}
  return false;
}
async function validate(raw){
  const u=new URL(raw);
  if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw Error('Only public HTTP and HTTPS pages are allowed');
  const host=u.hostname.replace(/^\[|\]$/g,'');
  if(host==='localhost')throw Error('Local addresses are blocked');
  const addresses=net.isIP(host)?[{address:host}]:await dns.lookup(host,{all:true});
  if(!addresses.length||addresses.some(a=>!publicIP(a.address)))throw Error('Private and local network addresses are blocked');
  return u.href;
}
function proxify(value,base,origin){
  value=(value||'').trim();
  if(!value||/^(#|data:|javascript:|mailto:|tel:|blob:)/i.test(value))return value;
  return origin+'/p?u='+encodeURIComponent(new URL(value,base).href);
}
function rewrite(html,base,origin){
  html=html.replace(/<base\b[^>]*>/ig,'');
  html=html.replace(/\s+target\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/ig,'');
  html=html.replace(/\b(href|src|action|formaction|poster|data)\s*=\s*("([^"]*)"|'([^']*)')/ig,(all,key,quoted,dq,sq)=>`${key}="${proxify(dq??sq,base,origin).replace(/&/g,'&amp;').replace(/"/g,'&quot;')}"`);
  html=html.replace(/\bwindow\.open\s*\(/g,'(function(){return null})(');
  return html;
}
const server=http.createServer(async(req,res)=>{
  const origin=`http://${req.headers.host||'192.168.20.9:'+PORT}`;
  if(req.url==='/'||req.url.startsWith('/health')){res.writeHead(200,{'content-type':'text/plain; charset=utf-8'});return res.end('SafeView Proxy is running. TV proxy address: '+origin)}
  if(req.method!=='GET'||!req.url.startsWith('/p?')){res.writeHead(404);return res.end('Not found')}
  try{
    const u=new URL(req.url,origin).searchParams.get('u');
    let target=await validate(u), response;
    for(let i=0;i<6;i++){
      response=await fetch(target,{redirect:'manual',headers:{'user-agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36','accept':req.headers.accept||'*/*'}});
      if(response.status>=300&&response.status<400&&response.headers.get('location')){target=await validate(new URL(response.headers.get('location'),target).href);continue}
      break;
    }
    let body=Buffer.from(await response.arrayBuffer());
    const type=(response.headers.get('content-type')||'application/octet-stream').toLowerCase();
    if(type.includes('text/html'))body=Buffer.from(rewrite(body.toString('utf8'),target,origin));
    else if(type.includes('text/css'))body=Buffer.from(body.toString('utf8').replace(/url\((['"]?)(.*?)\1\)/ig,(m,q,v)=>`url(${q}${proxify(v,target,origin)}${q})`));
    res.writeHead(response.status,{ 'content-type':type, 'content-length':body.length, 'x-content-type-options':'nosniff', 'cache-control':'no-store' });res.end(body);
  }catch(e){res.writeHead(502,{'content-type':'text/plain; charset=utf-8'});res.end('SafeView Proxy could not load page: '+e.message)}
});
server.listen(PORT,'0.0.0.0',()=>console.log(`SafeView Proxy listening on http://192.168.20.9:${PORT}`));

