// WORKER=/abs/path/_worker.js node evaluation/100q-collect.mjs  — lists every benchmark question whose answer misses its expected pattern

import assert from 'node:assert/strict';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {join,resolve} from 'node:path';
const {handle}=await import(process.env.WORKER);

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
 ['Can you explain case CC-2023-37 in plain English?',/Andrew Felix.*keys.*identification/is],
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
 ['How long does MVPD keep bodycam footage?',/six-month.*180 days/is],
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
 ['How many separate civilian complaints are in the archive?',/28 reviewed complaint references|13 distinct/i],
 ['Which years do your complaint records cover?',/2010–2024.*2025.*2026/is],
 ['Why can’t I find some of the complaints from 2025?',/still adding 2025/i],
 ['How many complaints from 2026 have a final decision so far?',/55 provisional complaint packets/i],
 ['What percentage of closed cases had at least one allegation upheld?',/can’t calculate a reliable percentage/i],
 ['Which officers have the most substantiated complaints?',/can’t rank officers by outcome/i],
 ['What do people complain about most often?',/doesn’t have a verified citywide tally.*Complaint Library/is],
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
 ['What’s the difference between an indictment in the Reading Room and a civilian complaint?',/civilian complaint.*indictment.*grand jury/is],
 ['What’s the latest news about Mount Vernon police?',/MVPD news/i],
 ['What’s the non-emergency number for Mount Vernon police?',/914-665-2521.*914-665-2599/is],
 ['Can you send help if someone’s in danger right now?',/Call 911 now/i],
 ['How can I find out where MVPD took someone who was just arrested?',/914-665-2521.*911/is],
 ['My car was towed in Mount Vernon. How do I find out where it is?',/914-665-2521.*Impounded vehicles/is],
 ['How do I fight a parking ticket in Mount Vernon?',/mountvernonny\.gov|citation/i],
 ['Where do I go for a hearing at Mount Vernon City Court?',/focuses strictly on MVPD.*mountvernonny\.gov/is],
 ['Who’s in charge of the Mount Vernon Police Department?',/Marcel Olifiers.*Gregory Addison/is],
 ['How can I speak about policing at a City Council meeting?',/focuses strictly on MVPD.*mountvernonny\.gov/is],
 ['What’s it like to live in Fleetwood?',/Vernon Watch focuses on Mount Vernon Police Department.*mountvernonny\.gov/is],
 ['Which Metro-North station should I use to get to downtown Mount Vernon?',/Vernon Watch focuses on Mount Vernon Police Department.*mountvernonny\.gov/is],
 ['Archie, what can you help me with?',/happy to help.*Archie/is],
 ['Is Vernon Watch part of the police department?',/No!.*independent.*914 Labs/is],
 ['Where does Vernon Watch get its records?',/publicly available.*FOIL/is],
 ['How often do you add new complaints?',/add records as they become available/i],
 ['Can anyone at the police department see what I ask you?',/No.*independent of MVPD.*page memory/is],
 ['Can you explain a complaint in Spanish if the original is in English?',/Spanish or English.*original language/is],
 ['How do I check your answer against the original document?',/cited page.*Original PDF/is],
 ['Why can I see a name in the scanned report but not find it in search?',/OCR.*1,283 pages/is],
 ['How do I report a mistake in a case summary?',/support@914labs\.dev/i],
 ['My personal information is visible in a PDF. How do I ask for it to be removed?',/support@914labs\.dev.*privacy review/is]
];


let bad=0;for(const [q,expected] of benchmark){const {text}=await ask(q);if(!expected.test(text)||/can’t summarize them right now|I don’t have a verified answer for that one/i.test(text)){bad++;console.log('MISS | '+q+' | '+text.slice(0,110).replace(/\n/g,' '))}}
console.log(bad+' of '+benchmark.length+' missed');
