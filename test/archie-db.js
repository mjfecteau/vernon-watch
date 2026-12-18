import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
// The same SQL and compare-and-swap predicate used on D1, executed in volatile SQLite.
export function makeDB(){
 const db=new DatabaseSync(':memory:');
 db.exec(readFileSync(new URL('../migrations/0001_archie_usage.sql',import.meta.url),'utf8'));
 return {prepare(sql){const s=db.prepare(sql);return {bind(...args){return {
  async first(){return s.get(...args)??null},
  async run(){return {meta:{changes:s.run(...args).changes}}}
 }}}},close(){db.close()}};
}
