/**
 * SMDL 神秘猫源 Rex 版（ForwardWidget 模块）
 *
 * 数据来自 SMDL（Darklessing/catvod）上游站点中可转换的影视站：
 *   - 爱看 ikanbot [影视]：网页列表/搜索/详情，详情接口返回直链分集
 *   - 金牌 jinpai [影视]：匿名签名 API（sign = SHA1(MD5(参数+key+t))），
 *     本文件内含纯 JS 的 MD5/SHA1 实现，不依赖宿主 crypto
 *   - CMS 采集接口：SMDL 本身的 cms.list 是用户自填、默认为空，
 *     这里按 SMDL 内置 CMS 工厂的协议（ac=videolist/list/detail）实现，
 *     默认填一个示例采集站，可在全局参数里换成自己的接口地址
 *
 * SMDL 其余站点（玩偶/木偶/花卷/蜗牛等网盘站、网盘搜索站、Bili、直播等）
 * 需要网盘账号 Cookie 或平台运行时，Rex 模块里无法直接转换，未包含。
 *
 * 仅供个人实测学习，请勿公开分发或商用。
 */

WidgetMetadata = {
  id: "catvod.smdl.rex",
  title: "SMDL 神秘猫源",
  description: "SMDL 可转换影视站 Rex 版：爱看 / 金牌 / CMS 采集，点进模块可设置全局参数。仅供个人实测。",
  author: "Darklessing (SMDL) / Rex 转换",
  site: "https://github.com/Darklessing/catvod",
  version: "1.0.0",
  requiredVersion: "0.0.1",
  detailCacheDuration: 60,
  globalParams: [
    {
      name: "qualityLabel",
      title: "清晰度标签",
      type: "input",
      description: "留空自动选线路；填了会优先选名称含此标签的线路/清晰度，如 4K、1080P、HD（对 CMS 线路名和金牌清晰度生效）",
      value: "",
      placeholders: [
        { title: "自动", value: "" },
        { title: "4K", value: "4K" },
        { title: "1080P", value: "1080P" },
        { title: "HD", value: "HD" },
      ],
    },
    {
      name: "manualDomain",
      title: "手动域名（爱看）",
      type: "input",
      description: "留空自动使用 www1.ikanbot.com；爱看域名被墙时填备用域名，如 https://www.ikanbot.com",
      value: "",
      placeholders: [
        { title: "自动获取", value: "" },
        { title: "www.ikanbot.com", value: "https://www.ikanbot.com" },
      ],
    },
    {
      name: "customCmsApi",
      title: "自定义 CMS 接口",
      type: "input",
      description: "留空用内置示例采集站；填自己的苹果 CMS 采集接口地址，如 https://example.com/api.php/provide/vod/",
      value: "",
      placeholders: [
        { title: "内置示例采集站", value: "" },
        { title: "百度资源示例", value: "https://api.apibdzy.com/api.php/provide/vod/" },
      ],
    },
    {
      name: "defaultSite",
      title: "默认站点",
      type: "enumeration",
      description: "「默认站点」列表模块和关闭聚合搜索时使用的站点",
      value: "ikanbot",
      enumOptions: [
        { title: "爱看 [影视]", value: "ikanbot" },
        { title: "金牌 [影视]", value: "jinpai" },
        { title: "CMS 采集", value: "cms" },
      ],
    },
    {
      name: "aggregateSearch",
      title: "是否启用聚合搜索",
      type: "enumeration",
      description: "启用时搜索同时查爱看、金牌、CMS 并合并结果；关闭时只查默认站点",
      value: "enable",
      enumOptions: [
        { title: "启用", value: "enable" },
        { title: "关闭", value: "disable" },
      ],
    },
    {
      name: "prefetchCount",
      title: "详情页预取播放数量",
      type: "enumeration",
      description: "金牌详情页预先解析前几集播放地址（其余集点播时再解析）；爱看/CMS 是直链不受影响",
      value: "3",
      enumOptions: [
        { title: "不预取", value: "0" },
        { title: "1 个", value: "1" },
        { title: "3 个", value: "3" },
        { title: "5 个", value: "5" },
        { title: "10 个", value: "10" },
      ],
    },
  ],
  modules: [
    {
      id: "loadDefaultList",
      title: "默认站点",
      description: "按全局参数「默认站点」拉列表",
      functionName: "loadDefaultList",
      cacheDuration: 1800,
      params: [{ name: "page", title: "页码", type: "page" }],
    },
    {
      id: "loadIkanbotList",
      title: "爱看 [影视]",
      description: "爱看机器人热门列表",
      functionName: "loadIkanbotList",
      cacheDuration: 1800,
      params: [
        {
          name: "category",
          title: "分类",
          type: "enumeration",
          value: "movie",
          enumOptions: [
            { title: "电影", value: "movie" },
            { title: "剧集", value: "tv" },
            { title: "短剧", value: "short" },
          ],
        },
        { name: "page", title: "页码", type: "page" },
      ],
    },
    {
      id: "loadJinpaiList",
      title: "金牌 [影视]",
      description: "金牌影视（签名 API，未在真机验证）",
      functionName: "loadJinpaiList",
      cacheDuration: 1800,
      params: [
        {
          name: "category",
          title: "分类",
          type: "enumeration",
          value: "home",
          enumOptions: [
            { title: "首页推荐", value: "home" },
            { title: "分类 1", value: "1" },
            { title: "分类 2", value: "2" },
            { title: "分类 3", value: "3" },
            { title: "分类 4", value: "4" },
          ],
        },
        { name: "page", title: "页码", type: "page" },
      ],
    },
    {
      id: "loadCmsList",
      title: "CMS 采集",
      description: "苹果 CMS 采集接口最新列表，接口地址在全局参数里改",
      functionName: "loadCmsList",
      cacheDuration: 1800,
      params: [
        {
          name: "category",
          title: "分类",
          type: "enumeration",
          value: "",
          enumOptions: [
            { title: "全部最新", value: "" },
            { title: "电影", value: "1" },
            { title: "电视剧", value: "2" },
            { title: "综艺", value: "3" },
            { title: "动漫", value: "4" },
          ],
        },
        { name: "page", title: "页码", type: "page" },
      ],
    },
    {
      id: "loadResource",
      title: "加载资源",
      functionName: "loadResource",
      type: "stream",
      cacheDuration: 0,
      params: [],
    },
  ],
  search: {
    title: "SMDL 搜索",
    functionName: "search",
    params: [
      {
        name: "keyword",
        title: "搜索关键词",
        type: "input",
        description: "输入片名搜索",
        placeholders: [
          { title: "流浪地球", value: "流浪地球" },
          { title: "庆余年", value: "庆余年" },
        ],
      },
    ],
  },
};

