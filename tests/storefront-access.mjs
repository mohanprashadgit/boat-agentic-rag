import assert from 'node:assert/strict'
import {chromium} from 'playwright'

const base=process.env.BOAT_TEST_ORIGIN || 'http://127.0.0.1:8001'
const browser=await chromium.launch()
try {
  const {products}=await (await fetch(base+'/api/products?limit=1500')).json()
  const categories=new Map(products.map(p=>[p.category,p]))
  assert.equal(categories.size,16)
  for(const width of [390,1440]){
    const page=await browser.newPage({viewport:{width,height:880},reducedMotion:'reduce'})
    await page.goto(base+'/admin/conversations',{waitUntil:'domcontentloaded'})
    await page.getByRole('heading',{name:'Staff sign-in'}).waitFor()
    assert.equal((await page.request.get(base+'/api/admin/conversations')).status(),401)
    await page.goto(base+'/chat',{waitUntil:'domcontentloaded'})
    const input=page.getByPlaceholder('Ask about boAt products…')
    await input.fill('Trimmer warranty?')
    await page.getByRole('button',{name:'Send message'}).click()
    const dialog=page.getByRole('dialog')
    await dialog.getByText('Privacy Policy',{exact:true}).click()
    await dialog.getByRole('button',{name:'Decline'}).click()
    assert.equal((await page.request.get(base+'/api/access/customer')).status(),401)
    const picks=[...categories.values()]
    const item=picks[0]
    await page.route('**/api/chat/stream',route=>route.fulfill({contentType:'text/event-stream',body:
      'event: final\ndata: '+JSON.stringify({answer:'Verified recommendation',response_type:'recommendation',products:[{...item,specifications:item.specifications || {},recommendation_reason:'Matches your category'}]})+'\n\n'}))
    await input.fill('Show me a product')
    await page.getByRole('button',{name:'Send message'}).click()
    await dialog.getByRole('button',{name:'Accept',exact:true}).click()
    await page.locator('.choices-grid a img').first().click()
    await page.locator('h1.heading-3').waitFor()
    assert.ok(item.name.startsWith(await page.locator('h1.heading-3').innerText()))
    assert.equal((await page.request.get(base+'/api/access/customer')).status(),200)
    await page.evaluate(ids=>localStorage.setItem('boat_compare_ids',JSON.stringify(ids)),picks.slice(0,2).map(p=>p.product_id))
    await page.goto(base+'/compare',{waitUntil:'domcontentloaded'})
    await page.locator('a[href^="/product/"] img').first().click()
    await page.locator('h1.heading-3').waitFor()
    for(const p of picks){
      await page.goto(base+'/product/'+encodeURIComponent(p.product_id),{waitUntil:'domcontentloaded'})
      const title=page.locator('h1.heading-3')
      await title.waitFor()
      assert.ok(p.name.startsWith(await title.innerText()))
    }
    console.log(width,'admin gate, consent decline, comparison click and 16 product categories passed')
    await page.close()
  }
}finally{await browser.close()}
