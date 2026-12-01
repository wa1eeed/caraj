# Re-generate the design screenshots: serve design-source on :8765, then
# python3 tools/screenshot-design.py jobs.json screens   (jobs: [file, w, h, state|null, out-name])
# Requires: pip install playwright && playwright install chromium
import json,sys,asyncio
from playwright.async_api import async_playwright
BASE='http://localhost:8765/'
async def main(jobs,out):
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--no-sandbox','--font-render-hinting=none'])
        for (f,w,h,state,name) in jobs:
            pg=await b.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
            errs=[]; pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'Failed to load' not in m.text and 'attribute' not in m.text else None)
            url=BASE+f+('?state='+json.dumps(state,ensure_ascii=False) if state else '')
            await pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
            await pg.goto(url)
            try: await pg.wait_for_selector('html[data-dc-ready="1"]',timeout=15000)
            except Exception as e: errs.append('TIMEOUT')
            await pg.wait_for_timeout(300)
            await pg.screenshot(path=f'{out}/{name}.png',full_page=True)
            print(name,'ERR:'+' | '.join(errs)[:300] if errs else 'ok',flush=True)
            await pg.close()
        await b.close()
if __name__=='__main__':
    jobs=json.load(open(sys.argv[1])); asyncio.run(main(jobs,sys.argv[2]))
