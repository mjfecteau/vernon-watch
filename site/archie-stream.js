// The transcript stays in the current widget. Send a bounded context, omitting
// failed exchanges and starting over at each privacy or emergency boundary.
export function historyFor(rows) {
 const pairs=[];
 let used=0;
 for(let i=rows.length-1;i>=1 && pairs.length<9;i-=2){
  const assistant=rows[i],user=rows[i-1];
  if(assistant.role!=='assistant'||user.role!=='user'||assistant.boundary)break;
  if(assistant.incomplete||assistant.failed||!assistant.content)continue;
  const pair=[{role:'user',content:user.content},{role:'assistant',content:assistant.content.slice(0,900)}];
  used+=new TextEncoder().encode(JSON.stringify(pair)).length;
  if(used>80000)break;
  pairs.unshift(pair);
 }
 return pairs.flat();
}

// Only display explicit content deltas. Never forward reasoning, provider
// errors, unverified tool messages or raw transport data to the transcript.
export async function* readAnswer(response,signal,update) {
 if(!response.ok||!response.body)throw Error('Chat unavailable');
 const type=response.headers.get('Content-Type')||'';
 if(type.includes('application/json')){
  const answer=(await response.json())?.choices?.[0]?.message?.content;
  if(typeof answer!=='string'||!answer.trim()||answer.length>65536)throw Error('Incomplete answer');
  signal.throwIfAborted();
  yield answer;
  return;
 }
 if(!type.includes('text/event-stream'))throw Error('Unexpected format');
 const reader=response.body.getReader();
 const decoder=new TextDecoder('utf-8',{fatal:true});
 const cancel=()=>{reader.cancel().catch(()=>{})};
 let pending='',total=0,hasText=false;
 signal.addEventListener('abort',cancel,{once:true});
 try{
  for(;;){
   signal.throwIfAborted();
   const {value,done}=await reader.read();
   signal.throwIfAborted();
   pending+=decoder.decode(value,{stream:!done});
   pending=pending.replace(/\r\n/g,'\n');
   let boundary;
   while((boundary=pending.indexOf('\n\n'))!==-1){
    const frame=pending.slice(0,boundary);
    pending=pending.slice(boundary+2);
    if(frame.length>262144)throw Error('Oversized frame');
    const data=frame.split('\n').filter(line=>line.startsWith('data:')).map(line=>line.slice(5).trimStart()).join('\n');
    if(!data)continue;
    if(data.trim()==='[DONE]'&&hasText)return;
    const event=JSON.parse(data);
    if(!event||event.error)throw Error('Interrupted answer');
    if(event.progress||event.meta)update(event);
    const part=event.choices?.[0]?.delta?.content;
    if(typeof part==='string'&&part){
     total+=part.length;
     if(total>65536)throw Error('Oversized answer');
     if(part.trim())hasText=true;
     yield part;
    }
   }
   if(done||pending.length>262144)throw Error('Incomplete answer');
  }
 }finally{
  signal.removeEventListener('abort',cancel);
  cancel();
  reader.releaseLock();
 }
}