/* ---------------- 通用工具 ---------------- */

var SMDL_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.6478.61 Safari/537.36";
var SMDL_SETTINGS_KEY = "smdl-rex-settings";
var SMDL_DEFAULT_CMS_API = "https://api.apibdzy.com/api.php/provide/vod/";

function smdlStr(v) {
  return v == null ? "" : String(v);
}

function smdlParseData(response) {
  var data = response ? response.data : null;
  if (typeof data === "string") {
    var text = data.trim();
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch (e) {
      return data;
    }
  }
  return data;
}

function smdlStripTags(html) {
  return smdlStr(html)
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function smdlNormalizeBase(url, fallback) {
  var u = smdlStr(url).trim();
  if (!u) return fallback;
  if (!/^https?:\/\//i.test(u)) u = "https://" + u;
  return u.replace(/\/+$/, "");
}

/* 全局参数：handler 的 params 里带 globalParams，存一份到 storage，
   因为 loadDetail 只拿到 link 字符串，拿不到全局参数。 */
function smdlSaveSettings(params) {
  if (!params || typeof params !== "object") return;
  var keys = ["qualityLabel", "manualDomain", "customCmsApi", "defaultSite", "aggregateSearch", "prefetchCount"];
  var picked = {};
  var has = false;
  for (var i = 0; i < keys.length; i++) {
    if (params[keys[i]] != null) {
      picked[keys[i]] = smdlStr(params[keys[i]]);
      has = true;
    }
  }
  if (!has) return;
  try {
    if (typeof Widget !== "undefined" && Widget.storage && typeof Widget.storage.set === "function") {
      Widget.storage.set(SMDL_SETTINGS_KEY, JSON.stringify(picked));
    }
  } catch (e) {}
}

function smdlSettings(params) {
  var s = {
    qualityLabel: "",
    manualDomain: "",
    customCmsApi: "",
    defaultSite: "ikanbot",
    aggregateSearch: "enable",
    prefetchCount: "3",
  };
  try {
    if (typeof Widget !== "undefined" && Widget.storage && typeof Widget.storage.get === "function") {
      var raw = Widget.storage.get(SMDL_SETTINGS_KEY);
      if (raw) {
        var saved = typeof raw === "string" ? JSON.parse(raw) : raw;
        for (var k in saved) s[k] = smdlStr(saved[k]);
      }
    }
  } catch (e) {}
  if (params && typeof params === "object") {
    var keys = ["qualityLabel", "manualDomain", "customCmsApi", "defaultSite", "aggregateSearch", "prefetchCount"];
    for (var i = 0; i < keys.length; i++) {
      if (params[keys[i]] != null) s[keys[i]] = smdlStr(params[keys[i]]);
    }
  }
  return s;
}

function smdlPeoples(actor, director) {
  var out = [];
  var seen = {};
  function add(names, role) {
    smdlStr(names)
      .split(/[,，、\/]/)
      .forEach(function (n) {
        n = n.trim();
        if (n && !seen[n] && out.length < 12) {
          seen[n] = 1;
          out.push({ id: n, title: n, role: role });
        }
      });
  }
  add(director, "导演");
  add(actor, "主演");
  return out;
}

function smdlEpisodeItems(episodes, idPrefix) {
  return episodes.map(function (ep, idx) {
    var item = {
      id: idPrefix + "-" + (idx + 1),
      type: "url",
      title: ep.name || "第" + (idx + 1) + "集",
      episode: idx + 1,
      link: ep.link || ep.url || "",
    };
    if (ep.url) item.videoUrl = ep.url;
    return item;
  });
}

/* 按清晰度标签选线路：标签命中线路名优先，其次 m3u8 线路，最后第一条 */
function smdlPickLine(lines, qualityLabel) {
  if (!lines.length) return null;
  var label = smdlStr(qualityLabel).trim().toLowerCase();
  if (label) {
    for (var i = 0; i < lines.length; i++) {
      if (smdlStr(lines[i].name).toLowerCase().indexOf(label) >= 0) return lines[i];
    }
  }
  for (var j = 0; j < lines.length; j++) {
    var eps = lines[j].episodes || [];
    if (/m3u8/i.test(lines[j].name) || (eps[0] && /\.m3u8(\?|$)/i.test(eps[0].url || ""))) return lines[j];
  }
  return lines[0];
}

/* ---------------- 纯 JS MD5 / SHA1（金牌签名用） ---------------- */

function smdlUtf8Bytes(str) {
  var bytes = [];
  var s = unescape(encodeURIComponent(smdlStr(str)));
  for (var i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i) & 0xff);
  return bytes;
}

function smdlMd5(input) {
  var bytes = smdlUtf8Bytes(input);
  var origLen = bytes.length;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  var bitLenLo = (origLen << 3) >>> 0;
  var bitLenHi = Math.floor(origLen / 0x20000000) >>> 0;
  for (var i = 0; i < 4; i++) bytes.push((bitLenLo >>> (8 * i)) & 0xff);
  for (var j = 0; j < 4; j++) bytes.push((bitLenHi >>> (8 * j)) & 0xff);

  var S = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ];
  var K = [];
  for (var n = 0; n < 64; n++) K[n] = Math.floor(Math.abs(Math.sin(n + 1)) * 4294967296) >>> 0;

  var a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  function rotl(x, c) { return ((x << c) | (x >>> (32 - c))) >>> 0; }

  for (var block = 0; block < bytes.length; block += 64) {
    var M = [];
    for (var w = 0; w < 16; w++) {
      var o = block + w * 4;
      M[w] = (bytes[o] | (bytes[o + 1] << 8) | (bytes[o + 2] << 16) | (bytes[o + 3] << 24)) >>> 0;
    }
    var A = a0, B = b0, C = c0, D = d0;
    for (var t = 0; t < 64; t++) {
      var F, g;
      if (t < 16) { F = (B & C) | (~B & D); g = t; }
      else if (t < 32) { F = (D & B) | (~D & C); g = (5 * t + 1) % 16; }
      else if (t < 48) { F = B ^ C ^ D; g = (3 * t + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * t) % 16; }
      F = (F + A + K[t] + M[g]) >>> 0;
      A = D; D = C; C = B;
      B = (B + rotl(F, S[t])) >>> 0;
    }
    a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
  }
  function hexLE(x) {
    var out = "";
    for (var i = 0; i < 4; i++) out += ("0" + ((x >>> (8 * i)) & 0xff).toString(16)).slice(-2);
    return out;
  }
  return hexLE(a0) + hexLE(b0) + hexLE(c0) + hexLE(d0);
}

