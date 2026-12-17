// Run from the repository root: node tests/redirect.cjs
const fs = require('node:fs'), assert = require('node:assert/strict'), vm = require('node:vm');
const plugins = {}, errors = [];
let patterns = 0, scripts = 0, cases = 0;
for (const file of fs.readdirSync('plugins').filter(f => f.endsWith('.lpx'))) {
  const text = fs.readFileSync('plugins/'+file,'utf8');
  const lines = text.split(/\r?\n/).filter(l => l.trim() && !l.trim().startsWith('#'));
  const rules = plugins[file.slice(0,-4)] = [];
  if (!/^#!name\s*=\s*\S/m.test(text)) errors.push(file+' name');
  if (/^\[mitm\]/im.test(text) && !/^hostname\s*=\s*\S/im.test(text)) errors.push(file+' hostname');
  for (const line of lines) {
    for (const [,key] of line.matchAll(/\$\{(\w+)\}/g)) {
      if (key !== 'url' && !new RegExp('^'+key+'\\s*=', 'm').test(text)) errors.push(file+' '+key);
    }
    for (const [,path] of line.matchAll(/script\("https:\/\/raw\.githubusercontent\.com\/[^/]+\/loon-plugins\/main\/(scripts\/[^"?#]+)/g)) {
      if (!fs.existsSync(decodeURI(path))) errors.push(file+' '+path);
      scripts++;
    }
    const match = line.match(/\$\{url\}\s*~=\s*\/(.*?)\/([im]*) (?=as |then |and |or |&&|\|\|)/);
    if (!match) {
      if (line.includes('then redirect(') || line.includes('${url} ~=')) errors.push(file+' syntax');
      continue;
    }
    try {
      // Approximate ICU atomic groups for syntax checks only.
      const re = new RegExp(match[1].replaceAll("(?>", "(?:"),match[2]);
      patterns++;
      const to = line.match(/then redirect\(30[1278], "([^"]+)"\)/);
      if (line.includes('/scripts/link-target.js')) rules.push([re,null]);
      if (to) rules.push([re,to[1]]);
    } catch(e) { errors.push(file+' '+e.message.slice(0,130)); }
  }
}
console.log(Object.keys(plugins).length, patterns, scripts, [...new Set(errors)].slice(0,30));
assert.equal(errors.length,0);
function check(name,url,expected) {
  let result;
  for (const [re,to] of plugins[name]) {
    const match = re.exec(url);
    if (!match) continue;
    if (to) result = to.replace(/\$\{urlMatch\.(\d+)\}/g, (_,n) => match[n]);
    else vm.runInNewContext(fs.readFileSync('scripts/link-target.js','utf8'), {
      $request:{url}, $done: v => {result = v.response?.headers.Location;}
    });
    break;
  }
  assert.equal(result,expected,name+' '+url);
  cases++;
}
for (const name of ['Google','Redirect']) {
  for (const h of ['google.cn','www.g.cn','g.cn','www.google.cn','maps.google.cn','ditu.google.cn']) {
    const path = '/search?q=a%26b&x=1';
    check(name,'https://'+h+path,'https://'+(/^(maps|ditu)/.test(h)?'maps':'www')+'.google.com'+path);
    check(name,'https://'+h+'.example/'+path);
  }
}
check('Google','https://translate.google.cn/?q=test','https://translate.google.com/?q=test');
for (const host of ['jd.com','mi.com','suning.com','taobao.com','yhd.com','you.163.com','aicoin.cn']) {
  const dest = ['jd.com','mi.com'].includes(host)?'www.'+host:host==='aicoin.cn'?'www.aicoin.com':host;
  check('Redirect','http://'+host+'/a?b=c','https://'+dest+'/a?b=c');
  check('Redirect','http://wwwX'+host+'/a');
}
for (const base of ['https://app.biliintl.com/x/intl/test?', 'https://passport.biliintl.com/x/intl/passport-login/a?']) {
  for (const q of ['s_locale=zh-Hans_CN&sim_code=123','a=2&sim_code=123&b=3&s_locale=zh-Hans_CN&c=4']) {
    const to = base+q.replace('123','51503').replace('CN','PH');
    check('Redirect',base+q,to);
    check('Redirect',to);
  }
}
check('WebPage','https://exhentai.org/g/1?a','https://e-hentai.org/g/1?a');
check('WebPage','https://exhentai.org.example/');
check('WebPage','https://www.pornhub.com/a?b','https://cn.pornhub.com/a?b');
check('CMS_Adblock','https://s1.bfengbf.com/video/a_z5q.ts?t=123','https://s1.bfengbf.com/video/a.ts?t=123');
check('CMS_Adblock','https://s1.bfengbf.com/video/a_z5q.ts.jpg');
for (const q of ['close_ad=false','page=22&close_ad=false&sign=ab']) {
  const u = 'https://www.vgtime.com/app/topic/234.jhtml?'+q;
  check('BlockAds',u,u.replace('false','true'));
}
const target = 'https://example.org/a?x=a%26b&y=2';
for (const [name,base] of [['ZhiHu','https://link.zhihu.com/?a=1&target='],['QQ','https://c.pc.qq.com/middlem.html?pfurl='],['QQ','https://c.pc.qq.com/middlect.html?pfuin=1&pfurl='],['QQ','https://c.pc.qq.com/ios.html?url='],['QQ','https://cgi.connect.qq.com/qqconnectopen/get_urlinfoForQQV2?url=']]) {
  check(name,base+encodeURIComponent(target)+'&x=1',target);
  check(name,base+target,target);
  check(name,base+'%ZZ');
  check(name,base+'javascript:alert(1)');
  check(name,base+'https%3A%2F%2Fa%0D%0A');
}
check('QQ','https://pingtas.qq.com/webview/pingd?url='+encodeURIComponent('/ios.html?url='+encodeURIComponent(target)+'&level=1'),target);
check('ZhiHu','https://link.zhihu.com/?target='+target+'&level=1',target+'&level=1');
if (plugins.SwiftgramRedirect) {
  for (const host of ['t.me','telegram.me','telegram.dog']) {
    const base = 'https://'+host+'/';
    check('SwiftgramRedirect',base+'+Ab_C','sg://join?invite=Ab_C');
    check('SwiftgramRedirect',base+'c/123/45?single','sg://privatepost?channel=123&post=45&single');
    check('SwiftgramRedirect',base+'news/12/45','sg://resolve?domain=news&post=45&thread=12');
    check('SwiftgramRedirect',base+'login');
  }
}
console.log(cases,'redirect cases passed');
