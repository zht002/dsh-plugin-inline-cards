import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { cp, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, resolve, join, basename } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const host = process.env.INLINE_DSH_ROOT ?? 'C:/APP/deepseekharness';
const exe = join(host, 'DeepSeek Harness.exe');
const hostCLI = join(host, 'resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-desktop-host/lib/cli.js');
const playwright = process.env.INLINE_PLAYWRIGHT
  ? await import(pathToFileURL(resolve(process.env.INLINE_PLAYWRIGHT)).href)
  : await import('playwright-core');
const temp = await realpath(tmpdir());
const isolated = await mkdtemp(join(temp, 'dsh-inline-cards-test-'));
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/KEY|SECRET|PASSWORD|TOKEN|^DSH_/i.test(key)));
Object.assign(env, { DSH_HOME: isolated, ELECTRON_RUN_AS_NODE: '1', npm_config_store_dir:join(isolated,'pnpm-store') });
const profile = join(isolated, 'profiles', 'inline-test');
const args = ['--expose-internals', hostCLI];
const execute = (...rest) => execFileSync(exe, [...args, ...rest], {
  cwd: isolated, env, windowsHide: true, encoding: 'utf8', timeout: 45000,
});
const run = (...rest) => execute('--profile','inline-test',...rest);
const manage = (...rest) => execute('plugin','--profile','inline-test',...rest);
const pkgPath = join(profile, 'package.json');
const pluginName = 'dsh-plugin-inline-cards';
const fixtureName = 'inline-card-fixture';
const fixtureDir = join(isolated,fixtureName);
const pluginDir = join(profile, 'node_modules', pluginName);
const patch = join(isolated, 'fixture.patch.yml');
const loadProfile = async () => JSON.parse(await readFile(pkgPath,'utf8'));
const installedManifest = async () => JSON.parse(await readFile(join(pluginDir,'package.json'),'utf8'));

async function configure(enabled) {
  const pkg=await loadProfile();
  pkg.dsh.profile.bundles=pkg.dsh.profile.bundles.filter(name=>name!==pluginName);
  if (enabled) pkg.dsh.profile.bundles.push(pluginName);
  await writeFile(pkgPath,JSON.stringify(pkg,null,2));
  const dump=run('--patch',patch,'--dump-config');
  if (enabled) assert.match(dump,/dsh-plugin-inline-cards/);
  else assert.doesNotMatch(dump,/dsh-plugin-inline-cards/);
}

