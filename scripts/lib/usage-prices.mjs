// API list prices in USD per million tokens. Every number is copied from the provider's own
// page on the date shown. To add a model, read that page again. Never estimate a price:
// a model that is missing here is reported as "price unknown".

export const SOURCES = {
  anthropic: { url: "https://platform.claude.com/docs/en/about-claude/pricing", read: "2026-12-27" },
  openai: { url: "https://developers.openai.com/api/docs/pricing", read: "2026-12-27" },
};

// Columns in the order of Anthropic's table: input, 5-minute cache write, 1-hour cache write, cache read, output.
const claude = (input, write5m, write1h, cached, output, more) =>
  ({ source: "anthropic", input, cached, write5m, write1h, output, ...more });
// Codex logs give no cache-write lifetime, so OpenAI's two write prices cannot be applied.
const openai = (input, cached, output, more) => ({ source: "openai", input, cached, output, ...more });
// OpenAI charges the long prices for a whole request above 272,000 input tokens, cached input included.
const long = (input, cached, output) => ({ long: { over: 272_000, input, cached, output } });

export const PRICES = {
  "claude-fable-5-2": claude(8, 10, 16, 0.2, 40, { fast: claude(16, 20, 32, 0.4, 80) }),
  "claude-fable-5-1": claude(10, 12.5, 20, 0.25, 50),
  "claude-fable-5": claude(10, 12.5, 20, 1, 50),
  "claude-opus-5-6": claude(4, 5, 8, 0.2, 20, { fast: claude(8, 10, 16, 0.4, 40) }),
  "claude-opus-5-5": claude(4, 5, 8, 0.2, 20, { fast: claude(8, 10, 16, 0.4, 40) }),
  "claude-opus-5": claude(5, 6.25, 10, 0.5, 25, { fast: claude(10, 12.5, 20, 1, 50) }),
  "claude-opus-4-8": claude(5, 6.25, 10, 0.5, 25),
  "claude-opus-4-7": claude(5, 6.25, 10, 0.5, 25),
  "claude-opus-4-6": claude(5, 6.25, 10, 0.5, 25),
  "claude-opus-4-5": claude(5, 6.25, 10, 0.5, 25),
  "claude-sonnet-5-6": claude(2, 2.5, 4, 0.1, 10),
  "claude-sonnet-5-5": claude(2, 2.5, 4, 0.1, 10),
  "claude-sonnet-5": claude(2, 2.5, 4, 0.2, 10),
  "claude-sonnet-4-6": claude(3, 3.75, 6, 0.3, 15),
  "claude-haiku-5-5": claude(0.1, 0.125, 0.2, 0.01, 0.5, { long: { over: 100_000, ...claude(0.5, 0.625, 1, 0.05, 2.5) } }),
  "claude-haiku-4-5": claude(1, 1.25, 2, 0.1, 5),

  "gpt-6.3-astra": openai(8, 0.4, 40, long(16, 0.8, 60)),
  "gpt-6.2-astra": openai(8, 0.4, 40, long(16, 0.8, 60)),
  "gpt-6-astra": openai(10, 1, 50, long(20, 2, 75)),
  "gpt-6.2-sol": openai(2, 0.1, 10, long(4, 0.2, 15)),
  "gpt-6.1-sol": openai(2, 0.1, 10, long(4, 0.2, 15)),
  "gpt-6-sol": openai(2, 0.2, 10, long(4, 0.4, 15)),
  "gpt-6.1-terra": openai(1, 0.05, 5, long(2, 0.1, 7.5)),
  "gpt-6-luna": openai(0.1, 0.01, 0.5, long(0.2, 0.02, 0.75)),
  "gpt-5.6-sol": openai(5, 0.5, 30, long(10, 1, 45)),
  "gpt-5.6-terra": openai(2, 0.2, 12, long(4, 0.4, 18)),
  "gpt-5.6-luna": openai(0.2, 0.02, 1.2, long(0.4, 0.04, 1.8)),
  "gpt-5.5": openai(5, 0.5, 30, long(10, 1, 45)),
  "gpt-5.4": openai(2.5, 0.25, 15, long(5, 0.5, 22.5)),
  "gpt-5.4-mini": openai(0.75, 0.075, 4.5),
  "gpt-5.3-codex": openai(1.75, 0.175, 14),
  "gpt-5.2": openai(1.75, 0.175, 14),
};

const RATES = ["input", "cached", "write5m", "write1h", "output"];

// The rates for one call, plus a plain label when they differ from the standard ones.
// `speed`, `region` and `service` are set only when the log records them.
export function priceOf(call, table = PRICES) {
  const name = call.model.replace(/-20\d{6}$/, "");
  const model = Object.hasOwn(table, name) ? table[name] : null;
  const labels = [];
  let row = model;
  if (model?.long && call.input > model.long.over) {
    row = model.long;
    labels.push(`prompt over ${model.long.over.toLocaleString("en-US")} tokens`);
  }
  if (call.speed === "fast") { row = model?.fast; labels.push("fast mode"); }
  if (call.service === "other") { row = null; labels.push("other service tier"); }
  // Anthropic: US-only inference costs 1.1 times every token price.
  const times = call.region === "us" ? 1.1 : 1;
  if (times !== 1) labels.push("US-only inference");
  const rates = row && Object.fromEntries(RATES.filter(key => key in row).map(key =>
    [key, times === 1 ? row[key] : +(row[key] * times).toFixed(6)]));
  return { rates: rates || null, tier: labels.join(", "), source: model?.source ?? null };
}
