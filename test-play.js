const {chromium} = require('playwright');
const {pathToFileURL} = require('url');
const assert = require('node:assert');
(async()=>{
  const browser=await chromium.launch();
  try{
    const errors=[];
    for(const [age,width,height] of [['5-6',320,568],['7-8',390,844]]){
      const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://fonts.**/*',r=>r.abort());
      await page.goto(pathToFileURL(process.cwd()+'/index.html').href);
      await page.locator('.age-tab').nth(age==='5-6'?1:2).tap();
      for(let i=0;i<12;i++){
        await page.locator('.game-card').nth(i).tap();
        await page.waitForSelector('.play button',{timeout:3000});
        await page.waitForTimeout(300);
        const game=await page.evaluate(()=>currentGame);
        const size=await page.evaluate(()=>[document.querySelector('.play').scrollWidth,document.querySelector('.play').clientWidth]);
        console.log(age,game,size);
        assert(size[0]<=size[1]+1);
        if(process.env.PREVIEW) await page.screenshot({path:'/tmp/'+game+age+'.png'});
        await page.locator('.play button').first().tap();
        await page.locator('#back-btn').tap();
      }
      await page.close();
    }
    assert.deepStrictEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
