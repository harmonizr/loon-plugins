// Decode the wrapper only. A raw target may itself contain escaped query values.
function target(url) {
    let query = url.slice(url.indexOf('?') + 1);
    let key = /\/(?:ios\.html|get_urlinfoForQQV2)$/i.test(url.split('?')[0]) ? 'url' : 'pfurl';
    const zhihu = /^https:\/\/link\.zhihu\.com\//i.test(url);
    if (/^https:\/\/pingtas\.qq\.com\//i.test(url)) {
        const nested = /(?:^|&)url=([^&]+)/i.exec(query);
        if (!nested) return;
        query = decodeURIComponent(nested[1]);
        if (!/^\/(?:middlem|ios)\.html\?/i.test(query)) return;
        key = /^\/ios/i.test(query) ? 'url' : 'pfurl';
        query = query.slice(query.indexOf('?') + 1);
    }
    if (zhihu) key = 'target';
    const match = new RegExp('(?:^|&)'+key+'=(.+)', 'i').exec(query);
    if (!match) return;
    const raw = match[1];
    const value = /^https?:\/\//i.test(raw)
        ? zhihu ? raw : raw.split(/&(?:pfuin|gjsublevel|level|iscontinue)=/i)[0]
        : decodeURIComponent(raw.split('&')[0]);
    if (/^https?:\/\/[^/?#@\s]+(?:[/?#]|$)/i.test(value) && !/[\x00-\x20\x7f\\]/.test(value) && value !== url) return value;
}
let locationURL;
try { locationURL = target($request.url); } catch (_) { /* malformed wrapper: pass through */ }
$done(locationURL ? {response: {status: 302, headers: {Location: locationURL}}} : {});
