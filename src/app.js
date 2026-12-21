// Standalone UI. The model and storage modules have no dependency on the DOM.
import * as M from './model.js';
import * as S from './storage.js';
const $=id=>document.getElementById(id), app=$('app'), dialog=$('dialog');
let db, storageBlocked=false, view='Overview', selected=null, query='', filter='All', status='All', preview=false;
const collapsed=new Set();
try {db=S.load();} catch(e){storageBlocked=true;db=M.initial();$('notice').textContent='Could not read saved data: '+e.message+' Restore a backup before making changes.';}
function persist(){try{if(storageBlocked)throw Error('Existing stored data could not be read; restore a valid backup before overwriting it.');S.save(db);$('notice').textContent='';return true;}catch(e){$('notice').textContent='Not saved: '+e.message+'. Export a backup now; your in-memory changes are still available.';return false;}}
function el(tag,props={},...children){
 const n=document.createElement(tag);
 for(const [k,v] of Object.entries(props)){
  if(k.startsWith('on'))n.addEventListener(k.slice(2),v);
  else if(k==='class')n.className=v;
  else if(k==='text')n.textContent=v;
  else if(k==='style')Object.assign(n.style,v);
  else if(k in n)n[k]=v;
  else n.setAttribute(k,v);
 }
 for(const c of children.flat(Infinity))if(c!=null)n.append(c instanceof Node?c:document.createTextNode(String(c)));return n;
}
const button=(text,on,cls='')=>el('button',{text,onclick:on,class:cls,type:'button'});
const div=(cls,...children)=>el('div',{class:cls},...children);
const muted=t=>el('span',{class:'muted',text:t});
const title=(t,tools=[])=>div('top',el('h1',{text:t}),div('toolbar',tools));
const empty=t=>div('empty',t);
const options=(items,value,on)=>{const n=el('select',{onchange:e=>on(e.target.value)});items.forEach(x=>n.append(el('option',{value:typeof x==='string'?x:x.value,text:typeof x==='string'?x:x.label})));n.value=value;return n;};
const field=(label,input,wide=false)=>{const id='field-'+Math.random().toString(36).slice(2);input.id=id;return div('field'+(wide?' wide':''),el('label',{htmlFor:id,text:label}),input);};
const input=(value,on,placeholder='')=>el('input',{value:value??'',placeholder,onchange:e=>on(e.target.value)});
const area=(value,on,rows=4)=>el('textarea',{value:value??'',rows,onchange:e=>on(e.target.value)});
const navs=['Overview','Gallery Scripts','Conversions','Figures','Research','Development','Notebook'];
function openItem(x){if(!x)return;preview=false;query='';$('search').value='';selected=x.id;status='All';filter='All';view=db.notes.includes(x)?'Notebook':x.type==='Gallery script'?'Gallery Scripts':x.type==='Conversion'?'Conversions':x.type==='Figure'?'Figures':['Research','Experiment'].includes(x.type)?'Research':'Development';render();}
function navigate(v){view=v;query='';$('search').value='';selected=null;filter='All';status='All';render();}
function update(x,k,v){x[k]=v;x.updated=new Date().toISOString();persist();}
function showDialog(heading,contents){dialog.replaceChildren(el('h2',{text:heading}),...contents);if(!dialog.open)dialog.showModal();}
function newRecord(type,link=null){
 const name=el('input',{required:true,placeholder:'Title',ariaLabel:'Title'});
 const select=options(M.TYPES,type,()=>{});
 const form=el('form',{onsubmit:e=>{e.preventDefault();try{const r=M.createRecord(db,select.value,name.value);if(link)M.connect(db,link,r.id);persist();dialog.close();openItem(r);}catch(err){alert(err.message);}}},field('Type',select),field('Title',name),div('toolbar',el('button',{class:'primary',type:'submit',text:'Create'}),button('Cancel',()=>dialog.close())));
 showDialog('New development item',[form]);name.focus();
}
function newNote(type,parent=null){
 const choices=M.allowed[parent?M.get(db,parent)?.type:'root']??[];
 const kind=options(choices,type,()=>{}),name=el('input',{required:true,placeholder:'Title'});
 const form=el('form',{onsubmit:e=>{e.preventDefault();try{const n=M.createNote(db,kind.value,name.value,parent);collapsed.delete(parent);persist();dialog.close();openItem(n);}catch(err){alert(err.message);}}},field('Type',kind),field('Title',name),div('toolbar',el('button',{class:'primary',type:'submit',text:'Create'}),button('Cancel',()=>dialog.close())));
 showDialog('New notebook item',[form]);name.focus();
}
function deleteItem(x){const count=M.descendants(db,x.id).size;if(!confirm('Delete "'+x.title+'"'+(count>1?' and '+(count-1)+' contained items':'')+'? Related items outside this selection will remain.'))return;M.remove(db,x.id);selected=null;persist();render();}
function moveNote(x){const blocked=M.descendants(db,x.id);const choices=[{value:'',label:'Notebook root'},...db.notes.filter(p=>!blocked.has(p.id)&&M.allowed[p.type]?.includes(x.type)).map(p=>({value:p.id,label:p.title+' — '+p.type}))].filter(p=>p.value||x.type==='Notebook');const select=options(choices,x.parent??'',()=>{});showDialog('Move notebook item',[field('Destination',select),div('toolbar',button('Move',()=>{try{M.moveNote(db,x.id,select.value||null);persist();dialog.close();render();}catch(e){alert(e.message);}},'primary'),button('Cancel',()=>dialog.close()))]);}
function linkDialog(x){const existing=new Set(M.related(db,x.id).map(r=>r.id));const choices=[...db.records,...db.notes].filter(r=>r.id!==x.id&&!existing.has(r.id));if(!choices.length){alert('Create another record or notebook page first.');return;}const select=options(choices.map(r=>({value:r.id,label:r.type+' — '+r.title})),choices[0].id,()=>{});showDialog('Link to an existing item',[field('Item',select),div('toolbar',button('Link',()=>{M.connect(db,x.id,select.value);persist();dialog.close();render();},'primary'),button('Cancel',()=>dialog.close()))]);}
function links(x){return div('linklist',el('h3',{text:'Related items'}),M.related(db,x.id).map(r=>div('toolbar',button(r.type+' — '+r.title,()=>openItem(r)),button('Unlink',()=>{db.links=db.links.filter(l=>!(l.includes(x.id)&&l.includes(r.id)));persist();render();}))),div('toolbar',button('Link existing item',()=>linkDialog(x)),button('Create linked item',()=>newRecord(x.type==='Gallery script'?'Conversion':'To-do',x.id))));}
function download(content,name,type='application/json'){const url=URL.createObjectURL(new Blob([content],{type}));const a=el('a',{href:url,download:name});a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function attachments(x){
 const picker=el('input',{type:'file',multiple:true,hidden:true,onchange:async e=>{
  for(const file of e.target.files){if(file.size>2*1024*1024){alert(file.name+' exceeds the 2 MB attachment limit. Link to a local source path instead.');continue;}
   const reader=new FileReader();try{const data=await new Promise((res,rej)=>{reader.onload=()=>res(reader.result);reader.onerror=rej;reader.readAsDataURL(file);});x.attachments.push({name:file.name,data});}catch{alert('Unable to read '+file.name);}
  }x.updated=new Date().toISOString();persist();render();
 }});
 return div('linklist',el('h3',{text:'Attachments'}),x.attachments.map((a,i)=>div('attachment',/^data:image\/(png|jpeg|gif|webp);/i.test(a.data)?el('img',{src:a.data,alt:a.name}):null,el('span',{text:a.name}),el('a',{href:a.data,download:a.name,text:'Download'}),button('Remove',()=>{if(confirm('Remove attachment '+a.name+'?')){x.attachments.splice(i,1);persist();render();}}))),picker,div('toolbar',button('Attach file or image',()=>picker.click())));
}
function itemRow(x){const thumbnail=x.attachments.find(a=>/^data:image\/(png|jpeg|gif|webp);/i.test(a.data));return el('button',{class:'item'+(selected===x.id?' selected':''),onclick:()=>{if(!query&&viewTypes[view]?.includes(x.type)){selected=x.id;render();}else openItem(x);}},thumbnail?el('img',{class:'thumb',src:thumbnail.data,alt:''}):null,div('',el('strong',{text:x.title}),muted(x.type)),x.status?el('span',{class:'pill',text:x.status}):null);}
function overview(){
 const stats=[['Gallery Scripts','Gallery script'],['Conversions','Conversion'],['Figures','Figure'],['Research','Research'],['Experiments','Experiment'],['To-do','To-do'],['Errors','Error'],['Awaiting evaluation','Awaiting evaluation']];
 app.append(title('Overview',[button('New item',()=>newRecord('To-do'),'primary'),button('Notebook',()=>navigate('Notebook'))]),div('cards',stats.map(([label,type])=>el('button',{class:'stat',onclick:()=>{if(type==='Awaiting evaluation'){view='Development';filter='All';status=type;selected=null;render();}else{const v=['Gallery Scripts','Conversions','Figures','Research'].includes(label)?label:type==='Experiment'?'Research':'Development';navigate(v);if(['Experiment','To-do','Error'].includes(type)){filter=type;render();}}}},el('strong',{text:db.records.filter(x=>type==='Awaiting evaluation'?x.status===type:x.type===type).length}),label))),div('split',div('panel',el('h2',{text:'Recent work'}),db.records.length?div('list',[...db.records].sort((a,b)=>b.updated.localeCompare(a.updated)).slice(0,10).map(itemRow)):empty('No records yet. Add a gallery script, figure, or to-do.')),div('panel',el('h2',{text:'Notebook'}),db.notes.filter(n=>['Page','Subpage'].includes(n.type)).sort((a,b)=>b.updated.localeCompare(a.updated)).slice(0,8).map(itemRow),button('Open notebook',()=>navigate('Notebook')))));
}
const viewTypes={'Gallery Scripts':['Gallery script'],Conversions:['Conversion'],Figures:['Figure'],Research:['Research','Experiment'],Development:M.TYPES};
function recordEditor(x){
 const edit=(k,v)=>update(x,k,v);
 const fields=[['Description','description'],['Source path or URL','source'],['Tags','tags'],['Drawing technique','technique'],['Parameters / ranges','parameters'],['Analysis / observations','analysis'],['Implementation / conversion','converted'],['Evaluation / acceptance criteria','evaluation']];
 return div('panel',div('top',muted(x.type),button('Delete',()=>deleteItem(x),'danger')),
 el('input',{class:'record-title',ariaLabel:'Item title',value:x.title,onchange:e=>{if(e.target.value.trim()){edit('title',e.target.value.trim());render();}else e.target.value=x.title;}}),
 div('form-grid',field('Status',options(M.STATUS,x.status,v=>{edit('status',v);render();})),field('Priority',options(['Low','Normal','High'],x.priority,v=>edit('priority',v))),fields.map(([label,k])=>field(label,['source','tags','technique'].includes(k)?input(x[k],v=>edit(k,v)):area(x[k],v=>edit(k,v),k==='description'?3:5),true))),
 div('divider'),links(x),div('divider'),attachments(x),el('p',{class:'muted',text:'Created '+new Date(x.created).toLocaleString()}));
}
function records(){
 const types=viewTypes[view], items=db.records.filter(x=>types.includes(x.type)&&(filter==='All'||x.type===filter)&&(status==='All'||x.status===status));const x=db.records.find(r=>r.id===selected);
 app.append(title(view,[button('New '+(types.length===1?types[0].toLowerCase():'item'),()=>newRecord(types.length===1?types[0]:view==='Research'?'Research':'To-do'),'primary')]),
 div('toolbar',types.length>1?options(['All',...types],filter,v=>{filter=v;selected=null;render();}):null,options(['All',...M.STATUS],status,v=>{status=v;selected=null;render();}),muted(items.length+' item'+(items.length===1?'':'s'))),
 div('split',div('panel',items.length?div('list',items.map(itemRow)):empty('No matching records.')),x?recordEditor(x):div('panel',empty('Select an item to view or edit it.'))));
}
// Lightweight safe Markdown preview: text and code are escaped by DOM text nodes.
// No raw HTML or executable gallery scripts are rendered.
function renderMarkdown(text){
 const result=div('note-preview');let code=false,parts=[];
 for(const line of String(text??'').split('\n')){
  if(line.startsWith('```')){if(code){result.append(el('pre',{text:parts.join('\n')}));parts=[];}code=!code;continue;}
  if(code){parts.push(line);continue;}
  const head=line.match(/^(#{1,3})\s+(.+)$/);if(head){result.append(el('h'+head[1].length,{text:head[2]}));continue;}
  if(/^[-*] /.test(line)){result.append(el('div',{text:'• '+line.slice(2)}));continue;}
  const p=el('div');for(const part of line.split(/(\*\*[^*]+\*\*|`[^`]+`|https?:\/\/[^\s<>]+)/g)){if(part.startsWith('**')&&part.endsWith('**'))p.append(el('strong',{text:part.slice(2,-2)}));else if(part.startsWith('`')&&part.endsWith('`'))p.append(el('code',{text:part.slice(1,-1)}));else if(/^https?:\/\//.test(part))p.append(el('a',{text:part,href:part,target:'_blank',rel:'noopener noreferrer'}));else p.append(document.createTextNode(part));}result.append(p);if(!line)result.append(el('br'));
 }
 if(parts.length)result.append(el('pre',{text:parts.join('\n')}));return result;
}
function tree(parent=null,depth=0){
 const out=div('');for(const n of db.notes.filter(n=>n.parent===parent)){
 const kids=db.notes.some(k=>k.parent===n.id);
 out.append(el('button',{class:(selected===n.id?'selected ':'')+(['Notebook','Section','Section group'].includes(n.type)?'group':''),style:{paddingLeft:(8+depth*16)+'px'},onclick:()=>{selected=n.id;preview=false;render();}},(kids?(collapsed.has(n.id)?'▸ ':'▾ '):['Page','Subpage'].includes(n.type)?'· ':'  ')+(n.favorite?'★ ':'')+n.title));
 if(kids&&!collapsed.has(n.id))out.append(tree(n.id,depth+1));
 }return out;
}
function notebook(){
 const n=db.notes.find(x=>x.id===selected),choices=n?M.allowed[n.type]:[];
 const side=div('panel',div('toolbar',button('New notebook',()=>newNote('Notebook'),'primary')),div('tree',tree()),el('p',{class:'muted',text:'Select a notebook, section or page to add or edit its contents.'}));
 if(!n){app.append(title('Notebook'),div('split',side,div('panel',empty('Select a notebook item.'))));return;}
 const editor=div('panel',div('top',muted(n.type),div('toolbar',button(n.favorite?'★ Favorited':'☆ Favorite',()=>{update(n,'favorite',!n.favorite);render();}),button('Move',()=>moveNote(n)),button('Delete',()=>deleteItem(n),'danger'))),
 el('input',{class:'record-title',ariaLabel:'Notebook title',value:n.title,onchange:e=>{if(e.target.value.trim()){update(n,'title',e.target.value.trim());render();}else e.target.value=n.title;}}),
 div('toolbar',choices.map(t=>button('Add '+t.toLowerCase(),()=>newNote(t,n.id),'primary')),db.notes.some(k=>k.parent===n.id)?button(collapsed.has(n.id)?'Expand':'Collapse',()=>{if(collapsed.has(n.id))collapsed.delete(n.id);else collapsed.add(n.id);render();}):null),
 div('toolbar',button(preview?'Edit':'Preview',()=>{preview=!preview;render();}),muted('Markdown: headings, bold, bullets, code and links')),
 preview?renderMarkdown(n.body):el('textarea',{class:'note-editor',ariaLabel:'Notebook text',placeholder:'Write notes, code, formulas or ideas…',value:n.body,oninput:e=>update(n,'body',e.target.value)}),
 div('divider'),attachments(n),div('divider'),links(n));
 app.append(title('Notebook'),div('split',side,editor));
}
function render(){
 $('nav').replaceChildren(...navs.map(v=>button(v,()=>navigate(v),view===v&&!query?'active':'')));
 app.replaceChildren();if(query){const matches=M.search(db,query);app.append(title('Search results',[button('Clear search',()=>navigate(view))]),div('panel',muted(matches.length+' matches'),matches.length?div('list',matches.map(itemRow)):empty('No matching items.')));return;}
 if(view==='Overview')overview();else if(view==='Notebook')notebook();else records();
}
$('search').addEventListener('input',e=>{query=e.target.value.trim();render();});
$('backup').onclick=()=>download(S.exportBackup(db),'sketchpad-development-'+new Date().toISOString().slice(0,10)+'.json');
$('restore').onclick=()=>$('restore-file').click();
$('restore-file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const next=S.importBackup(await f.text());if(!confirm('Restore '+next.records.length+' records and '+next.notes.length+' notebook items? This replaces current data. Export your current data first if needed.'))return;S.save(next);storageBlocked=false;db=next;navigate('Overview');}catch(err){alert('Restore failed: '+err.message);}};
render();
