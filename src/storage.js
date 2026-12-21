import {initial,validate} from './model.js';
const KEY='sketchpad-development-v1';
export function load(storage=localStorage){const raw=storage.getItem(KEY);return raw?validate(JSON.parse(raw)):initial();}
// Never silently suppress quota or write failures. UI keeps in-memory work available for export.
export function save(db,storage=localStorage){validate(db);storage.setItem(KEY,JSON.stringify(db));}
export function exportBackup(db){return JSON.stringify(validate(db),null,2);}
export function importBackup(text){return validate(JSON.parse(text));}