function smdlSha1(input) {
  var bytes = smdlUtf8Bytes(input);
  var origLen = bytes.length;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  var bitLenHi = Math.floor(origLen / 0x20000000) >>> 0;
  var bitLenLo = (origLen << 3) >>> 0;
  for (var i = 3; i >= 0; i--) bytes.push((bitLenHi >>> (8 * i)) & 0xff);
  for (var j = 3; j >= 0; j--) bytes.push((bitLenLo >>> (8 * j)) & 0xff);

  var h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476, h4 = 0xc3d2e1f0;
  function rotl(x, c) { return ((x << c) | (x >>> (32 - c))) >>> 0; }

  for (var block = 0; block < bytes.length; block += 64) {
    var W = [];
    for (var w = 0; w < 16; w++) {
      var o = block + w * 4;
      W[w] = ((bytes[o] << 24) | (bytes[o + 1] << 16) | (bytes[o + 2] << 8) | bytes[o + 3]) >>> 0;
    }
    for (var t = 16; t < 80; t++) W[t] = rotl(W[t - 3] ^ W[t - 8] ^ W[t - 14] ^ W[t - 16], 1);
    var A = h0, B = h1, C = h2, D = h3, E = h4;
    for (var s = 0; s < 80; s++) {
      var F, K;
      if (s < 20) { F = (B & C) | (~B & D); K = 0x5a827999; }
      else if (s < 40) { F = B ^ C ^ D; K = 0x6ed9eba1; }
      else if (s < 60) { F = (B & C) | (B & D) | (C & D); K = 0x8f1bbcdc; }
      else { F = B ^ C ^ D; K = 0xca62c1d6; }
      var tmp = (rotl(A, 5) + F + E + K + W[s]) >>> 0;
      E = D; D = C; C = rotl(B, 30); B = A; A = tmp;
    }
    h0 = (h0 + A) >>> 0; h1 = (h1 + B) >>> 0; h2 = (h2 + C) >>> 0; h3 = (h3 + D) >>> 0; h4 = (h4 + E) >>> 0;
  }
  function hex(x) { return ("00000000" + x.toString(16)).slice(-8); }
  return hex(h0) + hex(h1) + hex(h2) + hex(h3) + hex(h4);
}

