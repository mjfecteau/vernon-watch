import fs from 'node:fs/promises'
import {join} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'

// The source tree selects known URLs. Never execute it, follow links from a feed,
// forward a query, or use a redirect destination as an outbound request.
const city = 'https://www.mountvernonny.gov'
const doj = 'https://www.justice.gov'
const site = 'https://vernonwatch.com'
const publishers = [
  ['City police news', 'rss', city+'/RSSFeed.aspx?CID=Police-8&ModID=1'],
  ['City announcements', 'rss', city+'/RSSFeed.aspx?ModID=1&CID=All-newsflash.xml'],
  ['Justice releases', 'json', doj+'/api/v1/press_releases.json?pagesize=10&sort=date&direction=DESC&fields=title,url,date,body&parameters%5Btitle%5D=Mount%20Vernon']
]
const referencePages = [
  ['Police leadership', 'archie', city+'/525/Executive-Leadership-Organizational-Char'],
  ['Internal Affairs', 'guide', city+'/530/Internal-Affairs'],
  ['Police complaint forms', 'guide', city+'/FormCenter/Police-6'],
  ['City FOIL request', 'guide', city+'/FormCenter/Law-23/FOIL-Request-Online-Form-77'],
  ['State FOIL guide', 'guide', 'https://opengovernment.ny.gov/freedom-information-law']
]

function inspect(kind, text) {
  if (/cf-chl-|challenge-platform|<title>\s*(just a moment|access denied|attention required|request rejected)/i.test(text))
    return ['warn','Publisher challenge blocked verification']
  if (kind === 'html') {
    if (/<title>[^<]*(?:404|page not found|error page)/i.test(text)) return ['fail','Page reports a missing resource']
    return /<html\b/i.test(text) ? ['pass','HTML reachable'] : ['warn','Unexpected page format']
  }
  if (['rss','en','es'].includes(kind)) {
    if (!/<rss\b/i.test(text) || !/<\/channel>/i.test(text)) return ['fail','Expected an RSS channel']
    const count = (text.match(/<item\b/gi) || []).length
    if (kind !== 'rss' && (!count || !text.includes('<language>'+kind+'</language>')))
      return ['fail','Empty or incorrectly localized editorial feed']
    return ['pass',count+' RSS items']
  }
  let data
  try { data = JSON.parse(text) } catch { return ['fail','Invalid JSON response'] }
  if (kind === 'json') {
    const rows = data?.results
    if (!Array.isArray(rows) || rows.some(r=>!r?.title || !r.url || !Number.isFinite(Number(r.date))))
      return ['fail','Justice API response no longer matches the news reader']
    return ['pass',rows.length+' public releases']
  }
  const {available,sources,checked,items} = data || {}
  if (!Number.isInteger(available) || sources !== publishers.length || available < 0 || available > sources ||
      !Number.isFinite(checked) || !Array.isArray(items)) return ['fail','Invalid live news status']
  const age = Math.round((Date.now()-checked)/60000)
  const detail = available+'/'+sources+' publishers reached at last refresh, '+age+' minutes ago'
  return [available < sources || age > 120 || age < -5 ? 'warn' : 'pass',detail]
}

async function probe([name,kind,url], request, timeoutMs) {
  const result = (status,detail) => ({name,status,detail})
  const html = kind === 'html'
  const headers = {
    'User-Agent':'VernonWatch/1.0 (+https://vernonwatch.com)',
    Accept:html ? 'text/html' : 'application/rss+xml, application/xml, text/xml, application/json'
  }
  for (let attempt=0; attempt<2; attempt++) {
    if (attempt) await delay(250)
    const signal = AbortSignal.timeout(timeoutMs)
    let response
    try {
      response = await request(url, {headers, signal, method:'GET', redirect:'manual',credentials:'omit'})
      const code = response.status
      if (!attempt && [408,500,502,503,504].includes(code) && !response.headers.has('retry-after')) continue
      if (code >= 300 && code < 400) return result('warn','Redirect not followed. Review the configured URL')
      if ([401,403,429,451].includes(code)) return result('warn','Publisher restricted the check (HTTP '+code+')')
      if ([404,410].includes(code)) return result('fail','Missing source (HTTP '+code+')')
      if (!response.ok) return result('warn','Source unavailable (HTTP '+code+')')
      const limit = html ? 32768 : 650000
      if (!html && Number(response.headers.get('content-length')) > limit) return result('fail','Feed exceeds the worker size limit')
      if (!response.body) return result('fail','Missing response body')
      const chunks = []
      let size = 0
      for await (const chunk of response.body) {
        chunks.push(chunk.subarray(0,limit-size))
        size += chunk.length
        if (html && size >= limit) break
        if (size > limit) return result('fail','Feed exceeds the worker size limit')
      }
      return result(...inspect(kind,Buffer.concat(chunks).toString('utf8')))
    } catch {
      if (attempt) return result('warn',signal.aborted ? 'Timed out on retry' : 'Network or TLS error on retry')
    } finally {
      if (response?.body && !response.bodyUsed) await response.body.cancel().catch(()=>{})
    }
  }
}

export async function probeSources(root, {fetch:request = globalThis.fetch, timeoutMs = 6000} = {}) {
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 10000) throw new RangeError('Expected timeoutMs from 1 to 10000')
  const sources = {news:'',archie:'',guide:''}
  for (const key of ['news','archie','guide']) {
    try {
      const file = join(root,'src',key+'.js')
      const meta = await fs.lstat(file)
      if (!meta.isFile() || meta.size > 1048576 || !(await fs.lstat(join(root,'src'))).isDirectory()) continue
      sources[key] = await fs.readFile(file,'utf8')
    }
    catch { sources[key] = '' }
  }
  const checks = []
  const plan = [
    ['Live news status','status',site+'/news/headlines.json'],
    ['English editorial feed','en',site+'/news/feed.xml'],
    ['Spanish editorial feed','es',site+'/es/news/feed.xml']
  ]
  const block = sources.news.match(/\bconst\s+publishers\s*=\s*\[([\s\S]*?)\]\s*;/)?.[1] || ''
  const urls = Array.from(block.matchAll(/\[\s*['"][^'"]+['"]\s*,\s*['"]([^'"]+)['"]\s*\]/g), m=>m[1])
  if (urls.length !== publishers.length || publishers.some(([, ,url],i)=>url!==urls[i])) {
    checks.push({name:'Publisher configuration',status:'fail',detail:'Review changed or missing publisher URLs in src/news.js before fetching'})
  } else {
    plan.push(...publishers)
  }
  for (const [name,key,url] of referencePages) {
    if (sources[key].includes("'"+url+"'") || sources[key].includes('"'+url+'"')) plan.push([name,'html',url])
    else checks.push({name,status:'warn',detail:'Review the reference in src/'+key+'.js before fetching'})
  }
  // At most three simultaneous requests and one retry per endpoint.
  for (let i=0; i<plan.length; i+=3)
    checks.push(...await Promise.all(plan.slice(i,i+3).map(row=>probe(row,request,timeoutMs))))
  return {checks}
}
