import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {probeSources} from '../tools/source-probes.mjs'

const root = fileURLToPath(new URL('../',import.meta.url))
const status = (available=3,minutes=1) => Response.json({
  sources:3, available, checked:Date.now()-minutes*60000, items:[]
})

function healthy(url) {
  if (url.endsWith('headlines.json')) return status()
  if (url.endsWith('feed.xml')) {
    const lang = url.includes('/es/') ? 'es' : 'en'
    return new Response('<rss><channel><language>'+lang+'</language><item>News</item></channel></rss>')
  }
  if (url.includes('press_releases.json')) return Response.json({results:[{date:1300000000,title:'News',url:'https://www.justice.gov/'}]})
  if (/rss/i.test(url)) return new Response('<rss><channel></channel></rss>')
  return new Response('<html><title>Office</title></html>')
}

test('Probes sample only approved public sources without credentials or implicit redirects', async()=>{
  const requests = []
  const {checks} = await probeSources(root,{fetch:async(url,init)=>{
    requests.push({url,init})
    return healthy(url)
  }})
  assert.equal(checks.length,11)
  assert.ok(checks.every(c=>c.status==='pass'),JSON.stringify(checks))
  assert.equal(new Set(requests.map(r=>r.url)).size,11)
  for (const {url,init} of requests) {
    assert.match(url,/^https:\/\/(?:vernonwatch\.com|www\.mountvernonny\.gov|www\.justice\.gov|opengovernment\.ny\.gov)\//)
    assert.equal(init.redirect,'manual')
    assert.equal(init.method,'GET')
    assert.equal(init.credentials,'omit')
    assert.deepEqual(Object.keys(init.headers).sort(),['Accept','User-Agent'])
    assert.ok(init.signal instanceof AbortSignal)
  }
})

test('Unreviewed source URLs are neither fetched nor copied into diagnostics',async t=>{
  const original = fs.readFile
  t.mock.method(fs,'readFile',async (path,encoding)=>{
    const text = await original(path,encoding)
    return text.replace('https://www.mountvernonny.gov/RSSFeed.aspx?CID=Police-8&ModID=1','https://unreviewed.invalid/secret')
  })
  const seen = []
  const {checks} = await probeSources(root,{fetch:async url=>{
    seen.push(url)
    return healthy(url)
  }})
  assert.equal(checks.find(c=>c.name==='Publisher configuration').status,'fail')
  assert.doesNotMatch(JSON.stringify({seen,checks}),/secret|unreviewed|RSSFeed.aspx/)
})

test('Distinguishes blocked checks and redirects from missing pages, without returning external content',async()=>{
  const seen = []
  const {checks} = await probeSources(root,{fetch:async url=>{
    seen.push(url)
    if (url.includes('Internal-Affairs')) return new Response('private',{status:404})
    if (url.includes('Police-6')) return new Response('private',{status:403})
    if (url.includes('Law-23')) return Response.redirect('https://unreviewed.invalid/secret')
    if (url.includes('Executive-Leadership')) return new Response('<html><title>Just a moment...</title></html>')
    return healthy(url)
  }})
  const results = Object.fromEntries(checks.map(c=>[c.name,c.status]))
  assert.equal(results['Internal Affairs'],'fail')
  for (const key of ['Police complaint forms','City FOIL request','Police leadership']) assert.equal(results[key],'warn')
  assert.equal(seen.length,11)
  assert.doesNotMatch(JSON.stringify({seen,checks}),/private|unreviewed|secret/)
})

test('Publisher failures, stale cached availability and wrong-language feeds are visible even on HTTP 200',async()=>{
  const {checks} = await probeSources(root,{fetch:async url=>{
    if (url.endsWith('headlines.json')) return status(3,240)
    if (url.includes('/es/news/')) return healthy('https://vernonwatch.com/news/feed.xml')
    if (url.includes('Police-8')) return new Response('x'.repeat(650001))
    if (url.includes('www.justice.gov')) return Response.json({wrong:'schema'})
    return healthy(url)
  }})
  assert.equal(checks.find(c=>c.name==='Live news status').status,'warn')
  assert.deepEqual(checks.filter(c=>c.status==='fail').map(c=>c.name),['Spanish editorial feed','City police news','Justice releases'])
})

test('Transient failures retry once, respect throttling and time out without throwing',async()=>{
  const calls = new Map()
  const {checks} = await probeSources(root,{timeoutMs:100,fetch:async (url,{signal})=>{
    const count = (calls.get(url)||0)+1
    calls.set(url,count)
    if (url.endsWith('headlines.json')) return status(1)
    if (url.includes('Internal-Affairs')) return new Response(null,{status:429})
    if (url.includes('Law-23') && count===1) return new Response(null,{status:503})
    if (url.includes('Police-6')) {
      // Hold the event loop open while the abort timer runs.
      return new Promise((resolve,reject)=>{
        const id = setTimeout(()=>resolve(healthy(url)),700)
        signal.addEventListener('abort',()=>{clearTimeout(id);reject(signal.reason)},{once:true})
      })
    }
    return healthy(url)
  }})
  const find = name=>checks.find(c=>c.name===name)
  assert.equal(find('Live news status').status,'warn')
  assert.equal(find('City FOIL request').status,'pass')
  assert.match(find('Police complaint forms').detail,/Timed out/)
  assert.equal(find('Internal Affairs').status,'warn')
  assert.deepEqual([...calls.values()].sort(),[1,1,1,1,1,1,1,1,1,2,2])
})