/* ---------------- 爱看 ikanbot ---------------- */

function ikanbotBase(settings) {
  return smdlNormalizeBase(settings.manualDomain, "https://www1.ikanbot.com");
}

function ikanbotHeaders(base) {
  return {
    "User-Agent": SMDL_UA,
    Referer: base + "/",
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
  };
}

function ikanbotAttr(tag, attr) {
  var m = new RegExp(attr + '="([^"]+)"').exec(tag || "");
  return m ? m[1] : "";
}

function ikanbotParseList(html, genreTitle) {
  var items = [];
  var seen = {};
  var re = /<a[^>]+href="\/play\/([^"]+)"[^>]*>[\s\S]*?(<img[^>]+>)[\s\S]*?<p[^>]*>([^<]+)<\/p>/g;
  var m;
  while ((m = re.exec(html)) !== null) {
    var id = m[1];
    if (seen[id]) continue;
    seen[id] = 1;
    var pic = ikanbotAttr(m[2], "data-src") || ikanbotAttr(m[2], "src");
    items.push({
      id: "ikanbot-" + id,
      type: "url",
      title: smdlStripTags(m[3]),
      coverUrl: pic,
      posterPath: pic,
      genreTitle: genreTitle,
      link: "smdl://ikanbot/" + id,
    });
  }
  return items;
}

async function ikanbotList(settings, category, page) {
  var base = ikanbotBase(settings);
  var cat = category || "movie";
  var url;
  if (cat === "short") {
    url = page > 1 ? base + "/category/?p=" + page : base + "/category/";
  } else {
    var hot = encodeURIComponent("热门");
    url =
      page > 1
        ? base + "/hot/index-" + cat + "-" + hot + "-p-" + page + ".html"
        : base + "/hot/index-" + cat + "-" + hot + ".html";
  }
  var resp = await Widget.http.get(url, { headers: ikanbotHeaders(base) });
  var html = smdlStr(smdlParseData(resp));
  var genre = "爱看·" + (cat === "tv" ? "剧集" : cat === "short" ? "短剧" : "电影");
  var items = ikanbotParseList(html, genre);
  items.forEach(function (it) {
    it.mediaType = cat === "movie" ? "movie" : "tv";
  });
  return items;
}

async function ikanbotSearch(settings, keyword) {
  var base = ikanbotBase(settings);
  var url = base + "/search?q=" + encodeURIComponent(keyword);
  var resp = await Widget.http.get(url, { headers: ikanbotHeaders(base) });
  var html = smdlStr(smdlParseData(resp));
  var items = [];
  var seen = {};
  var re = /<a[^>]+href="\/play\/([^"]+)"[^>]*>[\s\S]*?(<img[^>]+>)[\s\S]*?(?:<h5|<p)[^>]*>([\s\S]*?)<\/(?:h5|p)>/g;
  var m;
  while ((m = re.exec(html)) !== null) {
    var id = m[1];
    if (seen[id]) continue;
    seen[id] = 1;
    var pic = ikanbotAttr(m[2], "data-src") || ikanbotAttr(m[2], "src");
    var title = smdlStripTags(m[3]);
    if (!title) continue;
    items.push({
      id: "ikanbot-" + id,
      type: "url",
      title: title,
      coverUrl: pic,
      posterPath: pic,
      genreTitle: "爱看",
      link: "smdl://ikanbot/" + id,
    });
  }
  if (!items.length) {
    var re2 = /class="media"[\s\S]*?<a[^>]+href="\/play\/([^"]+)"[^>]*>[\s\S]*?(<img[^>]+>)[\s\S]*?<h5[^>]*>\s*<a[^>]*>([^<]+)<\/a>/g;
    while ((m = re2.exec(html)) !== null) {
      if (seen[m[1]]) continue;
      seen[m[1]] = 1;
      var pic2 = ikanbotAttr(m[2], "data-src") || ikanbotAttr(m[2], "src");
      items.push({
        id: "ikanbot-" + m[1],
        type: "url",
        title: smdlStripTags(m[3]),
        coverUrl: pic2,
        posterPath: pic2,
        genreTitle: "爱看",
        link: "smdl://ikanbot/" + m[1],
      });
    }
  }
  return items;
}

/* 上游 mAn：由 current_id 末 4 位数字从 e_token 里切片拼 token */
function ikanbotToken(currentId, eToken) {
  try {
    var id = smdlStr(currentId);
    var token = smdlStr(eToken);
    if (id.length < 4) return "";
    var tail = id.substring(id.length - 4);
    var out = "";
    for (var i = 0; i < tail.length; i++) {
      var digit = parseInt(tail.charAt(i), 10);
      if (isNaN(digit)) return "";
      var x = (digit % 3) + 1;
      if (token.length <= x) {
        token = "";
        continue;
      }
      var end = Math.min(x + 8, token.length);
      out += token.substring(x, end);
      token = token.substring(end);
    }
    return out;
  } catch (e) {
    return "";
  }
}

