import type { Token, TokenizerAndRendererExtension } from "marked";

const wordsByTone = {
  error: "failed|blocked|broken|unsafe|fail|failing|error|rejected|down",
  warning:
    "needs you|decision|unverified|partial|skipped|in progress|pending|at risk|needs review|waiting|review|todo|stale|draft",
  success:
    "done|passed|observed|fixed|live|recommended|keep|pass|ready|merged|safe|verified|shipped|ok|approved|complete|completed|finished|healthy",
  danger: "costs money|destructive|irreversible",
  mode: "brainstorm|investigate|preview|implement|qualify",
  owner: "owned|shared|foreign",
  neutral: "inferred|new|changed|optional",
};
const wordTones = Object.entries(wordsByTone).flatMap(([tone, words]) =>
  words.split("|").map((word) => ({ word, tone })),
);

const pillType = "piEmphasisPill";

/** Split a plain Markdown text token, leaving unrecognized bracketed text literal. */
export function piEmphasisTokens(text: string): Token[] | undefined {
  const tokens: Token[] = [];
  let cursor = 0;
  const addText = (value: string) => {
    if (value) tokens.push({ type: "text", raw: value, text: value });
  };
  for (const match of text.matchAll(/\[\[([^[\]\n]{1,32})\]\]/g)) {
    const raw = match[0];
    const label = raw.slice(2, -2);
    const lower = label.toLowerCase();
    const tone = wordTones.find(
      ({ word }) => lower === word || lower.startsWith(`${word} `) || lower.startsWith(`${word}:`),
    )?.tone;
    if (!tone) continue;
    addText(text.slice(cursor, match.index));
    tokens.push({ type: pillType, raw, label, tone });
    cursor = match.index + raw.length;
  }
  if (!cursor) return undefined;
  addText(text.slice(cursor));
  return tokens;
}

export const piEmphasisRenderer: TokenizerAndRendererExtension = {
  name: pillType,
  renderer(token) {
    if (typeof token.label !== "string" || typeof token.tone !== "string") return false;
    const label = this.parser.parseInline([{ type: "text", raw: token.label, text: token.label }]);
    // Find indexes unstyled Markdown. Keeping the original characters in text
    // nodes gives it the same offsets while CSS hides the brackets in the pill.
    return `<span class="pi-status-pill pi-status-pill--${token.tone}"><span class="pi-status-delimiter">[[</span>${label}<span class="pi-status-delimiter">]]</span></span>`;
  },
};
