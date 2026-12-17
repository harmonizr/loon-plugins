const schemes = {
    Telegram: "tg",
    Swiftgram: "sg",
    Nagram: "na",
    Turrit: "turrit",
    iMe: "ime",
    Nicegram: "ng",
    Lingogram: "lingo"
};

function getClient(argument) {
    if (Array.isArray(argument)) return getClient(argument[0]);
    if (typeof argument !== "string") return argument && argument.tgapp;
    const value = argument.trim();
    if (/^[{\["]/.test(value)) {
        try {
            return getClient(JSON.parse(value));
        } catch {
            // Some argument serializers send a bare single-element list.
            const list = /^\[\s*(\w+)\s*\]$/.exec(value);
            return list && list[1];
        }
    }
    const pair = /(?:^|&)tgapp=([^&]*)/.exec(value);
    try {
        return decodeURIComponent(pair ? pair[1] : value).trim();
    } catch {
        return undefined;
    }
}

function redirectTarget(url) {
    const link = /^https?:\/\/(?:t\.me|telegram\.(?:me|dog))\/([^?#\s]*)(?:\?([^#\s]*))?(?:#[^\s]*)?$/i.exec(url);
    if (!link) return;

    const path = link[1].replace(/\/$/, "");
    const query = link[2];
    const suffix = query ? "&" + query : "";
    let match = /^(?:\+|joinchat\/)([A-Za-z0-9_-]+)$/.exec(path);
    if (match) return "join?invite=" + match[1];

    match = /^c\/(\d+)\/(\d+)$/.exec(path);
    if (match) return "privatepost?channel=" + match[1] + "&post=" + match[2] + suffix;

    match = /^(addstickers|addemoji)\/([A-Za-z0-9_]+)$/.exec(path);
    if (match) return match[1] + "?set=" + match[2];

    match = /^addtheme\/([A-Za-z0-9_-]+)$/.exec(path);
    if (match) return "addtheme?slug=" + match[1];

    if ((path === "proxy" || path === "socks") && query) {
        return path + "?" + query;
    }

    // These paths are Telegram web routes or resource names, not usernames.
    if (/^(?:s|c|joinchat|addstickers|addemoji|addtheme|proxy|socks|share|iv|login|js|css|img|favicon)(?:\/|$)/i.test(path)) return;

    match = /^([A-Za-z0-9_]+)(?:\/(\d+))?$/.exec(path);
    if (match) {
        const post = match[2] ? "&post=" + match[2] : "";
        return "resolve?domain=" + match[1] + post + suffix;
    }
}

const client = getClient(typeof $argument === "undefined" ? undefined : $argument);
const selected = typeof client === "string" && client.trim().toLowerCase();
const key = Object.keys(schemes).find(name => name.toLowerCase() === selected || schemes[name] === selected);
// Never silently open the wrong client for an unrecognised selection.
const scheme = key ? schemes[key] : (typeof $argument === "undefined" ? schemes.Telegram : null);
const target = redirectTarget($request.url);
$done(scheme && target ? { response: { status: 307, headers: { Location: scheme + "://" + target } } } : {});
