// Decorative artwork. Each instance has its own SVG namespace and no conversation state.
export const states=['idle','hover','listening','thinking','searching','found','no-results','error','greeting','sad','empathy','laughing'];
const template=document.createElement('template');
template.innerHTML='<style>:host{display:inline-block;vertical-align:middle;line-height:0;flex:none;width:4rem;aspect-ratio:660/576}svg{width:100%;height:100%;display:block}</style>'+art;
export class ArchieMascot extends HTMLElement {
 static observedAttributes=['state','paused'];
 constructor(){
  super();this.attachShadow({mode:'open'}).append(template.content.cloneNode(true));
  this.art=this.shadowRoot.querySelector('svg');
  if(document.documentElement.lang==='es')this.art.querySelector('title').textContent='Archie · Activista de IA';
 }
 connectedCallback(){this.setAttribute('aria-hidden','true');this.attributeChangedCallback()}
 attributeChangedCallback(){
  this.art.dataset.state=this.state;
  this.art.toggleAttribute('data-paused',this.hasAttribute('paused'));
 }
 get state(){return states.includes(this.getAttribute('state'))?this.getAttribute('state'):'idle'}
 set state(value){this.setAttribute('state',states.includes(value)?value:'idle')}
}
if(!customElements.get('archie-mascot'))customElements.define('archie-mascot',ArchieMascot);
export function animateArchie(figure){
 let timer,over=false,active='idle';
 const render=()=>{figure.state=active==='idle'&&over?'hover':active};
 const hover=event=>{
  over=event.type==='pointerenter';
  if(over&&active==='greeting')show('idle');
  else render();
 };
 figure.addEventListener('pointerenter',hover);figure.addEventListener('pointerleave',hover);
 function show(state){
  clearTimeout(timer);active=state;render();
  if(['greeting','found','no-results','error','empathy','laughing'].includes(state)){
   timer=setTimeout(()=>show('idle'),state==='greeting'?1650:5000);
  }
 }
 return show;
}