async function probe(browser,phase,version) {
  const hasPreviewFeatures=phase!=='uninstalled' && version!=='0.2.1';
  const child = spawn(exe, [...args,'--profile','inline-test','--patch',patch,'--host','127.0.0.1','--port','0','--no-open'], {
    env, cwd: isolated, windowsHide: true, stdio: ['ignore','pipe','pipe'],
  });
  const closed = once(child,'close');
  const errors = [];
  const mediaRequests = [];
  const exampleRequests = [];
  let hostLog = '';
  const capture=chunk=>{ hostLog=(hostLog+chunk).slice(-12000); };
  child.stdout.on('data',capture);
  child.stderr.on('data',capture);
  let page;
  try {
    const address = await new Promise((accept,reject) => {
      let output='';
      const timeout=setTimeout(()=>reject(Error('isolated DSH startup timed out: '+output.slice(-800))),18000);
      const read=chunk=>{
        output=(output+chunk).slice(-8192);
        const match=output.match(/dsh web: (http:\/\/127\.0\.0\.1:\d+\/\S+)/);
        if (match) { clearTimeout(timeout); accept(match[1]); }
      };
      child.stdout.on('data',read);
      child.stderr.on('data',read);
      child.once('exit',code=>{ clearTimeout(timeout); reject(Error('isolated DSH exited: '+code)); });
      child.once('error',error=>{ clearTimeout(timeout); reject(error); });
    });
    page=await browser.newPage({ viewport:{width:1024,height:800},acceptDownloads:true });
    const origin = new URL(address).origin;
    await page.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
    await page.route('https://media-fixture.invalid/*',route=>serveMedia(route,mediaRequests));
    page.on('request',request=>{ if (new URL(request.url()).hostname==='example.com') exampleRequests.push(request.url()); });
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',msg=>{ if (msg.type()==='error'&&!msg.text().includes('ERR_FAILED')) errors.push(msg.text()); });
    await page.goto(address,{waitUntil:'domcontentloaded'});
    const composer = page.locator('textarea:visible,[contenteditable="true"]:visible').first();
    await composer.waitFor();
    const welcome = page.getByRole('button',{name:'继续',exact:true});
    if (await welcome.isVisible()) await welcome.click();
    await page.getByText('Inline offline fixture',{exact:true}).first().waitFor();
    await composer.click();
    await page.keyboard.insertText('Run the local inline cards fixture '+phase);
    await page.waitForFunction(()=>[...document.querySelectorAll('textarea,[contenteditable=true]')].some(el=>(el.value??el.textContent).includes('Run the local inline cards fixture')));
    const send = page.getByRole('button',{name:/^(发送|Send)(消息)?$/i});
    if (await send.count()) await send.first().click();
    else await page.keyboard.press('Enter');
    await page.getByText('End of fixture reply.',{exact:true}).last().waitFor({timeout:18000});
    const expectedPrompt=hasPreviewFeatures?'0 legacy, 1 next':'0 legacy, 0 next';
    await page.getByText('Fixture prompt sections: '+expectedPrompt+'.',{exact:true}).waitFor({timeout:4000});
    if (phase === 'uninstalled') {
      assert.equal(await page.getByRole('button',{name:'Fixture option',exact:true}).count(),0);
      assert.ok(await page.locator('pre').filter({hasText:'Fixture card'}).count());
    } else {
      const choices=page.getByRole('button',{name:'Fixture option',exact:true});
      await choices.first().waitFor({timeout:8000});
      assert.equal(await choices.count(),2);
      await choices.first().click();
      await page.getByRole('button',{name:'完成',exact:true}).first().click();
      await page.getByRole('button',{name:'收起结果',exact:true}).waitFor();
      assert.equal(await page.getByRole('button',{name:'完成',exact:true}).count(),1);
      for (const title of ['Fixture data','Fixture callout','Fixture event','Fixture tab','fixture-root/','Fixture flow node','Fixture mermaid node']) {
        await page.getByText(title,{exact:true}).first().waitFor({timeout:4000});
      }
      const chart=page.getByRole('img',{name:'Fixture chart',exact:true});
      await chart.waitFor();
      if (hasPreviewFeatures) {
        await page.getByText('Fixture metric',{exact:true}).waitFor();
        await page.getByText('Fixture architecture',{exact:true}).waitFor();
        await page.getByText('Fixture YAML item',{exact:false}).first().waitFor();
        const grid=page.getByText('Fixture grid content',{exact:true});
        await grid.waitFor();
        if (phase==='preview') await verifyLayout(page);
        const download=page.waitForEvent('download');
        await chart.locator('..').getByRole('button',{name:'导出 SVG'}).click();
        const downloaded=await download;
        assert.equal(downloaded.suggestedFilename(),'dsh-chart.svg');
        const svg=await readFile(await downloaded.path(),'utf8');
        assert.ok(svg.startsWith('<svg')&&svg.includes('www.w3.org/2000/svg'));
        assert.doesNotMatch(svg,/<script|<foreignObject|\son\w+=/i);
        await page.setViewportSize({width:430,height:800});
        const box=await grid.boundingBox();
        assert.ok(box && box.width <= 430);
        assert.equal(await page.locator('img[src^="https://example.com/"]').count(),0);
        if (phase==='preview') {
          await verifyMedia(page,mediaRequests);
          await verifyBundledDemos(page,exampleRequests);
        }
      } else {
        assert.equal(await page.getByRole('button',{name:'导出 SVG'}).count(),0);
      }
    }
    assert.deepEqual(errors,[]);
    console.log('PASS installed DSH Web profile:',phase);
  } catch (error) {
    if (page) console.error((await page.locator('body').ariaSnapshot()).slice(-2500),errors);
    console.error(hostLog.replace(/token=[^\s&]+/g,'token=[redacted]'));
    throw new Error(String(error).replace(/token=[\w-]+/g,'token=[redacted]'));
  } finally {
    await page?.close();
    child.kill();
    await closed;
  }
}