function ikanbotField(html, id) {
  var re = new RegExp('<[^>]+id="' + id + '"[^>]*>|<[^>]*id="' + id + '"[^>]+>');
  var m = re.exec(html);
  return m ? ikanbotAttr(m[0], "value") : "";
}

async function ikanbotDetail(settings, vodId) {
  var base = ikanbotBase(settings);
  var resp = await Widget.http.get(base + "/play/" + vodId, { headers: ikanbotHeaders(base) });
  var html = smdlStr(smdlParseData(resp));
  var currentId = ikanbotField(html, "current_id");
  var eToken = ikanbotField(html, "e_token");
  var mtype = ikanbotField(html, "mtype");

  var title = "";
  var tm = /class="title"[^>]*>([^<]+)</.exec(html) || /id="video_title"[^>]*>([^<]+)</.exec(html);
  if (tm) title = tm[1].trim();
  var pic = "";
  var pm = /property="og:image"\s+content="([^"]+)"/.exec(html);
  if (pm) pic = pm[1];
  var metas = [];
  var metaRe = /class="meta"[^>]*>([^<]+)<\/h3>/g;
  var mm;
  while ((mm = metaRe.exec(html)) !== null) metas.push(mm[1].trim());

  var lines = [];
  if (currentId) {
    var token = ikanbotToken(currentId, eToken);
    var api =
      base + "/api/getResN?videoId=" + encodeURIComponent(currentId) +
      "&mtype=" + encodeURIComponent(mtype) +
      "&token=" + encodeURIComponent(token);
    var apiResp = await Widget.http.get(api, { headers: ikanbotHeaders(base) });
    var data = smdlParseData(apiResp);
    if (data && data.state === 1 && data.data && Array.isArray(data.data.list)) {
      for (var k = 1; k < data.data.list.length; k++) {
        var entry = data.data.list[k] || {};
        var resData = entry.resData || "";
        if (!resData) continue;
        var parsed = [];
        try {
          parsed = JSON.parse(resData);
        } catch (e) {
          parsed = [];
        }
        var episodes = [];
        (Array.isArray(parsed) ? parsed : []).forEach(function (row) {
          var urlField = (row && row.url) || "";
          urlField.split("#").forEach(function (part) {
            var seg = part.split("$");
            if (seg.length >= 2 && seg[1]) episodes.push({ name: seg[0], url: seg[1] });
            else if (/^https?:\/\//.test(part)) episodes.push({ name: "播放", url: part });
          });
        });
        if (episodes.length) lines.push({ name: "线路" + (k + 1), episodes: episodes });
      }
    }
  }
  if (!lines.length) throw new Error("爱看未返回播放线路，可能该片暂无资源或域名被墙，可在全局参数换手动域名");
  var line = smdlPickLine(lines, settings.qualityLabel);
  return {
    id: "ikanbot-" + vodId,
    type: "url",
    title: title || "爱看详情",
    coverUrl: pic,
    posterPath: pic,
    releaseDate: metas[1] || "",
    genreTitle: "爱看·" + line.name,
    description: metas.join(" / "),
    mediaType: line.episodes.length > 1 ? "tv" : "movie",
    link: "smdl://ikanbot/" + vodId,
    episodeItems: smdlEpisodeItems(line.episodes, "ikanbot-" + vodId),
  };
}

/* ---------------- 金牌 jinpai（签名 API） ---------------- */

var JINPAI_DOMAINS = [
  "https://www.ksnnhbj.com",
  "https://m.hkybqufgh.com",
  "https://m.sizhengxt.com",
  "https://m.9zhoukj.com",
  "https://m.jiabaide.cn",
];
var JINPAI_KEY = "cb808529bae6b6be45ecfab29a4889bc";
var jinpaiDomainCache = "";

function jinpaiUuid() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    var r = (Math.random() * 16) | 0;
    var v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/* 与上游一致：参数按传入顺序拼 k=v（不编码），末尾加 key、t，
   sign = SHA1(MD5(拼串))，请求 URL 里的参数才做 encodeURIComponent */
function jinpaiSignHeaders(params) {
  var t = String(Date.now());
  var parts = [];
  Object.keys(params).forEach(function (k) {
    parts.push(k + "=" + (params[k] == null ? "" : String(params[k])));
  });
  parts.push("key=" + JINPAI_KEY);
  parts.push("t=" + t);
  return {
    "User-Agent": SMDL_UA,
    Accept: "application/json, text/plain, */*",
    t: t,
    sign: smdlSha1(smdlMd5(parts.join("&"))),
    deviceid: jinpaiUuid(),
  };
}

function jinpaiQuery(params) {
  return Object.keys(params)
    .map(function (k) {
      return k + "=" + encodeURIComponent(params[k] == null ? "" : String(params[k]));
    })
    .join("&");
}

