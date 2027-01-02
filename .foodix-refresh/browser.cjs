const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), os=require('node:os'),{spawn}=require('node:child_process');
const origin='http://127.0.0.1:41953', profile=fs.mkdtempSync(path.join(os.tmpdir(),'foodix-photo-'));
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','41953'],{cwd:'frontend',windowsHide:true,stdio:'inherit'});
const browser=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless','--disable-gpu','--disable-background-networking','--no-first-run','--remote-debugging-pipe','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']});
let sessionId,n=0,buf='';const pending=new Map();
browser.stdio[4].setEncoding('utf8');
browser.stdio[4].on('data',data=>{buf+=data;let i;while((i=buf.indexOf('\0'))>=0){const m=JSON.parse(buf.slice(0,i));buf=buf.slice(i+1);if(pending.has(m.id)){const [ok,fail]=pending.get(m.id);pending.delete(m.id);m.error?fail(Error(m.error.message)):ok(m.result);}}});
function send(method,params={}){return new Promise((ok,fail)=>{const id=++n;pending.set(id,[ok,fail]);browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0')})}
async function run(expression){const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(expr){for(let i=0;i<240;i++){if(await run(expr))return;await sleep(90);}throw Error('Timeout: '+expr+' on '+await run("location.pathname+' '+document.title+' '+(document.querySelector('[role=status]')?.textContent??'')"));}
async function go(route){await send('Page.navigate',{url:origin+route});await until("location.pathname==="+JSON.stringify(route)+" && document.readyState==='complete' && !!document.querySelector('main')");await sleep(180);}
async function search(q){await run("(()=>{const el=document.querySelector('input[type=search]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,"+JSON.stringify(q)+");el.dispatchEvent(new Event('input',{bubbles:true}));})()");}
const timeout=setTimeout(()=>{server.kill();browser.kill();process.exit(1)},200000);
(async()=>{
for(let i=0;i<80;i++){try{if((await fetch(origin+'/menu')).ok)break}catch{}await sleep(200);}
const {targetId}=await send('Target.createTarget',{url:'about:blank'});sessionId=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId;await send('Network.enable');await send('Page.enable');
for(const [width,height,cols] of [[375,812,1],[1100,800,3],[1440,960,4],[412,915,2]]){
 const mobile=width<900;
 await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});await go('/menu');
 await until("document.querySelectorAll('article').length===125");
 assert.equal(await run("getComputedStyle(document.querySelector('article').parentElement).gridTemplateColumns.split(' ').length"),cols);
 assert(await run("document.documentElement.scrollWidth<=innerWidth"));
 assert.equal(await run("getComputedStyle(document.querySelector('nav[aria-label=\"Menu categories\"]')).display==='none'"),mobile);
 assert.equal(await run("document.querySelector('select').getBoundingClientRect().height>0"),mobile);
 if(width===375||width===1100)continue;
 assert.equal(await run("document.querySelectorAll('section[aria-labelledby]').length"),15);
 const hashes=await run("Array.from(document.querySelectorAll('nav[aria-label=\"Menu categories\"] a'),a=>a.hash)");
 await run("window.scrollTo({top:0,behavior:'instant'})");
 await run("Promise.all([...document.querySelectorAll('article img')].filter(img=>img.getBoundingClientRect().top<innerHeight).map(img=>img.decode()))");
 await run("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))");
 await sleep(400);
 const shot=(await send('Page.captureScreenshot',{format:'png'})).data;fs.mkdirSync('docs/screenshots',{recursive:true});fs.writeFileSync('docs/screenshots/menu-'+(mobile?'mobile':'desktop')+'.png',Buffer.from(shot,'base64'));
 await run("document.documentElement.style.scrollBehavior='auto'");
 for(const hash of hashes){
  if(mobile)await run("(()=>{const s=document.querySelector('select');s.value="+JSON.stringify(hash.slice(1))+";s.dispatchEvent(new Event('change',{bubbles:true}));})()");
  else await run("document.querySelector("+JSON.stringify("nav a[href='"+hash+"']")+").click()");
  await until("location.hash==="+JSON.stringify(hash));
  await until("(()=>{const y=document.querySelector("+JSON.stringify(hash)+").getBoundingClientRect().top;const floor="+(mobile?"document.querySelector('input[type=search]').closest('label').parentElement.getBoundingClientRect().bottom":"document.querySelector('header').getBoundingClientRect().bottom")+";return y>=floor-2&&y<innerHeight})()");
 }
 assert.deepEqual(await run("(async()=>{const imgs=[...document.querySelectorAll('article img')];for(const img of imgs)img.loading='eager';await Promise.all(imgs.map(x=>x.decode()));return [imgs.length,new Set(imgs.map(i=>i.currentSrc)).size,imgs.every(i=>i.currentSrc.startsWith("+JSON.stringify(origin+'/images/menu/')+")&&i.alt.length>8&&i.naturalWidth>0)]})()"),[125,125,true]);
 await search('nonexistent-dish-xyz');await until("document.querySelectorAll('article').length===0");await run("[...document.querySelectorAll('button')].find(b=>b.textContent==='Clear search').click()");await until("document.querySelectorAll('article').length===125");
 await search('Chicken Kottu');await until("document.querySelectorAll('article').length===1");await run("document.querySelector('article button').click()");await go('/cart');
 await until("document.body.innerText.includes('Chicken Kottu') && document.body.innerText.match(/LKR\\s*1,290/)");
 assert(await run("JSON.parse(localStorage.getItem('foodix-cart')).state.items.some(l=>l.food.id===1065 && l.food.priceMinor===129000)"));
 if (mobile && process.argv.includes('--cod')) {
   await go('/checkout');
   await until("document.querySelector('select')?.value.startsWith('DEV ONLY')");
   async function fill(selector,value) {
     await run("(()=>{const el=document.querySelector("+JSON.stringify(selector)+");Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,"+JSON.stringify(value)+");el.dispatchEvent(new Event('input',{bubbles:true}));})()");
   }
   const clickForm = ()=>run("document.querySelector('main form button').click()");
   await fill('textarea','DEV ONLY mobile pilot test');
   await fill('input[type=tel]','0000000000');
   await clickForm();
   await until("document.querySelector('main form button')?.textContent==='Confirm COD order'");
   await clickForm();
   await until("document.querySelector('main h1')?.textContent==='Order confirmed'");
   const reference=await run("document.querySelector('main strong').textContent");
   await go('/login');
   await fill('input[name=username]','kitchen');
   await fill('input[name=password]',fs.readFileSync('backend/.local/kitchen.password','utf8').trim());
   await clickForm();
   const card="[...document.querySelectorAll('.staff-order')].filter(a=>a.querySelector('strong').textContent==="+JSON.stringify(reference)+")";
   await until(card+".length===1");
   for(const status of ['ACCEPTED','PREPARING','READY','OUT_FOR_DELIVERY','COMPLETED']){
     await run(card+"[0].querySelector('button').click()");
     await until(card+"[0]?.innerText.includes("+JSON.stringify(status)+")");
   }
   console.log('Mobile COD order completed once in kitchen:',reference);
   await run("[...document.querySelectorAll('button')].find(b=>b.textContent==='Sign out').click()");
   await until("location.pathname==='/login' && !!document.querySelector('input[name=password]')");
   await fill('input[name=username]','owner');
   await fill('input[name=password]',fs.readFileSync('backend/.local/owner.password','utf8').trim());
   await clickForm();
   await until("!!document.querySelector('input[name=price]')");
   const original=await run("({price:document.querySelector('input[name=price]').value,available:document.querySelector('input[name=available]').checked,name:document.querySelector('input[name=name]').value})");
   async function saveMenu(price,available) {
     await fill('input[name=price]',price);
     await run("(()=>{const el=document.querySelector('input[name=available]');if(el.checked!=="+available+")el.click();el.form.requestSubmit()})()");
     await until("document.body.innerText.includes('Dish saved.')");
   }
   try {
     await saveMenu('1890.50',false);
     await go('/staff');
     await until("document.querySelector('input[name=price]')?.value==='1890.5' && !document.querySelector('input[name=available]').checked");
     await go('/menu'); await until("document.querySelectorAll('article').length===125");
     await search(original.name); await until("document.querySelectorAll('article').length===1 && !!document.querySelector('article button:disabled')");
     console.log('Saved price and sold-out status persisted across owner refresh and storefront reload.');
   } finally {
     await go('/staff'); await until("!!document.querySelector('input[name=price]')");
     await saveMenu(original.price,original.available);
   }
 }
 console.log(width+'px passed: 15 jumps, search/reset, cart ID and price, 125 decoded local images');
}
for(const [width,height,mobile] of [[375,812,true],[1440,900,false]]){
 await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
 for(const [slug,name,logo,color] of [
  ['second-demo','DEV ONLY - Spice Corner','spice-corner.svg','#ffd166'],
  ['third-demo','DEV ONLY - Garden Table','garden-table.svg','#62d6a8']]){
  await go('/r/'+slug);
  await until("document.querySelectorAll('article').length===2 && document.querySelector('header')?.textContent.includes("+JSON.stringify(name)+")");
  assert(await run("document.documentElement.scrollWidth<=innerWidth"));
  assert.equal(await run("document.title"),name);
  assert.equal(await run("getComputedStyle(document.documentElement).getPropertyValue('--brand-primary').trim()"),color);
  assert(await run("document.querySelector('link[rel=icon]')?.href.includes("+JSON.stringify(logo)+")"));
  assert(!await run("document.querySelector('footer')?.textContent.includes('Foodix')"));
  await go('/r/'+slug+'/menu');
  await until("document.querySelectorAll('article').length===2");
  assert.equal(await run("document.title"),'Menu | '+name);
 }
 console.log('Tenant branding and responsive layout passed at '+width+'px');
}
await go('/r/second-demo');
await until("document.querySelectorAll('article').length===2");
await until("document.querySelector('main h1')?.textContent.includes('DEV ONLY - Spice Corner')");
await run("document.querySelector('article button').click()");
await go('/r/second-demo/cart');
await until("document.body.innerText.includes('DEV ONLY - Spiced rice')");
await go('/r/third-demo/cart');
await until("document.body.innerText.includes('Your cart is empty.')");
assert(!await run("document.body.innerText.includes('DEV ONLY - Spiced rice')"));
await go('/r/third-demo');
await until("document.querySelectorAll('article').length===2");
await run("document.querySelector('article button').click()");
await go('/r/third-demo/checkout');
await until("document.querySelector('select')?.value==='DEV ONLY - North'");
await run("(()=>{const el=document.querySelector('textarea');Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,'DEV ONLY scoped check');el.dispatchEvent(new Event('input',{bubbles:true}));})()");
await run("(()=>{const el=document.querySelector('input[type=tel]');Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,'0000000000');el.dispatchEvent(new Event('input',{bubbles:true}));})()");
await run("document.querySelector('main form button').click()");
await until("document.querySelector('main form button')?.textContent==='Confirm COD order'");
assert(await run("document.body.innerText.includes('DEV ONLY - Garden bowl') && document.body.innerText.includes('DEV ONLY - North')"));
await go('/r/second-demo/cart');
await until("document.body.innerText.includes('DEV ONLY - Spiced rice')");
assert.equal((await fetch(origin+'/r/missing')).status,404);
console.log('Scoped storefront menus, cart isolation and tenant-specific COD quote passed.');
await go('/login');
await run("(()=>{for(const [name,value] of [['username','second-owner'],['password',"+JSON.stringify(fs.readFileSync('backend/.local/second-owner.password','utf8').trim())+"]]){const el=document.querySelector('input[name='+name+']');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,value);el.dispatchEvent(new Event('input',{bubbles:true}));}document.querySelector('form').requestSubmit()})()");
await until("location.pathname==='/staff' && document.querySelector('#restaurant-settings input')?.value==='DEV ONLY - Spice Corner'");
for(const [width,height,mobile] of [[375,812,true],[1440,900,false]]){
 await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
 assert(await run("document.documentElement.scrollWidth<=innerWidth"));
 assert.equal(await run("document.querySelector('#restaurant-settings input')?.value"),'DEV ONLY - Spice Corner');
}
console.log('Owner restaurant settings layout passed at 375px and 1440px');
console.log('All dish images use local menu URLs. Four responsive column-count checks passed.');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{clearTimeout(timeout);server.kill();browser.kill();});
