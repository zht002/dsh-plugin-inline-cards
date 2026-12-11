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

async function probe(browser,phase) {
  const child = spawn(exe, [...args,'--profile','inline-test','--patch',patch,'--host','127.0.0.1','--port','0','--no-open'], {
    env, cwd: isolated, windowsHide: true, stdio: ['ignore','pipe','pipe'],
  });
  const closed = once(child,'close');
  const errors = [];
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
    const expectedPrompt=phase==='preview'?'0 legacy, 1 next':'0 legacy, 0 next';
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
      if (phase==='preview') {
        await page.getByText('Fixture metric',{exact:true}).waitFor();
        await page.getByText('Fixture architecture',{exact:true}).waitFor();
        await page.getByText('Fixture YAML item',{exact:false}).first().waitFor();
        const grid=page.getByText('Fixture grid content',{exact:true});
        await grid.waitFor();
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
        await page.getByRole('button',{name:'加载媒体 · example.com',exact:true}).waitFor();
        assert.equal(await page.locator('img[src^="https://example.com/"]').count(),0);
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

let browser;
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
    assert.equal((await installedManifest()).version,'0.2.1');
    await configure(true);
    await probe(browser,'baseline');
  }
  if (packed) add(packed);
  const version=(await installedManifest()).version;
  assert.ok(version);
  await configure(true);
  await probe(browser,version==='0.2.1'?'baseline':'preview');
  if (packed && previous) {
    await configure(false);
    manage('remove',pluginName);
    assert.ok(!Object.hasOwn((await loadProfile()).dependencies,pluginName));
    await assert.rejects(installedManifest(),{code:'ENOENT'});
    await probe(browser,'uninstalled');
    add(previous);
    assert.equal((await installedManifest()).version,'0.2.1');
    await configure(true);
    await probe(browser,'rollback');
  }
} finally {
  await browser?.close();
  if (dirname(isolated)===temp && /^dsh-inline-cards-test-[a-z0-9]+$/i.test(basename(isolated))) {
    await rm(isolated,{recursive:true,force:true,maxRetries:4,retryDelay:250});
  }
}

