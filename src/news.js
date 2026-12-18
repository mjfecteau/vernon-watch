// Public publisher feeds only. No account, user query, or article body is forwarded.
const publishers=[
 ['City of Mount Vernon','https://www.mountvernonny.gov/RSSFeed.aspx?CID=Police-8&ModID=1'],
 ['City of Mount Vernon','https://www.mountvernonny.gov/RSSFeed.aspx?CID=Press-Release-Media-Advisories-17&ModID=1'],
 ['U.S. Department of Justice','https://www.justice.gov/news/rss?type%5Bpress_release%5D=press_release&component%5B1981%5D=1981&organization=186051']
];
function newsText(s){
 return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&(?:amp|quot|apos|lt|gt|#39|#8217);/g,k=>({'&amp;':'&','&quot;':'"','&apos;':"'",'&lt;':'<','&gt;':'>','&#39;':"'",'&#8217;':'’'})[k]).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
}
function newsItems(xml,i,now){
 const result=[];
 for(const part of xml.split(/<item(?:\s[^>]*)?>/i).slice(1,101)){
  const item=part.split(/<\/item>/i)[0];
  const field=k=>newsText(item.match(new RegExp('<'+k+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+k+'>','i'))?.[1]||'');
  const title=field('title'),ts=Date.parse(field('pubDate'));
  if(!title||title.length>240||/[<>]/.test(title)||!Number.isFinite(ts)||ts>now||ts<now-120*86400000)continue;
  const match=title+' '+field('description').slice(0,1600);
  if(i===1&&!/\b(?:MVPD|police|officer|policing)\b/i.test(match))continue;
  if(i===2&&!/\b(?:Mount|Mt\.?) Vernon (?:[A-Za-z]+ ){0,2}Police\b/i.test(match))continue;
  try{
   const url=new URL(field('link'),publishers[i][1]);
   if(url.protocol!=='https:'||url.username||url.password||url.port||url.href.length>720)continue;
   if(i===2?url.hostname!=='www.justice.gov'||!url.pathname.startsWith('/usao-sdny/pr/'):
     !/^(?:www\.)?mountvernonny\.gov$/.test(url.hostname)||!/^\/(?:CivicAlerts\.aspx|(?:m\/)?newsflash\/|DocumentCenter\/View\/)/i.test(url.pathname))continue;
   url.hash='';
   result.push({url:url.href,date:new Date(ts).toISOString().slice(0,10),source:publishers[i][0],title});
  }catch{}
 }
 return result;
}
async function loadPublisher(i){
 const res=await fetch(publishers[i][1],{redirect:'error',headers:{Accept:'application/rss+xml, application/xml, text/xml'},signal:AbortSignal.timeout(3500)});
 if(!res.ok||!res.body||Number(res.headers.get('Content-Length'))>650000)throw Error();
 let size=0,xml='';const decoder=new TextDecoder();
 for await(const chunk of res.body){
  size+=chunk.byteLength;if(size>650000)throw Error();
  xml+=decoder.decode(chunk,{stream:true});
 }
 if(!/<rss\b/i.test(xml)||!/<\/channel>/i.test(xml))throw Error();
 return newsItems(xml+decoder.decode(),i,Date.now());
}
// A worker may serve many requests. Cache completed data only. Each refresh
// owns its fetches, so a cancelled request cannot strand another visitor.
let headlinesCache;
function usableNews(entry){
 return Array.isArray(entry?.items)&&Number.isFinite(entry.checked)&&Number.isFinite(entry.next)&&
  Number.isInteger(entry.available)&&entry.items.every(row=>row&&typeof row.title==='string'&&
   typeof row.url==='string'&&typeof row.date==='string'&&Number.isFinite(Date.parse(row.date)));
}
async function headlines(kv){
 const now=Date.now(),key='vernonwatch:publishers:v2',hour=3600000;
 let last=headlinesCache;
 if(!last||last.next<=now)try{
  const saved=await kv?.get(key,'json');
  if(usableNews(saved)&&(!last||saved.checked>last.checked))last=saved;
 }catch{}
 if(last?.next>now)return headlinesCache=last;
 const results=await Promise.allSettled(publishers.map((_,i)=>loadPublisher(i)));
 const good=results.filter(r=>r.status==='fulfilled');
 const all=good.flatMap(r=>r.value).concat((last?.items||[]).filter(a=>Date.parse(a.date)>now-120*86400000));
 const seen=new Set(editorial.map(r=>r.url)),items=[];
 for(const row of all.sort((a,b)=>b.date.localeCompare(a.date))){
  if(seen.has(row.url)||seen.has(row.title))continue;
  seen.add(row.url);seen.add(row.title);items.push(row);
 }
 // A temporary outage should not conceal the last successful refresh.
 const entry={next:now+(good.length===publishers.length?hour:hour/4),checked:now,available:good.length,
  lastSuccess:good.length?now:last?.lastSuccess||null,items:items.slice(0,12)};
 headlinesCache=entry;
 try{await kv?.put(key,JSON.stringify(entry),{expirationTtl:7*86400})}catch{}
 return entry;
}
async function newsEndpoint(request,env){
 let cache;
 try{cache=await headlines(env.LOOKUPS)}
 catch{
  cache={items:headlinesCache?.items||[],available:0,checked:Date.now(),lastSuccess:headlinesCache?.lastSuccess||null};
 }
 const {items,checked,available}=cache;
 return new Response(request.method==='HEAD'?null:JSON.stringify({items,checked,available,lastSuccess:cache.lastSuccess,sources:publishers.length}),{
  headers:{...SECURE,'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=120, s-maxage=300','X-Robots-Tag':'noindex'}});
}

