import {initializeApp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,GoogleAuthProvider,signInWithPopup,sendPasswordResetEmail,updateProfile,signOut} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import {initializeFirestore,persistentLocalCache,persistentMultipleTabManager,collection,doc,setDoc,deleteDoc,onSnapshot,serverTimestamp,writeBatch,updateDoc} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
import {firebaseConfig} from './firebase-config.js';
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=initializeFirestore(app,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})});
const $=id=>document.getElementById(id), report=e=>toast(e?.message||String(e)), run=fn=>async e=>{e?.preventDefault();try{await fn(e)}catch(err){report(err)}};
let user,unsub,active,timer,dirty=false,rows=[],generation=0, categories=[],unsubCategories,filter="all";

let toastTimer, messageResolve, selectionRange;
function toast(message){const el=$('status');el.textContent=message;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,3000)}
function ask(title, text='', value=null, action='Continue'){if(messageResolve)return Promise.resolve(null);$('messageTitle').textContent=title;$('messageText').textContent=text;$('messageLabel').hidden=value===null;$('messageInput').value=value??'';$('messageOK').textContent=action;$('messageDialog').showModal();return new Promise(resolve=>{messageResolve=resolve;if(value!==null)$('messageInput').focus()})}
function finishMessage(ok){const resolve=messageResolve;messageResolve=null;const value=$('messageLabel').hidden?true:$('messageInput').value.trim();$('messageDialog').close();resolve?.(ok?value:null)}
$('messageForm').onsubmit=e=>{e.preventDefault();finishMessage(true)};$('messageCancel').onclick=()=>finishMessage(false);$('messageDialog').oncancel=e=>{e.preventDefault();finishMessage(false)};
const allowed=new Set(['DIV','P','BR','B','STRONG','I','EM','U','S','STRIKE','H2','H3','UL','OL','LI','SPAN','BUTTON']);
function cleanHTML(html){const t=document.createElement('template');t.innerHTML=html;const out=document.createElement('div');function copy(node,parent){if(node.nodeType===3){parent.append(document.createTextNode(node.textContent));return}if(node.nodeType!==1)return;if(['SCRIPT','STYLE','IFRAME','OBJECT'].includes(node.tagName))return;if(!allowed.has(node.tagName)){for(const child of node.childNodes)copy(child,parent);return}if(node.tagName==='BUTTON'){if(!node.hasAttribute('data-check'))return;const b=document.createElement('button');b.type='button';b.dataset.check=node.dataset.check==='1'?'1':'0';b.contentEditable='false';b.textContent=b.dataset.check==='1'?'☑':'☐';b.setAttribute('aria-label','Toggle checklist item');b.setAttribute('aria-pressed',String(b.dataset.check==='1'));parent.append(b);return}const el=document.createElement(node.tagName.toLowerCase());for(const child of node.childNodes)copy(child,el);parent.append(el)}for(const n of t.content.childNodes)copy(n,out);return out.innerHTML}
const plain=()=>$('content').innerText.replace(/[☐☑]/g,'').trim();
function wordCount(){const t=plain();$('words').textContent=(t?t.split(/\s+/).length:0)+' words'}
document.addEventListener('selectionchange',()=>{const s=getSelection();if(s?.rangeCount&&$('content').contains(s.anchorNode)&&$('content').contains(s.focusNode))selectionRange=s.getRangeAt(0).cloneRange()});
function restoreSelection(){const ed=$('content');ed.focus();const s=getSelection();if(selectionRange&&ed.contains(selectionRange.commonAncestorContainer)){s.removeAllRanges();s.addRange(selectionRange)}else{const r=document.createRange();r.selectNodeContents(ed);r.collapse(false);s.removeAllRanges();s.addRange(r)}}
for(const b of document.querySelectorAll('[data-format],#checklist'))b.addEventListener('pointerdown',e=>e.preventDefault());
for(const b of document.querySelectorAll('[data-format]'))b.onclick=()=>{restoreSelection();document.execCommand('styleWithCSS',false,false);const cmd=b.dataset.format;document.execCommand(cmd==='heading'?'formatBlock':cmd,false,cmd==='heading'?'h2':null);wordCount();changed()};
$('checklist').onclick=()=>{restoreSelection();document.execCommand('insertHTML',false,'<div><button type="button" data-check="0" contenteditable="false" aria-label="Toggle checklist item" aria-pressed="false">☐</button> &nbsp;</div>');wordCount();changed()};
$('content').addEventListener('click',e=>{const b=e.target.closest('button[data-check]');if(!b)return;e.preventDefault();b.dataset.check=b.dataset.check==='1'?'0':'1';b.textContent=b.dataset.check==='1'?'☑':'☐';b.setAttribute('aria-pressed',String(b.dataset.check==='1'));changed()});
$('content').addEventListener('paste',e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'));wordCount();changed()});
$('content').addEventListener('drop',e=>e.preventDefault());
$('content').addEventListener('input',wordCount);
$('links').onclick=()=>{const list=$('linkList');list.replaceChildren();const found=[...new Set(plain().match(/https?:\/\/[^\s<>]+|[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi)||[])];for(const value of found){const link=document.createElement('a');link.textContent=value;link.href=/^https?:/i.test(value)?value:'mailto:'+value;link.target='_blank';link.rel='noopener noreferrer';list.append(link)}if(!found.length)list.textContent='No links found.';$('linkDialog').showModal()};$('linkClose').onclick=()=>$('linkDialog').close();


const palette=['default','sand','sage','mist','rose','lavender'];
const safeColor=c=>palette.includes(c)?c:'default';
const defaults={theme:'system',layout:'list',density:'normal',sort:'updated'};
let prefs={...defaults},unsubPrefs;
const media=matchMedia('(prefers-color-scheme: dark)');
function applyPrefs(){const dark=prefs.theme==='dark'||prefs.theme==='system'&&media.matches;document.documentElement.dataset.theme=dark?'dark':'light';document.querySelector('meta[name="theme-color"]').content=dark?'#191b21':'#f2f2f7';$('notes').dataset.layout=prefs.layout;$('notes').dataset.density=prefs.density;$('layout').setAttribute('aria-pressed',String(prefs.layout==='grid'));$('layout').textContent=prefs.layout==='grid'?'☰':'▦';$('theme').value=prefs.theme;$('layoutChoice').value=prefs.layout;$('density').value=prefs.density;$('sort').value=prefs.sort}
function prefRef(){return doc(db,'jotly_users',user.uid,'settings','appearance')}
function setPref(key,value){prefs[key]=value;applyPrefs();render();if(user)setDoc(prefRef(),{[key]:value},{merge:true}).catch(report)}
function normalizePrefs(d){return {theme:['system','light','dark'].includes(d.theme)?d.theme:'system',layout:d.layout==='grid'?'grid':'list',density:d.density==='compact'?'compact':'normal',sort:['updated','created','title'].includes(d.sort)?d.sort:'updated'}}
media.addEventListener('change',applyPrefs);
$('appearance').onclick=()=>{$('drawer').close();$('appearanceDialog').showModal()};
$('appearanceClose').onclick=()=>$('appearanceDialog').close();
$('theme').onchange=()=>setPref('theme',$('theme').value);
$('layoutChoice').onchange=()=>setPref('layout',$('layoutChoice').value);
$('density').onchange=()=>setPref('density',$('density').value);
$('layout').onclick=()=>setPref('layout',prefs.layout==='grid'?'list':'grid');
function paintEditor(){ $('content').dataset.color=safeColor($('noteColor').value) }
$('noteColor').onchange=()=>{paintEditor();changed()};
applyPrefs();

const notes=()=>collection(db,'jotly_users',user.uid,'notes');
const show=screen=>['auth','home','editor'].forEach(id=>$(id).hidden=id!==screen);
const titleFor=(t,c)=>t.trim()||c.trim().split('\n')[0].slice(0,100)||'Untitled';
const cats=()=>collection(db,'jotly_users',user.uid,'categories');
const catName=id=>categories.find(c=>c.id===id)?.name||'';
const tagsFor=()=>[...new Set($('tags').value.split(',').map(t=>t.trim()).filter(Boolean))].slice(0,30);

let selecting=false,selected=new Set(),visibleIds=[],actionId=null,moveIds=[];
function selectionUI(){ $('selectMode').setAttribute('aria-pressed',String(selecting));$('selectMode').textContent=selecting?'Cancel':'Select';$('bulkBar').hidden=!selecting;$('add').hidden=selecting;$('selectedCount').textContent=selected.size+' selected';$('bulkCategory').disabled=!selected.size }
function endSelection(){selecting=false;selected.clear();render()}
function toggleSelected(id){if(selected.has(id))selected.delete(id);else selected.add(id);render()}
$('selectMode').onclick=()=>{if(selecting)endSelection();else{selecting=true;render()}};
$('bulkDone').onclick=endSelection;
$('bulkAll').onclick=()=>{const all=visibleIds.every(id=>selected.has(id));for(const id of visibleIds)all?selected.delete(id):selected.add(id);render()};
function actions(id){if(!user)return;const n=rows.find(x=>x.id===id);if(!n)return;actionId=id;$('actionTitle').textContent=n.title||'Untitled';$('actionPin').textContent=n.isPinned?'Unpin':'Pin';$('actionFavorite').textContent=n.isFavorite?'Remove favorite':'Favorite';$('actionSheet').showModal()}
function takeAction(){const n=rows.find(x=>x.id===actionId);$('actionSheet').close();actionId=null;return n}
function patchNote(n,fields){if(!n||!user)return;updateDoc(doc(notes(),n.id),{...fields,updatedAt:serverTimestamp()}).then(()=>toast('Note updated')).catch(report)}
$('actionPin').onclick=()=>{const n=takeAction();if(n)patchNote(n,{isPinned:!n.isPinned})};
$('actionFavorite').onclick=()=>{const n=takeAction();if(n)patchNote(n,{isFavorite:!n.isFavorite})};
$('actionDuplicate').onclick=()=>{const n=takeAction();if(!n||!user)return;const data={title:(n.title||'Untitled')+' (copy)',content:n.content||'',type:n.type||'note',color:safeColor(n.color),categoryId:n.categoryId||null,tags:n.tags||[],isPinned:false,isFavorite:false,createdAt:serverTimestamp(),updatedAt:serverTimestamp(),schemaVersion:2};if(typeof n.richHtml==='string')data.richHtml=cleanHTML(n.richHtml);setDoc(doc(notes()),data).then(()=>toast('Note duplicated')).catch(report)};
$('actionSelect').onclick=()=>{const n=takeAction();if(n){selecting=true;selected.add(n.id);render()}};
$('actionDelete').onclick=run(async()=>{const n=takeAction(),uid=user?.uid;if(!n||!uid||!await ask('Delete note?','This permanently deletes the note.',null,'Delete')||user?.uid!==uid)return;deleteDoc(doc(notes(),n.id)).then(()=>toast('Note deleted')).catch(report)});
$('actionClose').onclick=()=>{$('actionSheet').close();actionId=null};
function move(ids){if(!ids.length)return;moveIds=[...ids];const s=$('moveCategory');s.replaceChildren(new Option('Uncategorized',''));for(const c of categories)s.add(new Option(c.name,c.id));$('moveSheet').showModal()}
$('actionMove').onclick=()=>{const n=takeAction();if(n)move([n.id])};
$('bulkCategory').onclick=()=>move([...selected]);
$('moveClose').onclick=()=>{$('moveSheet').close();moveIds=[]};
$('moveConfirm').onclick=()=>{if(!user)return;const ids=moveIds.filter(id=>rows.some(n=>n.id===id));const categoryId=$('moveCategory').value||null;if(categoryId&&!categories.some(c=>c.id===categoryId))return toast('Category no longer exists.');const jobs=[];for(let i=0;i<ids.length;i+=400){const batch=writeBatch(db);for(const id of ids.slice(i,i+400))batch.update(doc(notes(),id),{categoryId,updatedAt:serverTimestamp()});jobs.push(batch.commit())}$('moveSheet').close();moveIds=[];endSelection();Promise.all(jobs).then(()=>toast('Notes moved')).catch(report)};
function bindGestures(b,id){let start=null,timer=null,suppress=false;const cancel=()=>{clearTimeout(timer);timer=null};b.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;suppress=false;start={x:e.clientX,y:e.clientY};if(!selecting)timer=setTimeout(()=>{suppress=true;start=null;actions(id)},500)});b.addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>12)cancel()});b.addEventListener('pointerup',e=>{cancel();if(start&&!selecting&&Math.abs(e.clientX-start.x)>55&&Math.abs(e.clientY-start.y)<30){suppress=true;actions(id)}start=null});b.addEventListener('pointercancel',()=>{cancel();start=null});b.addEventListener('pointerleave',()=>{cancel();start=null});b.addEventListener('contextmenu',e=>{e.preventDefault();cancel();start=null;suppress=true;if(!selecting&&!$('actionSheet').open)actions(id)});b.onclick=()=>{if(suppress){suppress=false;return}if(selecting)toggleSelected(id);else{const n=rows.find(x=>x.id===id);if(n)open(n)}}}
$('newNote').onclick=()=>{$('newSheet').close();open()};
$('newChecklist').onclick=()=>{$('newSheet').close();open();active.type='checklist';$('content').innerHTML=cleanHTML('<div><button data-check="0">☐</button> &nbsp;</div>');selectionRange=null;restoreSelection();wordCount();changed()};
$('newClose').onclick=()=>$('newSheet').close();


