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
    if (typeof argument !== "string") {
        return argument && argument.tgapp;
    }

    const value = argument.trim();
    if (value.startsWith("{")) {
        try {
            return getClient(JSON.parse(value));
        } catch {
            return undefined;
        }
    }

    const pair = /(?:^|&)tgapp=([^&]*)/.exec(value);
    if (!pair) return value;

    try {
        return decodeURIComponent(pair[1]).trim();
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
const scheme = typeof client === "string" && Object.prototype.hasOwnProperty.call(schemes, client)
    ? schemes[client]
    : schemes.Telegram;
const target = redirectTarget($request.url);
$done(target ? { response: { status: 307, headers: { Location: scheme + "://" + target } } } : {});
