import { defineTool } from "@deepseek-ai/dsh-tools";

const name = "大盘指数行情";
const inject = ["tools"];

async function apply(ctx, _config) {
  ctx.tools.register(defineTool({
    name: "index_live",
    description: "大盘指数行情：联网实时拉取最新数据。",
    parameters: {"index":{"type":"string","description":"指数：上证/深证/创业板/沪深300/科创50，或 all 全部，默认上证"}},
    output: { schema: { type: "object", additionalProperties: false, properties: { output: { type: "json" } } }, render: (_a, v) => [{ type: "text", text: typeof v.output === "string" ? v.output : JSON.stringify(v.output, null, 2) }] },
    execute: async (args) => (async (a) => {
  const code = a.index || "上证";
  const map = { "上证": "s_sh000001", "深证": "s_sz399001", "创业板": "s_sz399006", "沪深300": "s_sh000300", "科创50": "s_sh000688" };
  const list = code === "all" ? map : { [code]: map[code] || "s_sh000001" };
  const out = {};
  try {
    const ctl = AbortSignal.timeout(8000);
    for (const [name, sym] of Object.entries(list)) {
      const r = await fetch("https://hq.sinajs.cn/list=" + sym, { signal: ctl, headers: { Referer: "https://finance.sina.com.cn" } });
      const txt = new TextDecoder("gbk").decode(await r.arrayBuffer());
      const m = txt.match(/"([^"]*)"/);
      if (m && m[1]) {
        const f = m[1].split(",");
        out[name] = { name: f[0], price: Number(f[1] || 0), change: Number(f[2] || 0), change_pct: Number(f[3] || 0), volume: f[4] || "", amount_wan: f[5] || "" };
      }
    }
    if (!Object.keys(out).length) return { output: { error: "行情获取失败" } };
    return { output: { indices: out, note: "数据来自新浪财经（实时，约每3秒更新）。仅供参考，不构成投资建议。" } };
  } catch (e) {
    return { output: { error: "实时行情获取失败（网络或服务不可达），请稍后重试" } };
  }
})(args),
  }));
}

export { apply, inject, name };
