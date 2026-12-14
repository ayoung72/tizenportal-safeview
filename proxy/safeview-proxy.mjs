import http from 'node:http';
import dns from 'node:dns/promises';
import net from 'node:net';

const PORT=8765;
function parseURL(raw,base){
  if(raw===undefined||raw===null||String(raw).trim()==='')throw Error('Missing destination URL');
  let value=String(raw).trim().replace(/&amp;/gi,'&');
  if(/^https?%3a/i.test(value)){try{value=decodeURIComponent(value)}catch{}}
  try{return new URL(value,base)}catch{}
  for(let i=0;i<2;i++){
    try{value=decodeURIComponent(value)}catch{break}
    try{return new URL(value,base)}catch{}
  }
  throw Error('Invalid URL. The search or redirect supplied an address SafeView could not parse.');
}
function publicIP(value){
  if(net.isIPv4(value)){const p=value.split('.').map(Number);return !(p[0]===10||p[0]===127||p[0]===0||p[0]===169&&p[1]===254||p[0]===172&&p[1]>=16&&p[1]<=31||p[0]===192&&p[1]===168||p[0]>=224)}
  if(net.isIPv6(value)){const x=value.toLowerCase();return !(x==='::1'||x==='::'||x.startsWith('fc')||x.startsWith('fd')||x.startsWith('fe80:')||x.startsWith('::ffff:'))}
  return false;
}
async function validate(raw){
  const u=parseURL(raw);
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
  const resolved=parseURL(value,base);
  if(resolved.origin===origin&&resolved.pathname==='/p')return resolved.href;
  return origin+'/p?u='+encodeURIComponent(resolved.href);
}
function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function rewrite(html,base,origin){
  html=html.replace(/<base\b[^>]*>/ig,'');
  html=html.replace(/<meta\b[^>]*http-equiv\s*=\s*(['"]?)content-security-policy\1[^>]*>/ig,'');
  html=html.replace(/\s+target\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/ig,'');
  html=html.replace(/\b(href|src|action|formaction|poster|data)\s*=\s*("([^"]*)"|'([^']*)')/ig,(all,key,quoted,dq,sq)=>`${key}="${proxify(dq??sq,base,origin).replace(/&/g,'&amp;').replace(/"/g,'&quot;')}"`);
  const remoteCursor=`<style id="safeview-cursor-style">#safeview-tv-cursor{position:fixed;left:50vw;top:50vh;width:26px;height:26px;border:3px solid #fff;border-radius:50%;box-shadow:0 0 0 2px #101820,0 1px 7px #000;background:rgba(44,137,255,.42);z-index:2147483647;pointer-events:none;transform:translate(-50%,-50%)}#safeview-tv-cursor:after{content:'';position:absolute;inset:6px;border-radius:50%;background:#fff}</style><div id="safeview-tv-cursor" aria-hidden="true"></div><script>(function(){
var c=document.getElementById('safeview-tv-cursor'),x=innerWidth/2,y=innerHeight/2,gestureUntil=0;
function proxyUrl(raw){try{var u=new URL(raw,location.href);if(!/^https?:$/.test(u.protocol))return null;if(u.origin===location.origin&&u.pathname==='/p')return u.href;return location.origin+'/p?u='+encodeURIComponent(u.href)}catch(_){return null}}
function clamp(){x=Math.max(3,Math.min(innerWidth-3,x));y=Math.max(3,Math.min(innerHeight-3,y));c.style.left=x+'px';c.style.top=y+'px';var e=document.elementFromPoint(x,y);if(e&&e!==c)e.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:x,clientY:y,view:window}))}
function send(action){try{parent.postMessage({safeview:true,action:action},'*')}catch(_){}}
window.addEventListener('message',function(e){if(!e.data||e.data.safeview!==true)return;if(e.data.action==='cursor-move'){x=Number(e.data.x)||0;y=Number(e.data.y)||0;clamp()}else if(e.data.action==='cursor-click'){x=Number(e.data.x)||x;y=Number(e.data.y)||y;gestureUntil=Date.now()+1200;clamp();var t=document.elementFromPoint(x,y);if(t&&t!==c){var f=t.closest&&t.closest('a[href],button,input,select,textarea,label,[role=button],[onclick]');f=f||t;if(f.focus)f.focus();if(f.click)f.click();else f.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,clientX:x,clientY:y,view:window}))}}});
window.open=function(url){if(url&&Date.now()<gestureUntil){var p=proxyUrl(url);if(p){location.assign(p);return window}}return null};
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;var p=proxyUrl(a.href);if(p&&p!==a.href)a.href=p},true);
document.addEventListener('keydown',function(e){if(e.isTrusted)gestureUntil=Date.now()+1200;var k=e.key||'',code=e.keyCode||e.which,step=e.shiftKey?65:34;if(k==='ArrowLeft'||k==='Left'||code===37)x-=step;else if(k==='ArrowRight'||k==='Right'||code===39)x+=step;else if(k==='ArrowUp'||k==='Up'||code===38)y-=step;else if(k==='ArrowDown'||k==='Down'||code===40)y+=step;else if(k==='Enter'||k==='OK'||code===13||code===23){var t=document.elementFromPoint(x,y);if(t&&t!==c){var f=t.closest&&t.closest('a[href],button,input,select,textarea,label,[role=button],[onclick]');f=f||t;if(f.focus)f.focus();if(f.click)f.click();else f.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,clientX:x,clientY:y,view:window}))}e.preventDefault();e.stopImmediatePropagation();return}else if(k==='Back'||k==='Escape'||code===10009){send('back');e.preventDefault();e.stopImmediatePropagation();return}else return;e.preventDefault();e.stopImmediatePropagation();clamp()},true);
document.addEventListener('click',function(e){if(e.isTrusted)gestureUntil=Date.now()+1200},true);document.addEventListener('mousemove',function(e){if(!e.isTrusted)return;x=e.clientX;y=e.clientY;clamp()},true);window.addEventListener('resize',clamp);clamp()})();</script>`;
  if(/<\/body\s*>/i.test(html))html=html.replace(/<\/body\s*>/i,remoteCursor+'</body>');else html+=remoteCursor;
  return html;
}
const server=http.createServer(async(req,res)=>{
  const origin=`http://${req.headers.host||'192.168.20.9:'+PORT}`;
  const cors={'access-control-allow-origin':'*','access-control-allow-methods':'GET, POST, OPTIONS','access-control-allow-headers':'Content-Type, Accept','access-control-allow-private-network':'true'};
  if(req.method==='OPTIONS'){res.writeHead(204,cors);return res.end()}
  if(req.url==='/'||req.url.startsWith('/health')){res.writeHead(200,{...cors,'content-type':'text/plain; charset=utf-8','cache-control':'no-store'});return res.end('SafeView Proxy is running. TV proxy address: '+origin)}
  if(!['GET','POST'].includes(req.method)||!req.url.startsWith('/p?')){res.writeHead(404);return res.end('Not found')}
  let requestedUrl='';
  try{
    const incoming=new URL(req.url,origin),u=incoming.searchParams.get('u');
    requestedUrl=await validate(u);
    const targetUrl=new URL(requestedUrl);
    for(const [k,v] of incoming.searchParams)if(k!=='u')targetUrl.searchParams.append(k,v);
    let target=targetUrl.href,response,method=req.method,requestBody;
    if(method==='POST'){const chunks=[];let length=0;for await(const chunk of req){length+=chunk.length;if(length>2_000_000)throw Error('Form body is too large');chunks.push(chunk)}requestBody=Buffer.concat(chunks)}
    for(let i=0;i<20;i++){
      const headers={'user-agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36','accept':req.headers.accept||'*/*'};
      if(method==='POST'&&req.headers['content-type'])headers['content-type']=req.headers['content-type'];
      response=await fetch(target,{method,body:method==='POST'?requestBody:undefined,redirect:'manual',headers});
      if(response.status>=300&&response.status<400&&response.headers.get('location')){target=await validate(parseURL(response.headers.get('location'),target).href);if([301,302,303].includes(response.status)){method='GET';requestBody=undefined}continue}
      break;
    }
    if(response&&response.status>=300&&response.status<400&&response.headers.get('location'))throw Error('Redirect chain exceeded the 20-hop safety limit');
    let body=Buffer.from(await response.arrayBuffer());
    const type=(response.headers.get('content-type')||'application/octet-stream').toLowerCase();
    if(type.includes('text/html'))body=Buffer.from(rewrite(body.toString('utf8'),target,origin));
    else if(type.includes('text/css'))body=Buffer.from(body.toString('utf8').replace(/url\((['"]?)(.*?)\1\)/ig,(m,q,v)=>`url(${q}${proxify(v,target,origin)}${q})`));
    res.writeHead(response.status,{...cors,'content-type':type, 'content-length':body.length, 'x-content-type-options':'nosniff', 'cache-control':'no-store' });res.end(body);
  }catch(e){
    const page='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SafeView could not load this page</title><style>body{margin:0;background:#101724;color:#f5f7fb;font:24px Arial,sans-serif;padding:8vh 8vw}h1{font-size:36px}p{color:#c8d2e2;line-height:1.5}button{font-size:24px;padding:18px 28px;border-radius:10px;background:#263650;color:white;border:2px solid #769bd3}</style></head><body><h1>Could not open this page</h1><p>'+escapeHtml(e.message)+'</p><p>Same-window redirects are supported. Check the PC proxy connection or return to your recent sites.</p><button onclick="parent.postMessage({safeview:true,action:\'home\'},\'*\')">Home</button></body></html>';
    const body=Buffer.from(rewrite(page,requestedUrl||origin+'/',origin));
    res.writeHead(502,{...cors,'content-type':'text/html; charset=utf-8','content-length':body.length,'cache-control':'no-store'});res.end(body)
  }
});
server.listen(PORT,'0.0.0.0',()=>console.log(`SafeView Proxy listening on http://192.168.20.9:${PORT}`));

