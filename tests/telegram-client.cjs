const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const plugin = fs.readFileSync('plugins/Telegram.lpx','utf8');
const script = fs.readFileSync('scripts/loon.103516.xyz/Script/Telegram/Telegram.redirect.js','utf8');
assert.match(plugin,/Telegram\.redirect\.js", \{\$\{tgapp\}\}\)/);
const clients = {Telegram:'tg',Swiftgram:'sg',Nagram:'na',Turrit:'turrit',iMe:'ime',Nicegram:'ng',Lingogram:'lingo'};
let count = 0;
function check(arg,scheme) {
  let result;
  vm.runInNewContext(script, {$argument:arg,$request:{url:'https://t.me/news/123?single'},$done:v=>{result=v;}});
  assert.deepEqual(result.response?.headers.Location,scheme && scheme+'://resolve?domain=news&post=123&single');
  count++;
}
for(const [name,scheme] of Object.entries(clients)) {
  assert.ok(plugin.match(/^tgapp = select,.+/m)[0].includes('"'+name+'"'));
  for(const arg of [{tgapp:name},name,scheme,'tgapp='+name,JSON.stringify({tgapp:name}),[name],JSON.stringify([name]),`[${name}]`,JSON.stringify(name)]) check(arg,scheme);
}
check(undefined,'tg');
check('invalid');
check('tgapp=%ZZ');
console.log(count,'Telegram cases passed');