async function serveMedia(route,requests) {
  const file=new URL(route.request().url()).pathname;
  requests.push(file);
  if (file==='/sample.png') {
    if (requests.filter(name=>name===file).length===1) return route.abort();
    return route.fulfill({contentType:'image/svg+xml',
      body:'<svg xmlns="http://www.w3.org/2000/svg" width="32" height="24"><rect width="32" height="24" fill="#3b526e"/></svg>'});
  }
  if (file==='/sample.webm') {
    return route.fulfill({contentType:'video/webm',path:join(root,'tests/fixtures/media-sample.webm')});
  }
  if (file==='/sample.wav') {
    const wave=Buffer.alloc(44+8000);
    wave.write('RIFF',0);
    wave.writeUInt32LE(wave.length-8,4);
    wave.write('WAVEfmt ',8);
    wave.writeUInt32LE(16,16);
    wave.writeUInt16LE(1,20);
    wave.writeUInt16LE(1,22);
    wave.writeUInt32LE(8000,24);
    wave.writeUInt32LE(8000,28);
    wave.writeUInt16LE(1,32);
    wave.writeUInt16LE(8,34);
    wave.write('data',36);
    wave.writeUInt32LE(wave.length-44,40);
    wave.fill(128,44);
    return route.fulfill({contentType:'audio/wav',body:wave});
  }
  return route.abort();
}

async function verifyMedia(page,requests) {
  const panel=name=>page.locator('figure.dshic-media').filter({hasText:'Fixture media '+name});
  assert.deepEqual(requests,[]);
  const picture=panel('image');
  await picture.getByRole('button',{name:/^加载媒体/}).click();
  await picture.getByRole('alert').filter({hasText:'图片加载失败'}).waitFor({state:'visible'});
  assert.equal(await picture.locator('img').count(),0);
  await picture.getByRole('button',{name:'重试加载'}).click();
  const image=picture.locator('img');
  await image.waitFor({state:'visible'});
  assert.equal(await image.evaluate(element=>element.naturalWidth),32);
  await picture.getByRole('button',{name:'关闭媒体'}).click();
  assert.equal(await picture.locator('img').count(),0);
  for (const type of ['video','audio']) {
    const figure=panel(type);
    await figure.getByRole('button',{name:/^加载媒体/}).click();
    const player=figure.locator(type);
    await player.waitFor({state:'visible'});
    assert.ok(await player.evaluate(element=>element.readyState >= 1 && element.duration>0 && element.paused));
    await figure.getByRole('button',{name:'关闭媒体'}).click();
    assert.equal(await figure.locator(type).count(),0);
  }
  console.log('PASS media privacy, failure, retry, image decoding and audio/video metadata');
}

async function verifyBundledDemos(page,requests) {
  for (const [name,type] of [['image','img'],['video','video'],['audio','audio'],['generic','img']]) {
    const demo=page.locator('figure.dshic-media').filter({hasText:'Fixture demo '+name});
    assert.equal(await demo.locator(type).count(),0);
    await demo.getByRole('button',{name:'加载内置示例'}).click();
    const asset=demo.locator(type);
    await asset.waitFor({state:'visible'});
    if (type==='img') assert.equal(await asset.evaluate(node=>node.naturalWidth),480);
    else {
      assert.ok(await asset.evaluate(node=>node.paused && node.duration>=1.9));
      await asset.evaluate(node=>{ node.muted=true; return node.play(); });
      await page.waitForFunction(node=>node.currentTime>0.15,await asset.elementHandle());
    }
    await demo.getByRole('button',{name:'关闭媒体'}).click();
    assert.equal(await demo.locator(type).count(),0);
  }
  assert.deepEqual(requests,[]);
  console.log('PASS four bundled examples decode and play offline');
}

