const fs = require('node:fs'), assert = require('node:assert/strict');
const text = fs.readFileSync('plugins/SwiftgramRedirect.lpx','utf8');
const options = [...text.match(/^clientScheme = select,.+/m)[0].matchAll(/"(\w+)"/g)].map(m=>m[1]);
assert.deepEqual(options,['sg','tg','na','turrit','ime','ng','lingo']);
let count = 0;
for (const scheme of options) {
  const lines = text.replaceAll('${clientScheme}',scheme).split('\n').filter(l=>l.startsWith('request '));
  const rules = lines.map(line=>{
    const [,pattern,to] = line.match(/~= \/(.*)\/i as urlMatch then redirect\(307, "([^"]+)"\)/);
    assert.ok(to.startsWith(scheme+'://'));
    return [new RegExp(pattern,'i'),to];
  });
  for (const [url,expected] of [
    ['https://t.me/+Ab_C','join?invite=Ab_C'],
    ['https://telegram.me/c/123/45?single','privatepost?channel=123&post=45&single'],
    ['https://telegram.dog/news/12/45','resolve?domain=news&post=45&thread=12'],
    ['https://t.me/testbot?start=a%26b','resolve?domain=testbot&start=a%26b'],
    ['https://t.me/login',undefined]
  ]) {
    let result;
    for (const [re,to] of rules) {
      const match = re.exec(url);
      if (!match) continue;
      result = to.replace(/\$\{urlMatch\.(\d+)\}/g,(_,n)=>match[n]);
      break;
    }
    assert.equal(result,expected && scheme+'://'+expected);
    count++;
  }
}
console.log(count,'Swiftgram cases passed');