let personalTemplates=[],unsubTemplates;
const templates=()=>collection(db,'jotly_users',user.uid,'templates');
const checkRow=t=>'<div><button data-check="0">☐</button> '+t+'</div>';
const builtins=[
 {title:'Meeting notes',richHtml:'<h2>Agenda</h2><p> </p><h2>Discussion</h2><p> </p><h2>Decisions</h2><p> </p><h2>Action items</h2>'+checkRow('Action · Owner · Due date')},
 {title:'Daily journal',richHtml:'<h2>Today I feel</h2><p> </p><h2>Highlights</h2><p> </p><h2>What I learned</h2><p> </p><h2>Tomorrow</h2><p> </p>'},
 {title:'Shopping list',type:'checklist',richHtml:checkRow('Groceries')+checkRow('Household')+checkRow('Other')},
 {title:'Brainstorm',richHtml:'<h2>Goal</h2><p> </p><h2>Ideas</h2><ul><li> </li></ul><h2>Next steps</h2><p> </p>'},
 {title:'Daily planner',richHtml:'<h2>Top priorities</h2>'+checkRow('Priority 1')+checkRow('Priority 2')+checkRow('Priority 3')+'<h2>Schedule</h2><p> </p>'},
 {title:'Reusable checklist',type:'checklist',richHtml:checkRow('Item 1')+checkRow('Item 2')+checkRow('Item 3')}
];
function resetChecks(html){const t=document.createElement('template');t.innerHTML=cleanHTML(html);for(const b of t.content.querySelectorAll('button[data-check]')){b.dataset.check='0';b.textContent='☐';b.setAttribute('aria-pressed','false')}return t.innerHTML}
function templateData(n){const data={title:n.title||'Untitled',content:n.content||'',type:n.type||'note',color:safeColor(n.color),categoryId:n.categoryId||null,tags:Array.isArray(n.tags)?n.tags:[]};if(typeof n.richHtml==='string')data.richHtml=resetChecks(n.richHtml);return data}
function useTemplate(n){if(!user)return;$('templateSheet').close();endSelection();const data=templateData(n);open({...data,id:doc(notes()).id});changed()}
async function saveTemplate(n){const uid=user?.uid;if(!uid)return;const data=templateData(n);const name=await ask('Save as template','Create a reusable copy. Checklist items will start unchecked.',data.title.slice(0,100),'Save');if(!name||user?.uid!==uid)return;setDoc(doc(templates()),{...data,title:name,createdAt:serverTimestamp(),updatedAt:serverTimestamp()}).then(()=>toast('Template saved')).catch(report)}
function renderTemplates(){const list=$('templateList');list.replaceChildren();const q=$('templateSearch').value.trim().toLowerCase();for(const [label,items] of [['My templates',personalTemplates],['Ready-made',builtins]]){const heading=document.createElement('small');heading.className='sectionLabel';heading.textContent=label;list.append(heading);const matches=items.filter(n=>(n.title||'').toLowerCase().includes(q));if(!matches.length){const p=document.createElement('p');p.className='empty';p.textContent='No templates here.';list.append(p)}for(const n of matches){const row=document.createElement('div');row.className='templateRow';const use=document.createElement('button');use.textContent=n.title;use.onclick=()=>useTemplate(n);row.append(use);if(n.id){const rename=document.createElement('button');rename.textContent='✎';rename.setAttribute('aria-label','Rename '+n.title);rename.onclick=run(async()=>{const uid=user?.uid;const name=await ask('Rename template','',n.title,'Save');if(name&&uid&&user?.uid===uid)updateDoc(doc(templates(),n.id),{title:name,updatedAt:serverTimestamp()}).catch(report)});const del=document.createElement('button');del.textContent='×';del.setAttribute('aria-label','Delete '+n.title);del.onclick=run(async()=>{const uid=user?.uid;if(await ask('Delete template?','Notes created from it will remain.',null,'Delete')&&uid&&user?.uid===uid)deleteDoc(doc(templates(),n.id)).then(()=>toast('Template deleted')).catch(report)});row.append(rename,del)}list.append(row)}}}
function showTemplates(){if(!user)return;$('templateSearch').value='';renderTemplates();$('templateSheet').showModal()}
$('newTemplate').onclick=()=>{$('newSheet').close();showTemplates()};
$('templatesMenu').onclick=()=>{$('drawer').close();showTemplates()};
$('templateClose').onclick=()=>$('templateSheet').close();
$('templateSearch').oninput=renderTemplates;
$('actionTemplate').onclick=run(async()=>{const n=takeAction();if(n)await saveTemplate(n)});
$('editorTemplate').onclick=run(async()=>{if(!active)return;const content=plain(),title=$('title').value;if(!content&&!title.trim())return toast('Write something first.');await saveTemplate({title:titleFor(title,content),content,richHtml:$('content').innerHTML,type:active.type,color:$('noteColor').value,categoryId:$('category').value,tags:tagsFor()})});