async function verifyLayout(page) {
  const grid=page.locator('.dshic-layout[data-layout-kind="grid"]');
  await grid.waitFor();
  const metrics=await grid.evaluate(element=>{
    const items=[...element.querySelectorAll('.dshic-layout-item')];
    const positions=items.map(item=>item.getBoundingClientRect());
    return {firstRow:positions.filter(box=>Math.abs(box.y-positions[0].y)<1).length,
      wraps:positions[3].y>positions[0].y};
  });
  assert.deepEqual(metrics,{firstRow:3,wraps:true});
  const structure=await page.evaluate(()=>{
    const boxes=kind=>[...document.querySelectorAll(`.dshic-layout [data-layout-items="${kind}"] > .dshic-layout-item`)]
      .map(element=>element.getBoundingClientRect());
    const row=boxes('row'), column=boxes('column'), cards=boxes('card-group');
    return {row:row[0].x<row[1].x && Math.abs(row[0].y-row[1].y)<1,
      column:column[0].y<column[1].y && Math.abs(column[0].x-column[1].x)<1,
      cards:cards[0].x<cards[1].x && Math.abs(cards[0].height-cards[1].height)<1,
      explicitDark:getComputedStyle(document.querySelector('.dshic-layout[data-layout-kind="card-group"]')).colorScheme};
  });
  assert.deepEqual(structure,{row:true,column:true,cards:true,explicitDark:'dark'});
  const contrast=await grid.evaluate(element=>{
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=1;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    function sample(color, backdrop) {
      ctx.clearRect(0,0,1,1);
      if (backdrop) { ctx.fillStyle=backdrop; ctx.fillRect(0,0,1,1); }
      ctx.fillStyle=color;
      ctx.fillRect(0,0,1,1);
      return Array.from(ctx.getImageData(0,0,1,1).data).slice(0,3);
    }
    const luminance=pixel=>pixel.map(value=>value/255)
      .map(value=>value<=0.04045?value/12.92:((value+0.055)/1.055)**2.4)
      .reduce((sum,value,index)=>sum+value*[0.2126,0.7152,0.0722][index],0);
    const oldTheme=document.body.hasAttribute('data-ds-dark-theme');
    try {
      return [false,true].map(dark=>{
        document.body.toggleAttribute('data-ds-dark-theme',dark);
        const {color,backgroundColor}=getComputedStyle(element);
        const text=luminance(sample(color));
        const ratios=['#000','#fff'].map(backdrop=>{
          const bg=luminance(sample(backgroundColor,backdrop));
          return (Math.max(text,bg)+0.05)/(Math.min(text,bg)+0.05);
        });
        return {mode:getComputedStyle(element).colorScheme,ratio:Math.min(...ratios)};
      });
    } finally { document.body.toggleAttribute('data-ds-dark-theme',oldTheme); }
  });
  assert.deepEqual(contrast.map(item=>item.mode),['light','dark']);
  assert.ok(contrast.every(item=>item.ratio>=4.5),JSON.stringify(contrast));
  const accordion=page.getByText('Fixture accordion',{exact:true});
  const details=page.getByText('Fixture expanded details',{exact:true});
  assert.ok(!(await details.isVisible()));
  await accordion.focus();
  await accordion.press('Enter');
  await details.waitFor({state:'visible'});
  assert.equal(await page.getByText('Fixture accordion',{exact:true}).count(),1);
  const prev=page.getByRole('button',{name:'上一项',exact:true});
  const next=page.getByRole('button',{name:'下一项',exact:true});
  assert.ok(await prev.isDisabled());
  await next.click();
  await page.getByText('Fixture second page',{exact:true}).waitFor();
  assert.ok(await next.isDisabled());
  await prev.click();
  await page.getByText('Fixture first page',{exact:true}).waitFor();
  const spacer=page.locator('.dshic-layout[data-layout-kind="spacer"]');
  assert.equal(Math.round((await spacer.boundingBox()).height),24);
  const divider=page.locator('.dshic-layout[data-layout-kind="divider"] hr');
  assert.equal(await divider.evaluate(element=>getComputedStyle(element).borderBlockStartWidth),'1px');
  await page.setViewportSize({width:320,height:800});
  const narrow=await grid.evaluate(element=>{
    const tiles=[...element.querySelectorAll('.dshic-layout-item')].map(item=>item.getBoundingClientRect());
    const box=element.getBoundingClientRect();
    return {oneColumn:Math.abs(tiles[0].x-tiles[1].x)<1 && tiles[1].y>tiles[0].y,
      fits:box.right<=innerWidth && element.scrollWidth<=element.clientWidth};
  });
  assert.deepEqual(narrow,{oneColumn:true,fits:true});
  await page.setViewportSize({width:1024,height:800});
  console.log('PASS layout spacing, contrast, keyboard, carousel and narrow viewport');
}

