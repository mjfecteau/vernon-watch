import test from 'node:test';
import assert from 'node:assert/strict';
import {validateClaim} from '../src/evidence.js';

const claim=(quote,text=quote,source=1)=>({quote,text,source});
const sentence='The supervisor recommended a suspension of 12 hours.';
const page={page:2,text:sentence,physical:'Previous review. '+sentence+' The file was closed.',managed:true};

test('A source must identify one legible page and a canonical excerpt',()=>{
 const selected=validateClaim(claim(sentence),[page]);
 assert.equal(selected.source,page);
 assert.equal(selected.quote,sentence);
 for(const invalid of [0,-1,1.3,NaN,'2',null,Infinity])assert.equal(validateClaim(claim(sentence),[{...page,page:invalid}]),null);
 for(const changes of [{unreadable:true},{scan:true},{physical:undefined},{physical:null},{text:null},{doc:{pages:1}},
  {doc:{pages:2,reviewOnly:[2]}},{doc:{pages:2,retrievalOnly:[2]}},{doc:{pages:2,readable:[1]}}])
  assert.equal(validateClaim(claim(sentence),[{...page,...changes}]),null);
 for(const position of [0,-1,2,1.4,'1'])assert.equal(validateClaim(claim(sentence,sentence,position),[page]),null);
 assert.equal(validateClaim(claim(sentence),null),null);
});

test('Neither a matching neighboring page nor a matching window can replace the selected page',()=>{
 const other={...page,page:3,physical:'Another document discusses a different outcome.'};
 assert.equal(validateClaim(claim(sentence),[other,page]),null);
 assert.equal(validateClaim(claim(sentence,sentence,2),[other,page]).source,page);
 const clipped={...page,text:sentence.slice(0,20)};
 assert.equal(validateClaim(claim(sentence),[clipped]),null);
 assert.equal(validateClaim(claim(sentence),[{...page,physical:sentence+' '+sentence}]),null);
});

test('The page must support the complete thought even when the excerpt is cropped',()=>{
 for(const [lead,quote,end] of [
  ['The investigator denied that ','the officer used excessive force.',''],
  ['The witness disputed the claim that ','the officer violated a rule.',''],
  ['','The suspension was approved',', but the approval was withdrawn.'],
  ['','The allegation was sustained.',' However, this was reversed.'],
  ['Se negó que ','el agente hubiera usado la fuerza.',''],
  ['','La orden fue aprobada',', pero luego fue revocada.'],
  ['','Se impuso una sanción.',' Sin embargo, quedó anulada.']
 ]){
  assert.equal(validateClaim(claim(quote),[{...page,text:quote,physical:lead+quote+end}]),null);
  const full=lead+quote+end;
  assert.ok(validateClaim(claim(full),[{...page,text:full,physical:full}]));
 }
});

test('A different qualifier cannot replace a denial or turn a proposal into a decision',()=>{
 for(const [quote,summary] of [
  ['The complaint was not sustained.','The complaint was allegedly sustained.'],
  ['The penalty was proposed by the supervisor.','The supervisor recommended the penalty.'],
  ['No se comprobó la acusación.','Se comprobó la acusación.'],
  ['La jefa recomendó una suspensión de 12 horas.','La jefa impuso una suspensión de 12 horas.'],
  ['El investigador propuso una suspensión de 12 horas.','El investigador propuso una suspensión de 20 horas.']
 ]){
  assert.equal(validateClaim(claim(quote,summary),[{page:1,text:quote}]),null);
  assert.ok(validateClaim(claim(quote),[{page:1,text:quote}]));
 }
});

test('Page normalization tolerates whitespace and accents while hiding protected details',()=>{
 const quote='La revisión se completó el lunes.';
 assert.ok(validateClaim(claim(quote),[{page:1,text:quote.normalize('NFD').replace('el lunes','el\nlunes')}]));
 for(const bad of ['El menor de edad compareció en la oficina.','Su teléfono personal fue registrado.','Se anotó la fecha de nacimiento.'])
  assert.equal(validateClaim(claim(bad),[{page:1,text:bad}]),null);
});
