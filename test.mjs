import {mkdirSync} from "node:fs";mkdirSync("scratch",{recursive:true})
import {chromium} from 'playwright'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
const page=await browser.newPage({viewport:{width:1280,height:800}})
page.on('pageerror',console.error)
page.on('console',m=>{if(m.type()==='error')console.log(m.text())})
await page.setDefaultTimeout(60000);await page.goto('http://localhost:3000',{waitUntil:'networkidle'})
async function shot(name){await page.waitForTimeout(450);await page.screenshot({path:'scratch/'+name+'.jpg'})}
await shot('home')
await page.setViewportSize({width:390,height:844})
await shot('phone')
for(let a of ['Tricks','Paw','Snapshot','Close','Lakeside','Sunny Beach','AR Walk','Start walk'])await page.getByRole('button',{name:a,exact:a!=='Lakeside'}).first().click({timeout:30000})
await page.waitForSelector('body.live',{state:'attached'});await shot('walk');await page.getByRole('button',{name:'Snapshot'}).click();await page.waitForSelector('section img');await page.locator('.close').click();await page.getByText('End walk').click()
await browser.close()
