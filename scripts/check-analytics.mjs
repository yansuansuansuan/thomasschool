import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source=fs.readFileSync(new URL('../assets/analytics.js',import.meta.url),'utf8');
const make=tag=>({tag,children:[],events:{},appendChild(n){this.children.push(n);n.parentNode=this;return n;},insertBefore(n,b){this.children.splice(Math.max(0,this.children.indexOf(b)),0,n);n.parentNode=this;},remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(c=>c!==this);},setAttribute(k,v){this[k]=v;},addEventListener(k,fn){this.events[k]=fn;},focus(){},scrollIntoView(){}});
function setup(initial,origin='https://thomasweek.top'){
 const head=make('head'),body=make('body'),main=make('main'),foot=make('footer');body.appendChild(main);body.appendChild(foot);
 let value=initial?JSON.stringify({choice:initial,until:Date.now()+100000}):null;let reloads=0;
 const doc={head,body,cookie:'',events:{},createElement:make,createTextNode:t=>({tag:'#text',textContent:t}),querySelector:s=>s==='main'?main:s==='.foot-bottom'?foot:null,addEventListener(k,f){this.events[k]=f;}};
 const win={location:{origin,reload(){reloads++;}},localStorage:{getItem(){return value;},setItem(k,v){value=v;}},addEventListener(){}};
 vm.runInNewContext(source,{window:win,document:doc,Date,JSON});
 const vendor=()=>head.children.filter(x=>x.tag==='script'&&x.src.includes('hm.baidu.com')).length;
 const click=(label)=>{const section=body.children.find(x=>x.className==='thomas-privacy-panel');const b=section.children[1].children.find(x=>x.textContent===label);b.events.click();};
 const event=href=>doc.events.click({target:{closest:()=>({getAttribute:()=>href,hasAttribute:()=>false})}});
 return {win,body,foot,vendor,click,event,get reloads(){return reloads;}};
}
const a=setup(null);assert.equal(a.vendor(),0);a.event('tel:17771744867');assert.equal(a.win._hmt,undefined);a.click('不同意统计');assert.equal(a.vendor(),0);
const b=setup(null);b.click('同意统计');assert.equal(b.vendor(),1);b.event('tel:17771744867');assert.equal(b.win._hmt[0][3],'preschool_phone');b.event('tel:18672315287');assert.equal(b.win._hmt[1][3],'english_phone');b.event('https://www.amap.com/search');assert.equal(b.win._hmt[2][3],'map_navigation');
b.foot.children[0].children[1].events.click();b.click('不同意统计');assert.equal(b.reloads,1);b.event('tel:17771744867');assert.equal(b.win._hmt.length,4);
assert.equal(setup('deny').vendor(),0);assert.equal(setup('allow').vendor(),1);assert.equal(setup('allow','https://example.com').vendor(),0);
console.log('Analytics consent and event tests passed: opt-in, opt-out, withdrawal, course events, map and host scope.');
