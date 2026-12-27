// Automatic backup. Reads the app's list and writes a dated copy to a folder the person chose.
// Chrome and Edge on a computer: writes to the folder. Other browsers: one download a day.
// It never writes an empty list, never deletes files, and never changes the app's own data.
function autoBackup({prefix,snapshot,mount,before,hide}){
  const day=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`};
  const LS=prefix+'-auto-backup',canFolder='showDirectoryPicker' in window;
  let st={};try{st=JSON.parse(localStorage.getItem(LS))||{}}catch(e){}
  const keep=()=>{try{localStorage.setItem(LS,JSON.stringify(st))}catch(e){}};
  const db=(mode,fn)=>new Promise((ok,no)=>{const o=indexedDB.open(prefix+'-auto-backup',1);o.onupgradeneeded=()=>o.result.createObjectStore('kv');o.onerror=()=>no(o.error);o.onsuccess=()=>{const t=o.result.transaction('kv',mode),r=fn(t.objectStore('kv'));t.oncomplete=()=>{o.result.close();ok(r.result)};t.onerror=()=>{o.result.close();no(t.error)}}});
  let dir=null,timer=0,running=false,again=false;
  const box=document.createElement('div');box.id='autoBackup';box.style.cssText='margin:18px 0';
  box.innerHTML='<h3 style="margin:0 0 8px;font-size:20px">Automatic backup</h3><p role="status" style="margin:0 0 10px"></p><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button"></button><button type="button">Turn off</button></div>';
  mount.insertBefore(box,before||null);
  const msg=box.querySelector('p'),[main,off]=box.querySelectorAll('button');
  const alertBar=document.createElement('div');alertBar.hidden=true;alertBar.setAttribute('role','status');
  alertBar.style.cssText='position:fixed;left:12px;right:12px;bottom:12px;z-index:50;max-width:560px;margin:auto;padding:12px 14px;border-radius:12px;background:#271a2d;color:#fff;box-shadow:0 4px 20px #0006;align-items:center;gap:12px;font-size:15px';
  alertBar.innerHTML='<span style="flex:1">Automatic backup is paused.</span><button type="button" style="background:#fff;color:#271a2d;border:0;border-radius:8px;min-height:44px;padding:8px 14px;font-weight:600">Resume</button>';
  document.body.append(alertBar);
  const show=(state,extra)=>{
    const on=!!st.mode,last=st.last?` Last saved ${new Date(st.last).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}.`:'';
    off.hidden=!on;main.hidden=state==='ok'&&st.mode==='download';alertBar.hidden=state!=='paused';alertBar.style.display=state==='paused'?'flex':'none';
    main.textContent=state==='paused'?'Resume backup':!on?(canFolder?'Choose a backup folder':'Turn on daily download'):'Change folder';
    msg.textContent=extra||(state==='paused'?'Paused. Your browser needs your OK to use the folder again.'
      :!on?(canFolder?'Off. Choose a folder once, and every change is saved there as a file you keep.':'Off. This browser can’t save to a folder by itself. It can download one backup a day instead. Chrome or Edge on a computer saves every change.')
      :st.mode==='folder'?`On. Every change is saved to “${st.folder}”, one file per day.${last}`:`On. Downloads one backup a day, when your list has changed.${last}`);
    if(hide)hide.style.display=on&&state==='ok'&&st.last?'none':'';
  };
  async function run(){
    if(running){again=true;return}
    const s=snapshot();if(!st.mode||!s||s.empty)return;
    if(st.sig===s.sig&&st.day===day())return;
    if(st.mode==='download'&&(st.day===day()||st.sig===s.sig))return;
    running=true;const name=`${prefix}-${day()}.json`;
    try{
      if(st.mode==='folder'){
        if(!dir||await dir.queryPermission({mode:'readwrite'})!=='granted'){show('paused');return}
        const w=await(await dir.getFileHandle(name,{create:true})).createWritable();
        try{await w.write(s.text);await w.close()}catch(e){try{await w.abort()}catch(_){}throw e}
      }else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([s.text],{type:'application/json'}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),9000)}
      st.sig=s.sig;st.day=day();st.last=Date.now();keep();show('ok');
    }catch(e){show('error',e&&e.name==='NotFoundError'?'The backup folder was moved or deleted. Choose it again.':'The last backup didn’t save. Choose the folder again, or download a backup yourself.')}
    finally{running=false;if(again){again=false;changed()}}
  }
  const changed=()=>{clearTimeout(timer);timer=setTimeout(run,1500)};
  async function resume(){try{if(dir&&await dir.requestPermission({mode:'readwrite'})==='granted'){st.sig='';show('ok');await run();return}}catch(e){}show('paused')}
  async function choose(){
    if(!canFolder){st={mode:'download'};keep();show('ok');return run()}
    let d;try{d=await showDirectoryPicker({id:prefix,mode:'readwrite'})}catch(e){if(e&&e.name!=='AbortError')show('error','That folder can’t be used. Try a new folder inside Documents.');return}
    dir=d;st={mode:'folder',folder:d.name};keep();try{await db('readwrite',k=>k.put(d,'dir'))}catch(e){}
    const s=snapshot();show('ok',!s||s.empty?`On, using “${d.name}”. Your list is empty, so nothing is saved yet.`:'');await run();
  }
  main.onclick=()=>main.textContent==='Resume backup'?resume():choose();alertBar.querySelector('button').onclick=resume;
  off.onclick=async()=>{st={};dir=null;keep();try{await db('readwrite',k=>k.delete('dir'))}catch(e){}show('off')};
  (async()=>{
    if(st.mode==='folder'){try{dir=await db('readonly',k=>k.get('dir'))}catch(e){}
      if(!dir){show('error','The backup folder needs choosing again.');return}
      if(await dir.queryPermission({mode:'readwrite'})!=='granted'){show('paused');return}}
    show(st.mode?'ok':'off');run();
  })();
  addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(timer);run()}});
  return {changed};
}
{
  const KEY='rx-tracker-v1',$=i=>document.getElementById(i);
  // Same shape as the app's own backup file, so "Restore from backup" can open it. The passcode is left out.
  const snapshot=()=>{try{const d=JSON.parse(localStorage.getItem(KEY));if(!d||!Array.isArray(d.rxs))return null;const set={...d.set};delete set.pin;const {filter,dirty,lastBackup,...rest}=set;
    return {empty:!d.rxs.length,sig:JSON.stringify([d.rxs,rest,d.dir]),text:JSON.stringify({app:'rx-tracker',v:2,saved:new Date().toISOString(),rxs:d.rxs,set,dir:d.dir},null,2)}}catch(e){return null}};
  const row=$('expBtn').closest('.row'),auto=autoBackup({prefix:'rx-backup',snapshot,mount:row.parentElement,before:$('storeNote').nextSibling,hide:$('nudge')});
  const put=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){const r=put.call(this,k,v);if(k===KEY)auto.changed();return r};
}