let browser;
let previousVersion;
try {
  run('--from-default-profile','web','--dump-config');
  await mkdir(fixtureDir,{recursive:true});
  await writeFile(join(fixtureDir,'package.json'),JSON.stringify({name:fixtureName,version:'1.0.0',type:'module',main:'index.js'}));
  await cp(join(root,'tests/fixtures/host-provider.mjs'),join(fixtureDir,'index.js'));
  await writeFile(patch,'- insert:\n    - id: inline-card-fixture\n      name: inline-card-fixture\n- id: agent-default-model\n  config:\n    provider: inline-offline\n    model: fixture\n');
  const packed=process.env.INLINE_PACKAGE_TGZ;
  const previous=process.env.INLINE_BASELINE_TGZ;
  const add = tar => manage('add','--offline','--ignore-scripts','file:'+resolve(tar).replaceAll('\\','/'));
  if (packed) {
    const packRoot=join(isolated,'fixture-pack');
    await cp(fixtureDir,join(packRoot,'package'),{recursive:true});
    const archive=join(isolated,'fixture.tgz');
    execFileSync('tar',['-czf',archive,'-C',packRoot,'package'],{cwd:isolated,windowsHide:true});
    add(archive);
  }
  else {
    const localFixture=join(profile,'node_modules',fixtureName);
    await cp(fixtureDir,localFixture,{recursive:true});
    await mkdir(pluginDir,{recursive:true});
    const source=process.env.INLINE_PACKAGE_DIR?resolve(process.env.INLINE_PACKAGE_DIR):root;
    for (const file of ['package.json','index.js','client.js','cordis.patch.yml']) await cp(join(source,file),join(pluginDir,file));
    const pkg=await loadProfile();
    pkg.dependencies={...pkg.dependencies,[fixtureName]:'file:./node_modules/'+fixtureName,[pluginName]:'file:./node_modules/'+pluginName};
    await writeFile(pkgPath,JSON.stringify(pkg,null,2));
  }
  browser=await playwright.chromium.launch({
    executablePath:process.env.INLINE_BROWSER ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,
  });
  if (packed && previous) {
    add(previous);
    previousVersion=(await installedManifest()).version;
    assert.ok(previousVersion);
    await configure(true);
    await probe(browser,'baseline',previousVersion);
  }
  if (packed) add(packed);
  const version=(await installedManifest()).version;
  assert.ok(version);
  if (previousVersion) assert.notEqual(version,previousVersion);
  await configure(true);
  await probe(browser,version==='0.2.1'?'baseline':'preview',version);
  if (packed && previous) {
    await configure(false);
    manage('remove',pluginName);
    assert.ok(!Object.hasOwn((await loadProfile()).dependencies,pluginName));
    await assert.rejects(installedManifest(),{code:'ENOENT'});
    await probe(browser,'uninstalled');
    add(previous);
    assert.equal((await installedManifest()).version,previousVersion);
    await configure(true);
    await probe(browser,'rollback',previousVersion);
  }
} finally {
  await browser?.close();
  if (dirname(isolated)===temp && /^dsh-inline-cards-test-[a-z0-9]+$/i.test(basename(isolated))) {
    await rm(isolated,{recursive:true,force:true,maxRetries:4,retryDelay:250});
  }
}

