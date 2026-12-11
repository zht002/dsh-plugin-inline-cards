import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const host = process.env.INLINE_DSH_ROOT ?? 'C:/APP/deepseekharness';
const exe = join(host, 'DeepSeek Harness.exe');
const hostCLI = join(host, 'resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-desktop-host/lib/cli.js');
const playwright = process.env.INLINE_PLAYWRIGHT
  ? await import(pathToFileURL(resolve(process.env.INLINE_PLAYWRIGHT)).href)
  : await import('playwright-core');
const isolated = await mkdtemp(join(tmpdir(), 'dsh-inline-cards-test-'));
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/KEY|SECRET|PASSWORD|TOKEN|^DSH_/i.test(key)));
Object.assign(env, { DSH_HOME: isolated, ELECTRON_RUN_AS_NODE: '1' });
const profile = join(isolated, 'profiles', 'inline-test');
const args = ['--expose-internals', hostCLI, '--profile', 'inline-test'];
const run = (...rest) => execFileSync(exe, [...args, ...rest], { cwd: isolated, env, windowsHide: true, encoding: 'utf8', timeout: 30000 });
run('--from-default-profile', 'web', '--dump-config');
const pkgPath = join(profile, 'package.json');
const pkg = JSON.parse(await readFile(pkgPath, 'utf8'));
const fixtureDir = join(profile, 'node_modules', 'inline-card-fixture');
const pluginDir = join(profile, 'node_modules', 'dsh-plugin-inline-cards');
await mkdir(fixtureDir, { recursive: true });
await mkdir(pluginDir, { recursive: true });
const packageSource = process.env.INLINE_PACKAGE_DIR ? resolve(process.env.INLINE_PACKAGE_DIR) : root;
for (const file of ['package.json', 'index.js', 'client.js', 'cordis.patch.yml']) {
  await cp(join(packageSource, file), join(pluginDir, file));
}
const fixtureName = 'inline-card-fixture';
await writeFile(join(fixtureDir, 'package.json'), JSON.stringify({ name: fixtureName, type: 'module', main: 'index.js' }));
await cp(join(root, 'tests/fixtures/host-provider.mjs'), join(fixtureDir, 'index.js'));
pkg.dependencies = { ...pkg.dependencies, [fixtureName]: 'file:./node_modules/' + fixtureName, 'dsh-plugin-inline-cards': 'file:./node_modules/dsh-plugin-inline-cards' };
pkg.dsh.profile.bundles.push('dsh-plugin-inline-cards');
await writeFile(pkgPath, JSON.stringify(pkg, null, 2));
const patch = join(isolated, 'fixture.patch.yml');
await writeFile(patch, '- insert:\n    - id: inline-card-fixture\n      name: inline-card-fixture\n- id: agent-default-model\n  config:\n    provider: inline-offline\n    model: fixture\n');
assert.match(run('--patch', patch, '--dump-config'), /dsh-plugin-inline-cards/);
const child = spawn(exe, [...args, '--patch', patch, '--host', '127.0.0.1', '--port', '0', '--no-open'], { env, cwd: isolated, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
let browser, page;
const errors = [];
try {
  const address = await new Promise((accept, reject) => {
    let output = '';
    const timeout = setTimeout(() => reject(Error('isolated DSH startup timed out')), 18000);
    const read = chunk => {
      output += chunk;
      const match = output.match(/dsh web: (http:\/\/127\.0\.0\.1:\d+\/\S+)/);
      if (match) { clearTimeout(timeout); accept(match[1]); }
    };
    child.stdout.on('data', read);
    child.stderr.on('data', read);
    child.once('exit', code => { clearTimeout(timeout); reject(Error('isolated DSH exited: ' + code)); });
    child.once('error', reject);
  });
  browser = await playwright.chromium.launch({ executablePath: process.env.INLINE_BROWSER ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  page = await browser.newPage({ viewport: { width: 1024, height: 800 } });
  const origin = new URL(address).origin;
  await page.route('**/*', route => route.request().url().startsWith(origin + '/') ? route.continue() : route.abort());
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error' && !msg.text().includes('ERR_FAILED')) errors.push(msg.text()); });
  await page.goto(address, { waitUntil: 'domcontentloaded' });
  const composer = page.locator('textarea:visible,[contenteditable="true"]:visible').first();
  await composer.waitFor();
  const welcome = page.getByRole('button', { name: '继续', exact: true });
  if (await welcome.isVisible()) await welcome.click();
  await page.getByText('Inline offline fixture', { exact: true }).first().waitFor();
  await composer.click();
  await page.keyboard.insertText('Run the local inline cards fixture');
  await page.waitForFunction(() => [...document.querySelectorAll('textarea,[contenteditable=true]')].some(el => (el.value ?? el.textContent).includes('Run the local inline cards fixture')));
  const send = page.getByRole('button', { name: /^(发送|Send)(消息)?$/i });
  if (await send.count()) await send.first().click();
  else await page.keyboard.press('Enter');
  const choice = page.getByRole('button', { name: 'Fixture option', exact: true });
  await choice.waitFor({ timeout: 18000 });
  await choice.click();
  await page.getByRole('button', { name: '完成', exact: true }).click();
  await page.getByRole('button', { name: '收起结果', exact: true }).waitFor();
  assert.deepEqual(errors, []);
  console.log('PASS installed DSH isolation: bundle composed, assistant card rendered, checkbox-free option selected and summary toggled.');
} catch (error) {
  if (page) console.error((await page.locator('body').ariaSnapshot()).slice(-2800), errors);
  throw new Error(String(error).replace(/token=[\w-]+/g, 'token=[redacted]'));
} finally {
  await browser?.close();
  child.kill();
}