async function jinpaiRawGet(domain, path, params) {
  var qs = jinpaiQuery(params);
  var resp = await Widget.http.get(domain + path + (qs ? "?" + qs : ""), {
    headers: jinpaiSignHeaders(params),
  });
  return smdlParseData(resp);
}

async function jinpaiDomain() {
  if (jinpaiDomainCache) return jinpaiDomainCache;
  try {
    if (typeof Widget !== "undefined" && Widget.storage && typeof Widget.storage.get === "function") {
      var saved = Widget.storage.get("smdl-jinpai-domain");
      if (saved) {
        jinpaiDomainCache = smdlStr(saved);
        return jinpaiDomainCache;
      }
    }
  } catch (e) {}
  for (var i = 0; i < JINPAI_DOMAINS.length; i++) {
    try {
      var data = await jinpaiRawGet(JINPAI_DOMAINS[i], "/api/mw-movie/anonymous/get/filer/type", {});
      if (data && data.code !== 122012 && data.data) {
        jinpaiDomainCache = JINPAI_DOMAINS[i];
        try {
          if (typeof Widget !== "undefined" && Widget.storage && typeof Widget.storage.set === "function") {
            Widget.storage.set("smdl-jinpai-domain", jinpaiDomainCache);
          }
        } catch (e2) {}
        return jinpaiDomainCache;
      }
    } catch (e3) {}
  }
  jinpaiDomainCache = JINPAI_DOMAINS[0];
  return jinpaiDomainCache;
}

async function jinpaiGet(path, params) {
  var domain = await jinpaiDomain();
  var data = await jinpaiRawGet(domain, path, params || {});
  if (!data || typeof data !== "object") throw new Error("金牌接口无返回（域名可能失效）");
  if (data.code === 122012) throw new Error("金牌签名被拒（code 122012），上游可能已换 key");
  return data;
}

function jinpaiItem(raw) {
  var id = smdlStr(raw.vodId != null ? raw.vodId : raw.vod_id);
  var pic = smdlStr(raw.vodPic || raw.vod_pic);
  var year = smdlStr(raw.vodYear || raw.vod_year);
  return {
    id: "jinpai-" + id,
    type: "url",
    title: smdlStr(raw.vodName || raw.vod_name),
    coverUrl: pic,
    posterPath: pic,
    releaseDate: year,
    genreTitle: "金牌" + (raw.typeName || raw.type_name ? "·" + (raw.typeName || raw.type_name) : ""),
    description: smdlStr(raw.vodRemarks || raw.vod_remarks || raw.vodContent || raw.vod_content),
    link: "smdl://jinpai/" + id,
  };
}

async function jinpaiList(category, page) {
  if (!category || category === "home") {
    if (page > 1) return [];
    var home = await jinpaiGet("/api/mw-movie/anonymous/v1/home/all/list", {});
    var rawItems = [];
    if (home.data && typeof home.data === "object") {
      Object.keys(home.data).forEach(function (k) {
        var section = home.data[k];
        if (section && Array.isArray(section.list)) rawItems = rawItems.concat(section.list);
      });
    }
    try {
      var hot = await jinpaiGet("/api/mw-movie/anonymous/home/hotSearch", {});
      if (Array.isArray(hot.data)) rawItems = rawItems.concat(hot.data);
    } catch (e) {}
    var seen = {};
    var items = [];
    rawItems.forEach(function (raw) {
      var it = jinpaiItem(raw || {});
      if (it.title && !seen[it.id]) {
        seen[it.id] = 1;
        items.push(it);
      }
    });
    return items;
  }
  var data = await jinpaiGet("/api/mw-movie/anonymous/video/list", {
    area: "",
    filterStatus: "1",
    lang: "",
    pageNum: String(page),
    pageSize: "30",
    sort: "1",
    sortBy: "1",
    type: "",
    type1: category,
    v_class: "",
    year: "",
  });
  var list = data.data && Array.isArray(data.data.list) ? data.data.list : [];
  return list.map(jinpaiItem).filter(function (it) { return it.title; });
}

async function jinpaiSearch(keyword) {
  var data = await jinpaiGet("/api/mw-movie/anonymous/video/searchByWord", {
    keyword: keyword,
    pageNum: "1",
    pageSize: "8",
    sourceCode: "1",
  });
  var list =
    data.data && data.data.result && Array.isArray(data.data.result.list) ? data.data.result.list : [];
  return list.map(jinpaiItem).filter(function (it) { return it.title; });
}

async function jinpaiEpisodeResources(settings, vodId, nid) {
  var domain = await jinpaiDomain();
  var data = await jinpaiGet("/api/mw-movie/anonymous/v2/video/episode/url", {
    clientType: "1",
    id: vodId,
    nid: nid,
  });
  var list = data.data && Array.isArray(data.data.list) ? data.data.list : [];
  var label = smdlStr(settings.qualityLabel).trim().toLowerCase();
  var resources = list
    .filter(function (row) { return row && row.url; })
    .map(function (row) {
      return {
        name: "金牌·" + (smdlStr(row.resolutionName) || "播放"),
        description: smdlStr(row.resolutionName),
        url: smdlStr(row.url),
        customHeaders: {
          "User-Agent": SMDL_UA,
          Origin: domain,
          Referer: domain + "/",
        },
      };
    });
  if (label) {
    resources.sort(function (a, b) {
      var am = a.name.toLowerCase().indexOf(label) >= 0 ? 0 : 1;
      var bm = b.name.toLowerCase().indexOf(label) >= 0 ? 0 : 1;
      return am - bm;
    });
  }
  return resources;
}

