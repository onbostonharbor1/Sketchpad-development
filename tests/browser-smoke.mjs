// Optional end-to-end test. Run with Playwright and Chromium installed.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.PW_CHROMIUM||undefined,headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1366,height:900}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto(process.env.APP_URL||'http://127.0.0.1:5180');
 await page.getByRole('button',{name:'Gallery Scripts',exact:true}).click();
 await page.getByRole('button',{name:'New gallery script'}).click();
 await page.getByLabel('Title',{exact:true}).fill('Polar curves');
 await page.getByRole('button',{name:'Create',exact:true}).click();
 await page.getByLabel('Analysis / observations').fill('A family of harmonic curves');
 await page.getByLabel('Status',{exact:true}).selectOption('Analyzing');
 await page.getByRole('button',{name:'Create linked item'}).click();
 await page.getByLabel('Title',{exact:true}).fill('Convert polar curves');
 await page.getByRole('button',{name:'Create',exact:true}).click();
 assert(await page.getByRole('button',{name:'Gallery script — Polar curves'}).isVisible());
 await page.getByRole('button',{name:'Notebook',exact:true}).click();
 await page.getByRole('button',{name:'· Welcome',exact:true}).click();
 await page.getByLabel('Notebook text').fill('# Polar research\n**Interesting pattern**');
 await page.getByRole('button',{name:'Preview',exact:true}).click();
 assert(await page.getByRole('heading',{name:'Polar research'}).isVisible());
 await page.getByRole('button',{name:'Add subpage'}).click();
 await page.getByLabel('Title',{exact:true}).fill('Variations');
 await page.getByRole('button',{name:'Create',exact:true}).click();
 await page.getByLabel('Notebook text').fill('A new idea');
 await page.reload();
 await page.getByLabel('Search everything').fill('A new idea');
 assert(await page.getByRole('button',{name:/Variations/}).isVisible());
 await page.getByRole('button',{name:/Variations/}).click();
 assert.equal(await page.getByLabel('Notebook text').inputValue(),'A new idea');
 const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'Export backup'}).click();const d=await downloadPromise;assert(d.suggestedFilename().endsWith('.json'));
 assert.deepEqual(errors,[]);
 console.log('Browser smoke test passed: creation, edit, conversion link, notebook, reload, search, backup.');
}finally{await browser.close();}
