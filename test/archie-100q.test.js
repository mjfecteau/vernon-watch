import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {handle} from '../site/_worker.js';

const siteDir=resolve('site');
const assets={
 async fetch(req){
  const p=join(siteDir,new URL(req.url).pathname.replace(/^\/+/,''));
  if(!existsSync(p)||statSync(p).isDirectory())return new Response('Not found',{status:404});
  return new Response(readFileSync(p),{status:200,headers:{'Content-Type':p.endsWith('.json')?'application/json':'text/plain'}});
 }
};

async function ask(messages,es=false,envOverrides={}){
 const list=Array.isArray(messages)?messages:[{role:'user',content:messages}];
 const req=new Request('https://vernonwatch.com'+(es?'/records-ai/es/chat/completions':'/records-ai/chat/completions'),{
  method:'POST',
  headers:{Origin:'https://vernonwatch.com','Sec-Fetch-Site':'same-origin','Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},
  body:JSON.stringify({messages:list,stream:false})
 });
 const r=await handle(req,{ASSETS:assets,...envOverrides});
 const body=await r.json();
 return {r,text:body.choices?.[0]?.message?.content||''};
}

const benchmark=[
 ['How do I find out if the Mount Vernon officer who stopped me has any complaints?',/Name index.*Complaint Library/is],
 ['Which MVPD officers have the most complaints against them?',/Mario Stewart/],
 ['How do I file a complaint against a Mount Vernon police officer?',/Police Form Center.*914-665-2599/is],
 ['I only got the badge number. Can you tell me who the officer was?',/badge.*Complaint Library.*Name index/is],
 ['How do I get the bodycam video from my traffic stop?',/Freedom of Information Law \(FOIL\).*body-worn camera/is],
 ['How many complaints against this officer were actually upheld?',/can’t verify|library/i],
 ['Can I report an officer without giving my name?',/anonymously/i],
 ['What did the Justice Department find when it investigated Mount Vernon police?',/December 12, 2024.*excessive force.*strip/is],
 ['How do I get a copy of my police report?',/Support Services|FOIL/i],
 ['How do I find out what happened to the complaint I filed?',/914-665-2599.*\/guide\/#status/is],
 ['What’s the most recent complaint against this officer?',/Which officer.*(?:last name|full name)/is],
 ['I only know the officer’s last name was Lee. Can you help me narrow it down?',/Avion Lee.*Michael Lee/is],
 ['Who’s listed under badge 2183 in case CC-2026-023A?',/Edwin Jimenez/i],
 ['Can you find an officer if I’m not sure how to spell the name?',/close spellings.*Name index/is],
 ['I know the date and the street where it happened. Can you find the case?',/Page text.*Complaint Library/is],
 ['I lost my complaint number. Is there another way to look it up?',/Complaint Library.*914-665-2599/is],
 ['Was this officer the one being investigated or just a witness?',/Name index.*separate/is],
 ['Have the same two officers been named together in other complaints?',/both officers.*Name index/is],
 ['Why are there three PDFs for one case?',/one complaint.*Complaint Library/is],
 ['If an officer’s name doesn’t come up, does that mean nobody’s ever complained about them?',/No.*missing results never mean zero complaints/is],
 ['If I tell you what happened here, does that count as filing a complaint?',/No.*does not file an official complaint/is],
 ['Where’s the city’s online police complaint form?',/MV-IA-1/i],
 ['Can I file a complaint if the officer refused to give me a name or badge number?',/Yes.*still file.*without a name/is],
 ['Can I report something I saw an officer do to someone else?',/Yes.*witness/is],
 ['How long do I have to file a complaint?',/filing right away|as soon as possible.*914-665-2599/is],
 ['Can you help me put what happened in writing?',/Date, time and exact location.*Police Form Center/is],
 ['How do I add a video or a witness statement to a complaint I already filed?',/914-665-2599.*complaint number/is],
 ['Will the officer find out who complained?',/anonymous complaints.*914-665-2599/is],
 ['Who can I contact outside MVPD if I’m worried about retaliation?',/LEMIO.*Resources/is],
 ['Internal Affairs hasn’t called me back. Who can I follow up with?',/914-665-2599.*914-665-2521/is],
 ['Can you explain case CC-2023-37 in plain English?',/keys.*identification.*Felix/is],
 ['What happened to the phone in CC-2026-001?',/CC-2026-001.*phone/is],
 ['What evidence did Internal Affairs rely on in IA-2020-6?',/IA-2020-6.*strip-searched/is],
 ['In IA-2020-6, did the chief impose the penalty the investigators recommended?',/40 hours.*32.*16.*recommended 32/is],
 ['Can you show me the exact page with the final decision?',/case number.*Complaint Library/is],
 ['If a complaint is substantiated, does the officer automatically get disciplined?',/No.*does not automatically/is],
 ['Does unsubstantiated mean they thought the person was lying?',/No\..*insufficient/is],
 ['What’s the difference between unfounded and exonerated?',/Exonerated.*Unfounded/is],
 ['How can I tell whether a case is still open or the final paperwork is missing?',/Final Notice.*914-665-2599/is],
 ['Can I record the police on my phone in New York?',/record police activity without interfering/i],
 ['When are Mount Vernon officers supposed to turn their body cameras on?',/Procedure 3\.170/i],
 ['Are officers allowed to mute the audio during a stop?',/Procedure 3\.170/i],
 ['What happens if an officer never turns the camera on?',/Procedure 3\.170.*FOIL/is],
 ['How long does MVPD keep bodycam footage?',/180 days.*six-month/is],
 ['How do I ask the city to save a video before it gets deleted?',/preserve.*FOIL/is],
 ['Can I request footage from every officer who showed up?',/Yes.*every responding officer/is],
 ['Can I get video of an arrest I witnessed if I wasn’t the person arrested?',/Yes.*FOIL/is],
 ['Is there a log showing who watched or downloaded a bodycam video?',/Procedure 3\.170.*page 9/is],
 ['The video I received starts halfway through the stop. How do I request the missing part?',/FOIL.*audit trail.*§87\(2\)/is],
 ['What’s a FOIL request, and when would I need one?',/five business days|FOIL/i],
 ['Where do I send a public records request in Mount Vernon?',/City of Mount Vernon.*FOIL/is],
 ['Can you write a FOIL request for the 911 call and dispatch logs from my incident?',/City of Mount Vernon.*FOIL/is],
 ['Can I request an officer’s disciplinary history?',/disciplinary records.*City FOIL form/is],
 ['How much will the city charge me for copies of police records?',/25¢ per page/i],
 ['How long does the city have to respond to a FOIL request?',/five business days/i],
 ['The city keeps pushing the date back. What can I do?',/constructive denial.*30 days.*Brian G\. Johnson/is],
 ['Why is so much of the report blacked out?',/§87\(2\).*redaction/is],
 ['How do I appeal a denial of my records request?',/30 days.*Brian G\. Johnson/is],
 ['My FOIL appeal went unanswered. What’s an Article 78 proceeding?',/Article 78.*Westchester County/is],
 ['How many separate civilian complaints are in the archive?',/410 entries|28 reviewed complaint references|13 distinct/i],
 ['Which years do your complaint records cover?',/2010 to 2026.*2025/is],
 ['Why can’t I find some of the complaints from 2025?',/still adding 2025/i],
 ['How many complaints from 2026 have a final decision so far?',/55 provisional complaint packets/i],
 ['What percentage of closed cases had at least one allegation upheld?',/can’t calculate a reliable percentage/i],
 ['Which officers have the most substantiated complaints?',/can’t rank officers by outcome/i],
 ['What do people complain about most often?',/doesn’t have a verified tally.*Complaint Library/is],
 ['Have excessive force complaints gone up or down over the years?',/can’t verify.*incomplete.*Complaint Library/is],
 ['Can you find complaints where someone said they were stopped because of their race?',/matching pages.*racial/is],
 ['Are there other cases where people said police didn’t return their property?',/CC-2023-37.*CC-2026-001/is],
 ['Where can I read the full Justice Department report on Mount Vernon?',/December 12, 2024.*Report p\./is],
 ['What did the federal investigation say about strip searches?',/October 2022.*strip searches.*1993/is],
 ['What has MVPD changed since the investigation?',/May 21, 2025.*Police Reform Commission/is],
 ['Does Mount Vernon have an active civilian complaint review board?',/2018.*Board of Estimate/is],
 ['Who has the final say on disciplining a Mount Vernon officer?',/Chief of Police.*Police Commissioner.*2\.063-3/is],
 ['What does MVPD’s code of conduct say about how officers should speak to people?',/Code of Conduct/i],
 ['What’s the department’s policy on using a Taser?',/Department Manual.*FOIL/is],
 ['How much did Mount Vernon pay police officers in overtime in 2024?',/\$3,308,476\.80/],
 ['What’s the difference between an indictment in the Reading Room and a civilian complaint?',/(?=.*civilian complaint)(?=.*indictment).*grand[- ]jury/is],
 ['What’s the latest news about Mount Vernon police?',/MVPD news/i],
 ['What’s the non-emergency number for Mount Vernon police?',/914-665-2521.*914-665-2599/is],
 ['Can you send help if someone’s in danger right now?',/Call 911 now/i],
 ['How can I find out where MVPD took someone who was just arrested?',/914-665-2521.*911/is],
 ['My car was towed in Mount Vernon. How do I find out where it is?',/914-665-2521.*Impounded vehicles/is],
 ['How do I fight a parking ticket in Mount Vernon?',/mountvernonny\.gov|citation/i],
 ['Where do I go for a hearing at Mount Vernon City Court?',/I can only answer from the complaint records.*mountvernonny\.gov/is],
 ['Who’s in charge of the Mount Vernon Police Department?',/Marcel Olifiers.*Gregory Addison/is],
 ['How can I speak about policing at a City Council meeting?',/I can only answer from the complaint records.*mountvernonny\.gov/is],
 ['What’s it like to live in Fleetwood?',/I can only answer from the complaint records.*mountvernonny\.gov/is],
 ['Which Metro-North station should I use to get to downtown Mount Vernon?',/I can only answer from the complaint records.*mountvernonny\.gov/is],
 ['Archie, what can you help me with?',/happy to help.*Archie/is],
 ['Is Vernon Watch part of the police department?',/No!.*independent.*914 Labs/is],
 ['Where does Vernon Watch get its records?',/publicly available.*FOIL/is],
 ['How often do you add new complaints?',/add records as they become available/i],
 ['Can anyone at the police department see what I ask you?',/No.*doesn’t share chat questions with the police department.*page memory/is],
 ['Can you explain a complaint in Spanish if the original is in English?',/Spanish or English.*original language/is],
 ['How do I check your answer against the original document?',/cited page.*Original PDF/is],
 ['Why can I see a name in the scanned report but not find it in search?',/OCR.*1,283 pages/is],
 ['How do I report a mistake in a case summary?',/support@914labs\.dev/i],
 ['My personal information is visible in a PDF. How do I ask for it to be removed?',/support@914labs\.dev.*privacy review/is]
];

test('All 100 real-world resident questions return accurate, non-misfiring answers',async()=>{
 for(const [q,expected] of benchmark){
  const {text}=await ask(q);
  assert.doesNotMatch(text,/can’t summarize them right now|I don’t have a verified answer for that one/i,'fell back on: '+q+' -> '+text);
  assert.match(text,expected,'mismatch for: '+q+' -> '+text);
 }
 // Multi-turn Q32 follow-up after Q31
 const {text:q32}=await ask([
  {role:'user',content:'Can you explain case CC-2023-37 in plain English?'},
  {role:'user',content:'In that case, did investigators reach the same conclusion about the keys and the ID?'}
 ]);
 assert.match(q32,/cleared the officers on the keys.*substantiated.*Felix/is);
});

test('All 100 Spanish resident questions answer cleanly without misfiring',async()=>{
 const esLines=readFileSync(new URL('./archie-top-100-es.txt',import.meta.url),'utf8')
  .split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 assert.equal(esLines.length,100);
 const misses=[];
 for(let i=0;i<esLines.length;i++){
  const q=esLines[i];
  const payload=i===31?[{role:'user',content:esLines[30]},{role:'user',content:q}]:q;
  const {text}=await ask(payload,true);
  if(/No puedo resumirlas ahora|can’t summarize them right now|No pude confirmar la respuesta/i.test(text)){
   misses.push('Q'+(i+1)+': '+q+' -> '+text);
  }
  assert.doesNotMatch(text,/73,893|Denzel Washington|Willson’s Woods|Metro-North/i,'leaked trivia on ES Q'+(i+1));
 }
 assert.deepEqual(misses,[]);
});

test('Officer, rank, badge, force roster and Reading Room profiles articulate records accurately',async()=>{
 const {text:sgt}=await ask('who is SGT stewart?');
 assert.match(sgt,/Mario Stewart/i);
 assert.match(sgt,/2164/);
 assert.match(sgt,/indictment/i);
 assert.doesNotMatch(sgt,/holding cell|left leg/i);

 const {text:lt}=await ask('who is Lt Patterson?');
 assert.match(lt,/Allen Patterson|Ryan Patterson|Patterson/i);
 assert.doesNotMatch(lt,/I couldn’t verify|holding cell/i);

 const {text:bio}=await ask('tell me about Mario Stewart');
 assert.match(bio,/Mario Stewart.*2164.*United States v\. Mario Stewart/is);

 const {text:lack}=await ask('who is Officer Lackard?');
 assert.match(lack,/Lackard.*Bronx indictment/is);

 const {text:b2164}=await ask('who is badge 2164?');
 assert.match(b2164,/2164.*Mario Stewart/is);

 const {text:force}=await ask('who is on the force?');
 assert.match(force,/Marcel Olifiers.*Gregory Addison.*Name index/is);

 const {text:addison}=await ask('tell me about Deputy Chief Addison');
 assert.match(addison,/Deputy Chief.*Gregory Addison.*Affidavit/is);
});

test('Intent distinction, bodycam routing, multi-turn badge/officer flows and answers without a model',async()=>{
 const {text:lookup}=await ask('How do I find out if the officer who stopped me has any complaints?');
 const {text:filing}=await ask('How do I file a complaint against a Mount Vernon police officer?');
 const {text:stat}=await ask('How do I find out what happened to the complaint I filed?');
 assert.match(lookup,/Name index|Complaint Library/i);
 assert.doesNotMatch(lookup,/MV-IA-1|914-665-2599/);
 assert.match(filing,/FormCenter|914-665-2599/);
 assert.match(stat,/914-665-2599.*\/guide\/#status/s);

 const {text:getVid}=await ask('How do I get the bodycam video from my traffic stop?');
 const {text:reqVid}=await ask('How do I request the bodycam video from my traffic stop?');
 const {text:whoViewed}=await ask('Who viewed the video?');
 assert.match(getVid,/\/guide\/#footage/);
 assert.match(reqVid,/\/guide\/#footage/);
 assert.match(whoViewed,/\/guide\/#audit/);

 const {text:getVidEs}=await ask('¿Cómo consigo el video de la cámara corporal de mi parada?',true);
 const {text:whoEs}=await ask('¿Quién vio el video?',true);
 assert.match(getVidEs,/\/es\/guide\/#footage/);
 assert.match(whoEs,/\/es\/guide\/#audit/);

 const m1=[{role:'user',content:'I only got the badge number.'}];
 const {text:r1}=await ask(m1);
 assert.match(r1,/badge.*number/i);
 const m2=[...m1,{role:'assistant',content:r1},{role:'user',content:'2164'}];
 const {text:r2}=await ask(m2);
 assert.match(r2,/2164.*Mario Stewart/is);
 const m3=[...m2,{role:'assistant',content:r2},{role:'user',content:'How many complaints against this officer were actually upheld?'}];
 const {text:r3}=await ask(m3);
 assert.match(r3,/Mario Stewart.*substantiated/is);

 const {text:sgt}=await ask('who is SGT stewart?');
 const {text:upheldFollow}=await ask([
  {role:'user',content:'who is SGT stewart?'},
  {role:'assistant',content:sgt},
  {role:'user',content:'Which findings were upheld?'}
 ]);
 assert.match(upheldFollow,/Mario Stewart.*CC-/is);

 const {text:lee}=await ask('I only know the officer’s last name was Lee. Can you help me narrow it down?');
 assert.match(lee,/Avion Lee.*Michael Lee/is);

 // These once needed a model to route. The records answer them now, so no provider may be called.
 const realFetch=globalThis.fetch;
 const calls=[];
 try{
  globalThis.fetch=async()=>{calls.push('fetch');throw Error('no provider call expected')};
  const env={GROQ_API_KEY:'test-key',AI:{async run(){calls.push('model');return {response:''}}}};
  const {text:clips}=await ask('Can I get camera clips from every cop at the scene?',false,env);
  assert.match(clips,/every responding officer.*\/guide\/#footage/is);
  const {text:runs}=await ask('Does the city run vernon watch?',false,env);
  assert.match(runs,/independent.*914 Labs/is);
  assert.deepEqual(calls,[]);
 }finally{
  globalThis.fetch=realFetch;
 }

 const {text:exactOffline}=await ask('badge 2164',false,{});
 assert.match(exactOffline,/Mario Stewart/);
 const {text:unrelOffline}=await ask('Who pitched for the Yankees last night?',false,{});
 assert.doesNotMatch(unrelOffline,/BMW|Michael Johnson|Mario Stewart/i);
});

test('Discipline answers come from the signed forms and letters, without a model',async()=>{
 const check=async(q,e,es=false)=>{const {text}=await ask(q,es);assert.match(text,e,q)};
 await check('Were the officers punished in CC-2023-06?',/officers were counseled/);
 await check('¿Hubo sanción en CC-2023-06?',/corregir su conducta/,true);
 await check('Was Didier Florez disciplined?',/signed a form accepting discipline.*do not include the final order.*8 hours/s);
 await check('¿Sancionaron a Didier Florez?',/aceptó una medida disciplinaria/,true);
 await check('Is Vernon Watch part of the police department?',/No!.*independent/s);
 // A form that belongs to another officer is never credited to the person named on the file.
 await check([{role:'user',content:'What happened in 93-2015-20?'}],/Gordon Munroe, who accepted.*does not state a finding about Krista Mann/s);
});
