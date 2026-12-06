const assert = require('assert'); const createStore = require('../store.js');
function mem(){const m={};return{getItem:k=>(k in m?m[k]:null),setItem:(k,v)=>{m[k]=String(v)}}}
const schema={name:{label:'Name',type:'text',required:true,max:40},price:{label:'Price',type:'number',required:true,min:0.01},stock:{label:'Stock',type:'number',required:true,min:0,integer:true},mail:{label:'Mail',type:'email'},site:{label:'Site',type:'url'},kind:{label:'Kind',type:'select',options:['a','b']}};
const st=mem(); const s=createStore({key:'p',schema,seed:[{name:'A',price:2,stock:3}],storage:st});
assert.strictEqual(s.list().length,1);
assert(!s.add({name:'',price:1,stock:1}).ok,'required'); assert(!s.add({name:'x',price:-1,stock:1}).ok,'min'); assert(!s.add({name:'x',price:1,stock:1.5}).ok,'integer'); assert(!s.add({name:'x'.repeat(41),price:1,stock:1}).ok,'max length');
assert(!s.add({name:'x',price:'abc',stock:1}).ok,'NaN'); assert(!s.add({name:'x',price:1,stock:1,mail:'nope'}).ok,'email'); assert(!s.add({name:'x',price:1,stock:1,site:'javascript:alert(1)'}).ok,'url scheme'); assert(!s.add({name:'x',price:1,stock:1,kind:'zzz'}).ok,'select');
assert(s.add({name:'x',price:1,stock:1,mail:'a@b.co',site:'https://example.com',kind:'a'}).ok);
const r=s.add({name:'<img src=x onerror=alert(1)>',price:'5',stock:'2'}); assert(r.ok); assert.strictEqual(r.item.name,'<img src=x onerror=alert(1)>','stored as plain text, rendered with textContent');
assert(s.update(r.item.id,{name:'B',price:6,stock:1}).ok); assert.strictEqual(s.get(r.item.id).name,'B'); assert(!s.update('nope',{name:'B',price:6,stock:1}).ok); assert(s.remove(r.item.id)); assert(!s.remove('nope'));
assert.strictEqual(createStore({key:'p',schema,seed:[],storage:st}).list().length,2,'persists');
st.setItem('p','{bad json'); assert.strictEqual(createStore({key:'p',schema,seed:[{name:'A',price:2,stock:3}],storage:st}).list().length,1,'corrupt storage recovers');
st.setItem('p',JSON.stringify([{id:'../x',name:'e',price:1,stock:1},{id:'ok',name:'e',price:-4,stock:1},{id:'good',name:'g',price:1,stock:1}])); assert.deepStrictEqual(createStore({key:'p',schema,seed:[],storage:st}).list().map(x=>x.id),['good'],'tampered storage filtered');
assert(createStore({key:'p',schema,seed:[],storage:null}).add({name:'z',price:1,stock:1}).ok,'works without storage');
const full={getItem:()=>null,setItem:()=>{throw new Error('quota')}}; assert.strictEqual(createStore({key:'p',schema,seed:[],storage:full}).add({name:'z',price:1,stock:1}).saved,false,'quota error handled');
const lim=createStore({key:'l',schema,seed:[],storage:mem(),maxItems:2}); lim.add({name:'1',price:1,stock:1}); lim.add({name:'2',price:1,stock:1}); assert(!lim.add({name:'3',price:1,stock:1}).ok,'item cap');
console.log('store tests passed');