async function jinpaiDetail(settings, vodId) {
  var data = await jinpaiGet("/api/mw-movie/anonymous/video/detail", { id: vodId });
  var raw = data.data && typeof data.data === "object" ? data.data : null;
  if (!raw) throw new Error("金牌详情无数据");
  var base = jinpaiItem(raw);
  var episodeList = Array.isArray(raw.episodeList) ? raw.episodeList : [];
  var episodes = episodeList.map(function (ep, idx) {
    return {
      name: smdlStr(ep.name) || "第" + (idx + 1) + "集",
      url: "",
      link: "smdl://jinpai-play/" + vodId + "/" + smdlStr(ep.nid),
      nid: smdlStr(ep.nid),
    };
  });
  var prefetch = Math.max(0, parseInt(settings.prefetchCount, 10) || 0);
  for (var i = 0; i < Math.min(prefetch, episodes.length); i++) {
    try {
      var resources = await jinpaiEpisodeResources(settings, vodId, episodes[i].nid);
      if (resources.length) episodes[i].url = resources[0].url;
    } catch (e) {}
  }
  base.description = smdlStripTags(raw.vodContent || raw.vod_content || base.description);
  base.peoples = smdlPeoples(raw.vodActor || raw.vod_actor, raw.vodDirector || raw.vod_director);
  base.mediaType = episodes.length > 1 ? "tv" : "movie";
  base.episodeItems = smdlEpisodeItems(episodes, "jinpai-" + vodId);
  if (episodes.length === 1 && episodes[0].url) base.videoUrl = episodes[0].url;
  return base;
}

/* ---------------- CMS 采集 ---------------- */

function cmsApiBase(settings, linkApi) {
  var api = smdlStr(linkApi || settings.customCmsApi).trim();
  return api || SMDL_DEFAULT_CMS_API;
}

function cmsUrl(api, params) {
  var sep = api.indexOf("?") >= 0 ? (/[?&]$/.test(api) ? "" : "&") : "?";
  var qs = Object.keys(params)
    .filter(function (k) { return params[k] !== "" && params[k] != null; })
    .map(function (k) { return k + "=" + encodeURIComponent(String(params[k])); })
    .join("&");
  return api + sep + qs;
}

async function cmsGet(settings, params, linkApi) {
  var api = cmsApiBase(settings, linkApi);
  var resp = await Widget.http.get(cmsUrl(api, params), {
    headers: { "User-Agent": SMDL_UA, Accept: "application/json, text/plain, */*" },
  });
  var data = smdlParseData(resp);
  if (!data || typeof data !== "object" || !Array.isArray(data.list)) {
    throw new Error("CMS 接口无返回，请检查全局参数里的自定义 CMS 接口地址");
  }
  return { api: api, data: data };
}

function cmsItem(raw, api, settings) {
  var id = smdlStr(raw.vod_id);
  var pic = smdlStr(raw.vod_pic);
  var isCustom = api && api !== SMDL_DEFAULT_CMS_API;
  var item = {
    id: "cms-" + id,
    type: "url",
    title: smdlStr(raw.vod_name),
    coverUrl: pic,
    posterPath: pic,
    releaseDate: smdlStr(raw.vod_year),
    genreTitle: "CMS" + (raw.type_name ? "·" + raw.type_name : ""),
    description: smdlStr(raw.vod_remarks),
    link: "smdl://cms/" + id + (isCustom ? "?api=" + encodeURIComponent(api) : ""),
  };
  var score = parseFloat(raw.vod_douban_score || raw.vod_score);
  if (score > 0) item.rating = score;
  return item;
}

async function cmsList(settings, category, page) {
  var result = await cmsGet(settings, { ac: "videolist", pg: page, t: category || "" });
  return result.data.list
    .map(function (raw) { return cmsItem(raw, result.api, settings); })
    .filter(function (it) { return it.title; });
}

async function cmsSearch(settings, keyword) {
  var result = await cmsGet(settings, { ac: "list", wd: keyword, pg: 1 });
  return result.data.list
    .map(function (raw) { return cmsItem(raw, result.api, settings); })
    .filter(function (it) { return it.title; });
}