function render(){
 const list=$('notes');list.replaceChildren();
 const chips=$('chips');chips.replaceChildren();
 for(const [id,label] of [['all','All'],['favorite','Favorites'],['none','Uncategorized'],...categories.map(c=>['cat:'+c.id,c.name])]){
 const b=document.createElement('button');b.textContent=label;if(id.startsWith('cat:'))b.dataset.color=safeColor(categories.find(c=>c.id===id.slice(4))?.color);b.setAttribute('aria-pressed',String(filter===id));b.onclick=()=>{filter=id;render()};chips.append(b)}
 const q=$('search').value.trim().toLowerCase();
 const visible=rows.filter(n=>!n.isDeleted&&!n.isArchived&&(filter==='all'||filter==='favorite'&&n.isFavorite||filter==='none'&&!catName(n.categoryId)||filter==='cat:'+n.categoryId)&&[n.title,n.content,catName(n.categoryId),...(n.tags||[])].join(' ').toLowerCase().includes(q));
 const time=(n,k)=>n[k]?.toMillis?.()||0;
 visible.sort((a,b)=>Number(!!b.isPinned)-Number(!!a.isPinned)||($('sort').value==='title'?(a.title||'').localeCompare(b.title||''):time(b,$('sort').value==='created'?'createdAt':'updatedAt')-time(a,$('sort').value==='created'?'createdAt':'updatedAt')));
 visibleIds=visible.map(n=>n.id);selectionUI();let last;
 for(const n of visible){const group=n.isPinned?'Pinned':'Notes';if(group!==last){const label=document.createElement('small');label.className='sectionLabel';label.textContent=group;list.append(label);last=group}const b=document.createElement('button');b.className='note';b.dataset.color=safeColor(n.color);const h=document.createElement('strong'),p=document.createElement('p'),m=document.createElement('small');h.textContent=(n.isFavorite?'★ ':'')+(n.title||'Untitled');p.textContent=n.content||'';m.textContent=[catName(n.categoryId),...(n.tags||[]).map(t=>'#'+t)].filter(Boolean).join(' · ');b.append(h,p,m);if(selecting){b.dataset.selected=String(selected.has(n.id));b.setAttribute('aria-pressed',String(selected.has(n.id)))}bindGestures(b,n.id);const wrap=document.createElement('div');wrap.className='noteWrap';wrap.append(b);if(!selecting){const more=document.createElement('button');more.className='noteMore';more.textContent='⋯';more.setAttribute('aria-label','Actions for '+(n.title||'Untitled'));more.onclick=()=>actions(n.id);wrap.append(more)}list.append(wrap)}
 if(!visible.length){const p=document.createElement('p');p.className='empty';p.textContent=q?'No matching notes.':'No notes here yet.';list.append(p)}
}
function categoryOptions(value){const s=$('category');s.replaceChildren(new Option('Uncategorized',''));for(const c of categories)s.add(new Option(c.name,c.id));s.value=value||''}
function toggles(){for(const [id,key] of [['pin','isPinned'],['favorite','isFavorite']])$(id).setAttribute('aria-pressed',String(!!active?.[key]))}
function open(n){active=n?{...n}:{id:doc(notes()).id};dirty=false;$('title').value=active.title||'';selectionRange=null;if(typeof active.richHtml==='string')$('content').innerHTML=cleanHTML(active.richHtml);else $('content').textContent=active.content||'';wordCount();$('tags').value=(active.tags||[]).join(', ');categoryOptions(active.categoryId);$('noteColor').value=safeColor(active.color);paintEditor();toggles();$('saveState').textContent='';show('editor');$('content').focus()}
function changed(){dirty=true;$('saveState').textContent='Editing…';clearTimeout(timer);timer=setTimeout(save,500)}
for(const [id,key] of [['pin','isPinned'],['favorite','isFavorite']])$(id).onclick=()=>{if(!active)return;active[key]=!active[key];toggles();changed()};
$('category').onchange=changed;$('tags').oninput=changed;$('search').oninput=render;$('sort').onchange=()=>setPref('sort',$('sort').value);
function renderCategories(){const list=$('categoryList');list.replaceChildren();for(const c of categories){const row=document.createElement('div');row.className='line';const label=document.createElement('span');label.textContent=c.name;const color=document.createElement('select');color.setAttribute('aria-label','Color for '+c.name);for(const v of palette)color.add(new Option(v[0].toUpperCase()+v.slice(1),v));color.value=safeColor(c.color);color.onchange=()=>setDoc(doc(cats(),c.id),{color:color.value},{merge:true}).catch(report);const rename=document.createElement('button');rename.textContent='Rename';rename.onclick=run(async()=>{const name=await ask('Rename category','',c.name,'Save');if(name&&name.length<=60)setDoc(doc(cats(),c.id),{name},{merge:true}).catch(report)});const del=document.createElement('button');del.textContent='Delete';del.onclick=run(async()=>{if(!await ask('Delete category?','Notes will remain.',null,'Delete'))return;if(filter==='cat:'+c.id)filter='all';deleteDoc(doc(cats(),c.id)).catch(report)});row.append(label,color,rename,del);list.append(row)}}
$('manage').onclick=()=>{$('categoriesDialog').showModal();renderCategories()};$('categoryClose').onclick=()=>$('categoriesDialog').close();
$('categoryForm').onsubmit=run(()=>{const name=$('categoryName').value.trim();if(!name)return toast('Enter a category name.');if(categories.some(c=>c.name.toLowerCase()===name.toLowerCase()))return toast('Category already exists.');setDoc(doc(cats()),{name,color:safeColor($('categoryColor').value),createdAt:serverTimestamp()}).catch(report);$('categoryName').value=''});
function save(){clearTimeout(timer);if(!dirty||!active||!user)return;dirty=false;const t=$('title').value,c=plain();if(!t.trim()&&!c.trim()&&!active.createdAt)return;const ref=doc(notes(),active.id),g=generation;const data={title:titleFor(t,c),content:c,richHtml:cleanHTML($('content').innerHTML),type:active.type||'note',color:safeColor($('noteColor').value),categoryId:$('category').value||null,tags:tagsFor(),isPinned:!!active.isPinned,isFavorite:!!active.isFavorite,updatedAt:serverTimestamp(),schemaVersion:2};if(!active.createdAt){data.createdAt=serverTimestamp();active.createdAt=true} $('saveState').textContent='Saved locally / syncing';setDoc(ref,data,{merge:true}).then(()=>{if(g===generation&&active?.id===ref.id&&!dirty)$('saveState').textContent='Synced'}).catch(report)}
for(const id of ['title','content'])$(id).addEventListener('input',()=>{dirty=true;$('saveState').textContent='Editing…';clearTimeout(timer);timer=setTimeout(save,500)});
$('back').onclick=()=>{save();active=null;show('home')};$('add').onclick=()=>$('newSheet').showModal();$('remove').onclick=async()=>{const target=active?.id;if(!target||!await ask('Delete note?','This permanently deletes the note.',null,'Delete')||active?.id!==target)return;clearTimeout(timer);dirty=false;const ref=doc(notes(),active.id);active=null;show('home');deleteDoc(ref).catch(report)};
$('quick').onsubmit=run(()=>{const c=$('jot').value.trim();if(!c)return;const ref=doc(notes());$('jot').value='';setDoc(ref,{title:titleFor('',c),content:c,type:'note',createdAt:serverTimestamp(),updatedAt:serverTimestamp(),schemaVersion:1}).catch(report)});
$('login').onsubmit=run(()=>{if(!$('email').validity.valid||!$('password').value)throw Error('Enter a valid email and password.');return signInWithEmailAndPassword(auth,$('email').value,$('password').value)});
$('register').onclick=run(async()=>{const cred=await createUserWithEmailAndPassword(auth,$('email').value,$('password').value);const n=await ask('Your name','How should Jotly greet you?','','Save');if(n?.trim()){await updateProfile(cred.user,{displayName:n.trim()});$('hello').textContent='Hello, '+n.trim()}});
$('google').onclick=run(()=>signInWithPopup(auth,new GoogleAuthProvider()));
$('reset').onclick=run(async()=>{if(!$('email').value)throw Error('Enter your email first.');await sendPasswordResetEmail(auth,$('email').value);report('Password reset email sent.')});
onAuthStateChanged(auth,u=>{generation++;clearTimeout(timer);dirty=false;active=null;unsub?.();unsubCategories?.();unsubPrefs?.();unsubTemplates?.();personalTemplates=[];$('templateSheet').close();prefs={...defaults};applyPrefs();$('appearanceDialog').close();user=u;selecting=false;selected.clear();actionId=null;moveIds=[];for(const id of ['newSheet','actionSheet','moveSheet'])$(id).close();rows=[];categories=[];filter='all';$('search').value='';$('categoriesDialog').close();render();$('drawer').close();if(!u){show('auth');return} $('hello').textContent='Hello, '+(u.displayName||'there');show('home');unsubTemplates=onSnapshot(templates(),snap=>{personalTemplates=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(a.title||'').localeCompare(b.title||''));if($('templateSheet').open)renderTemplates()},report);unsubPrefs=onSnapshot(prefRef(),snap=>{prefs=normalizePrefs(snap.data()||{});applyPrefs();render()},report);unsubCategories=onSnapshot(cats(),snap=>{categories=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>a.name.localeCompare(b.name));if(active)categoryOptions($('category').value);renderCategories();render()},report);unsub=onSnapshot(notes(),{includeMetadataChanges:true},snap=>{rows=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.updatedAt?.toMillis?.()||0)-(a.updatedAt?.toMillis?.()||0));render();$('sync').textContent=snap.metadata.hasPendingWrites?'Pending sync':snap.metadata.fromCache?'Offline / cached':'Synced'},report)});
$('menu').onclick=()=>{if(user)$('drawer').showModal();else $('guide').showModal()};$('close').onclick=()=>$('drawer').close();$('drawer').onclick=e=>{if(e.target===$('drawer'))$('drawer').close()};$('logout').onclick=run(async()=>{save();await signOut(auth)});$('name').onclick=run(async()=>{$('drawer').close();const n=await ask('Your name','',user.displayName||'','Save');if(n?.trim()){await updateProfile(user,{displayName:n.trim()});$('hello').textContent='Hello, '+n.trim()}});$('install').onclick=()=>{$('drawer').close();$('guide').showModal()};$('guideClose').onclick=()=>$('guide').close();$('refresh').onclick=run(async()=>{save();const r=await navigator.serviceWorker?.getRegistration();await r?.update();location.reload()});document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});window.addEventListener('pagehide',save);if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(report);