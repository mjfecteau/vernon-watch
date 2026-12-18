export function tokens(s){
 return s.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/['’]s\b/g,'').match(/[a-z0-9]+/g)||[];
}
export function bucket(s){
 let h=0;
 for(let i=0;i<s.length;i++)h=(Math.imul(31,h)+s.charCodeAt(i))|0;
 return h&127;
}
export function stem(word){
 if(word.length<5)return word;
 return word.replace(/ies$/,'y').replace(/(ss|us|is)$|s$/,match=>match==='s'?'':match);
}