function cmsParseLines(raw) {
  var froms = smdlStr(raw.vod_play_from).split("$$$");
  var urls = smdlStr(raw.vod_play_url).split("$$$");
  var lines = [];
  urls.forEach(function (group, gi) {
    var episodes = [];
    group.split("#").forEach(function (part) {
      if (!part) return;
      var idx = part.indexOf("$");
      if (idx > 0) episodes.push({ name: part.slice(0, idx), url: part.slice(idx + 1) });
      else if (/^https?:\/\//.test(part)) episodes.push({ name: "播放", url: part });
    });
    if (episodes.length) lines.push({ name: froms[gi] || "线路" + (gi + 1), episodes: episodes });
  });
  return lines;
}

async function cmsDetail(settings, vodId, linkApi) {
  var result = await cmsGet(settings, { ac: "detail", ids: vodId }, linkApi);
  var raw = result.data.list[0];
  if (!raw) throw new Error("CMS 详情无数据");
  var base = cmsItem(raw, result.api, settings);
  var lines = cmsParseLines(raw);
  if (!lines.length) throw new Error("CMS 该条目没有播放地址");
  var line = smdlPickLine(lines, settings.qualityLabel);
  base.genreTitle = "CMS·" + (raw.type_name ? raw.type_name + "·" : "") + line.name;
  base.description = smdlStripTags(raw.vod_content || raw.vod_blurb || base.description);
  base.peoples = smdlPeoples(raw.vod_actor, raw.vod_director);
  base.mediaType =
    smdlStr(raw.type_id_1) === "1" ? "movie" : line.episodes.length > 1 ? "tv" : "movie";
  base.episodeItems = smdlEpisodeItems(line.episodes, "cms-" + vodId);
  if (line.episodes.length === 1) base.videoUrl = line.episodes[0].url;
  return base;
}

/* ---------------- Rex 入口函数 ---------------- */

async function loadDefaultList(params) {
  params = params || {};
  smdlSaveSettings(params);
  var settings = smdlSettings(params);
  var page = Math.max(1, parseInt(params.page, 10) || 1);
  if (settings.defaultSite === "jinpai") return jinpaiList("home", page);
  if (settings.defaultSite === "cms") return cmsList(settings, "", page);
  return ikanbotList(settings, "movie", page);
}

async function loadIkanbotList(params) {
  params = params || {};
  smdlSaveSettings(params);
  var settings = smdlSettings(params);
  var page = Math.max(1, parseInt(params.page, 10) || 1);
  return ikanbotList(settings, smdlStr(params.category) || "movie", page);
}

async function loadJinpaiList(params) {
  params = params || {};
  smdlSaveSettings(params);
  var page = Math.max(1, parseInt(params.page, 10) || 1);
  return jinpaiList(smdlStr(params.category) || "home", page);
}

async function loadCmsList(params) {
  params = params || {};
  smdlSaveSettings(params);
  var settings = smdlSettings(params);
  var page = Math.max(1, parseInt(params.page, 10) || 1);
  return cmsList(settings, smdlStr(params.category), page);
}

async function search(params) {
  params = params || {};
  smdlSaveSettings(params);
  var settings = smdlSettings(params);
  var keyword = smdlStr(params.keyword || params.query).trim();
  if (!keyword) return [];
  if (settings.aggregateSearch !== "enable") {
    if (settings.defaultSite === "jinpai") return jinpaiSearch(keyword);
    if (settings.defaultSite === "cms") return cmsSearch(settings, keyword);
    return ikanbotSearch(settings, keyword);
  }
  var jobs = [
    ikanbotSearch(settings, keyword).catch(function () { return []; }),
    cmsSearch(settings, keyword).catch(function () { return []; }),
    jinpaiSearch(keyword).catch(function () { return []; }),
  ];
  var results = await Promise.all(jobs);
  var merged = [];
  var seen = {};
  results.forEach(function (list) {
    (list || []).forEach(function (it) {
      if (it && it.link && !seen[it.link]) {
        seen[it.link] = 1;
        merged.push(it);
      }
    });
  });
  return merged;
}

async function loadDetail(link) {
  var settings = smdlSettings(null);
  var raw = smdlStr(link);
  var m;
  if ((m = /^smdl:\/\/ikanbot\/(.+)$/.exec(raw))) {
    return ikanbotDetail(settings, decodeURIComponent(m[1]));
  }
  if ((m = /^smdl:\/\/jinpai\/([^/?#]+)$/.exec(raw))) {
    return jinpaiDetail(settings, decodeURIComponent(m[1]));
  }
  if ((m = /^smdl:\/\/cms\/([^/?#]+)(?:\?api=([^&]+))?$/.exec(raw))) {
    var linkApi = m[2] ? decodeURIComponent(m[2]) : "";
    return cmsDetail(settings, decodeURIComponent(m[1]), linkApi);
  }
  return null;
}

async function loadResource(params) {
  params = params || {};
  smdlSaveSettings(params);
  var settings = smdlSettings(params);
  var link = smdlStr(params.link);
  var m = /^smdl:\/\/jinpai-play\/([^/]+)\/(.+)$/.exec(link);
  if (m) {
    var resources = await jinpaiEpisodeResources(
      settings,
      decodeURIComponent(m[1]),
      decodeURIComponent(m[2])
    );
    if (resources.length) return resources;
    throw new Error("金牌未返回播放地址");
  }
  var url = smdlStr(params.videoUrl) || (/^https?:\/\//.test(link) ? link : "");
  if (url) return [{ name: "直链", url: url }];
  return [];
}
