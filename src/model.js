// Independent, versioned data model. All records and notebook nodes use stable IDs.
export const TYPES = ['Gallery script','Conversion','Figure','Research','Experiment','To-do','Error','Enhancement'];
export const STATUS = ['New','Analyzing','Planned','In progress','Implemented','Verified','Awaiting evaluation','Accepted','Deferred'];
export const NODE_TYPES = ['Notebook','Section group','Section','Page','Subpage'];
export const allowed = {root:['Notebook'],Notebook:['Section group','Section'], 'Section group':['Section group','Section'],Section:['Page'],Page:['Subpage'],Subpage:['Subpage']};
const id = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const now = () => new Date().toISOString();
export function blank(){return {version:1, records:[], notes:[], links:[]};}
export function createRecord(db,type,title, extra={}){
 if(!TYPES.includes(type)||!title.trim()) throw Error('A valid type and title are required.');
 const r={id:id(),type,title:title.trim(),status:'New',priority:'Normal',description:'',source:'',technique:'',parameters:'',analysis:'',converted:'',evaluation:'',tags:'',attachments:[],created:now(),updated:now(),...extra};
 db.records.push(r); return r;
}
export function createNote(db,type,title,parent=null){
 const p=parent===null?null:db.notes.find(n=>n.id===parent);
 if((parent!==null&&!p)||!allowed[p?.type??'root']?.includes(type)||!title.trim())throw Error('Invalid notebook location or title.');
 const n={id:id(),type,title:title.trim(),parent,body:'',attachments:[],favorite:false,created:now(),updated:now()}; db.notes.push(n);return n;
}
export function descendants(db,key){const found=new Set([key]);let changed=true;while(changed){changed=false;for(const n of db.notes)if(found.has(n.parent)&&!found.has(n.id)){found.add(n.id);changed=true;}}return found;}
export function moveNote(db,key,parent){const n=db.notes.find(x=>x.id===key),p=db.notes.find(x=>x.id===parent);if(!n||(parent!==null&&!p)||descendants(db,key).has(parent)||!allowed[p?.type??'root']?.includes(n.type))throw Error('Invalid destination.');n.parent=parent;n.updated=now();}
export function get(db,key){return [...db.records,...db.notes].find(x=>x.id===key);}
export function connect(db,a,b){if(a===b||!get(db,a)||!get(db,b))throw Error('Select two different existing items.');if(!db.links.some(l=>l.includes(a)&&l.includes(b)))db.links.push([a,b]);}
export function remove(db,key){const ids=descendants(db,key);db.notes=db.notes.filter(n=>!ids.has(n.id));db.records=db.records.filter(r=>!ids.has(r.id));db.links=db.links.filter(l=>!l.some(k=>ids.has(k)));}
export function related(db,key){return db.links.filter(l=>l.includes(key)).map(l=>get(db,l.find(k=>k!==key))).filter(Boolean);}
export function search(db,q){const term=q.trim().toLowerCase();return [...db.records,...db.notes].filter(x=>[x.title,x.type,x.status,x.tags,x.body,x.description,x.analysis,x.technique,x.source,x.parameters,x.converted,x.evaluation].some(v=>String(v??'').toLowerCase().includes(term)));}
// Reject invalid backups before replacing live data. Check identity, references, hierarchy and cycles.
export function validate(db){
 if(!db||db.version!==1||!Array.isArray(db.records)||!Array.isArray(db.notes)||!Array.isArray(db.links))throw Error('Not a supported Sketchpad Development backup.');
 const all=[...db.records,...db.notes], ids=new Set();
 for(const x of all){if(!x||typeof x.id!=='string'||ids.has(x.id)||typeof x.title!=='string'||!x.title.trim()||typeof x.created!=='string'||typeof x.updated!=='string'||!Array.isArray(x.attachments))throw Error('Invalid item in backup.');ids.add(x.id);for(const a of x.attachments)if(!a||typeof a.name!=='string'||typeof a.data!=='string'||!a.data.startsWith('data:'))throw Error('Invalid attachment.');}
 for(const r of db.records)if(!TYPES.includes(r.type)||!STATUS.includes(r.status)||!['Low','Normal','High'].includes(r.priority))throw Error('Invalid development record.');
 for(const n of db.notes){if(typeof n.body!=='string')throw Error('Invalid notebook text.');const p=db.notes.find(x=>x.id===n.parent);if((n.parent!==null&&!p)||!allowed[p?.type??'root']?.includes(n.type)||descendants(db,n.id).has(n.parent))throw Error('Invalid notebook hierarchy.');}
 for(const l of db.links)if(!Array.isArray(l)||l.length!==2||l[0]===l[1]||!l.every(k=>ids.has(k)))throw Error('Invalid relationship.');
 return db;
}
export function initial(){const db=blank();const notebook=createNote(db,'Notebook','Sketchpad');const section=createNote(db,'Section','Unfiled notes',notebook.id);createNote(db,'Page','Welcome',section.id).body='# Start here\nCapture observations, ideas and experiments. Link notes to gallery scripts, figures, and development tasks.\n\nYour working data stays in this browser. Export a backup regularly.';return db;}
