import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, relative, dirname } from 'node:path';
import { parse } from 'yaml';

const root = resolve(import.meta.dirname,'..');
const read = file => readFile(join(root,file));
const pkg = JSON.parse(await read('package.json'));
const lock = JSON.parse(await read('package-lock.json'));
const name = 'dsh-plugin-inline-cards';
assert.equal(pkg.name,name);
assert.match(pkg.version,/^\d+\.\d+\.\d+(?:-[\da-z.-]+)?$/i);
assert.equal(lock.packages[''].version,pkg.version);
assert.equal(pkg.main,'index.js');
assert.equal(pkg.type,'module');
assert.equal(pkg.exports['.'],'./index.js');
assert.equal(pkg.exports['./client'],'./client.js');
assert.equal(pkg.exports['./cordis.patch.yml'],'./cordis.patch.yml');
assert.equal(pkg.dsh.bundle.patch,'./cordis.patch.yml');
assert.deepEqual(pkg.dsh.client,{
  platform:'web',immediately:true,inject:['@deepseek-ai/dsh-client-ui-conversation','@deepseek-ai/dsh-client-ui-chat'],
});
assert.deepEqual(parse(await readFile(join(root,'cordis.patch.yml'),'utf8')),[{insert:[{id:'inline-cards',name}]}]);
execFileSync(process.execPath,[join(root,'scripts/build.js'),'--check'],{cwd:root,stdio:'inherit'});
const archiveDir = await mkdtemp(join(await realpath(tmpdir()),'dsh-inline-pack-'));
try {
  const npm = process.env.npm_execpath;
  assert.ok(npm,'Run this script with npm run package');
  const [pack] = JSON.parse(execFileSync(process.execPath,[npm,'pack','--json','--ignore-scripts','--pack-destination',archiveDir],{cwd:root,encoding:'utf8'}));
  const filename = name+'-'+pkg.version+'.tgz';
  assert.equal(pack.filename,filename);
  const archive=join(archiveDir,filename);
  const tar=(...args)=>execFileSync('tar',['-'+args[0],archive,...args.slice(1)],{maxBuffer:8*1024*1024});
  const paths = tar('tzf').toString('utf8').split(/\r?\n/).filter(Boolean);
  assert.ok(paths.length > 8 && paths.every(path=>path.startsWith('package/') && !path.split('/').some(word=>['..','node_modules','.git'].includes(word))));
  const files=['package.json','index.js','client.js','cordis.patch.yml','README.md','LICENSE','docs/licenses/yaml-MIT.txt'];
  for (const file of files) {
    assert.ok(paths.includes('package/'+file),'missing '+file);
    assert.deepEqual(tar('xOzf','package/'+file),await read(file),'archive mismatch '+file);
  }
  const sha256=createHash('sha256').update(await readFile(archive)).digest('hex');
  const output=resolve(root,process.env.INLINE_RELEASE_DIR ?? '.tmp/release');
  await mkdir(output,{recursive:true});
  await copyFile(archive,join(output,filename));
  await writeFile(join(output,filename.replace(/\.tgz$/,'.sha256')),sha256+'  '+filename+'\n');
  const metadata={name,version:pkg.version,filename,sha256,archiveBytes:pack.size,bundleBytes:(await read('client.js')).length,files:paths.length};
  await writeFile(join(output,filename.replace(/\.tgz$/,'.json')),JSON.stringify(metadata,null,2)+'\n');
  console.log(relative(root,join(output,filename)),metadata);
} finally {
  const temp=await realpath(tmpdir());
  if (dirname(archiveDir)===temp && /^dsh-inline-pack-[a-z0-9]+$/i.test(relative(temp,archiveDir))) {
    await rm(archiveDir,{recursive:true,force:true});
  }
}
