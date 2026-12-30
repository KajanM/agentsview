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

const personIcon = '<circle cx="8" cy="5" r="2.5"/><path d="M3 14v-1a5 5 0 0 1 10 0v1"/>';
const clockIcon = '<circle cx="8" cy="8" r="6"/><path d="M8 4.5V8l2.5 1.5"/>';
const iconsByTone = {
  error: '<path d="m4 4 8 8m0-8-8 8"/>',
  warning: '<path d="M8 2 15 14H1L8 2Zm0 4.5V9m0 2.5h.01"/>',
  success: '<path d="m3 8 3 3 7-7"/>',
  danger: '<path d="M8 2 3 4v4a6 6 0 0 0 5 6 6 6 0 0 0 5-6V4L8 2Zm0 4v2m0 2h.01"/>',
  mode: '<path d="M3 8h10M9 4l4 4-4 4"/>',
  owner: personIcon,
  neutral: '<circle cx="8" cy="8" r="6"/><path d="M8 7.5v4m0-7h.01"/>',
} satisfies Record<keyof typeof wordsByTone, string>;
const iconsByWord = new Map([
  ["blocked", '<circle cx="8" cy="8" r="6"/><path d="m4 4 8 8"/>'],
  ["needs you", personIcon],
  [
    "observed",
    '<path d="M1 8c2-3 4-4.5 7-4.5S13 5 15 8c-2 3-4 4.5-7 4.5S3 11 1 8Z"/><circle cx="8" cy="8" r="1.5"/>',
  ],
  ["pending", clockIcon],
  ["waiting", clockIcon],
]);

function isPillTone(value: unknown): value is keyof typeof iconsByTone {
  return typeof value === "string" && Object.hasOwn(iconsByTone, value);
}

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
    const status = wordTones.find(
      ({ word }) => lower === word || lower.startsWith(`${word} `) || lower.startsWith(`${word}:`),
    );
    if (!status) continue;
    addText(text.slice(cursor, match.index));
    tokens.push({ type: pillType, raw, label, ...status });
    cursor = match.index + raw.length;
  }
  if (!cursor) return undefined;
  addText(text.slice(cursor));
  return tokens;
}

export const piEmphasisRenderer: TokenizerAndRendererExtension = {
  name: pillType,
  renderer(token) {
    if (typeof token.label !== "string" || !isPillTone(token.tone)) return false;
    const label = this.parser.parseInline([{ type: "text", raw: token.label, text: token.label }]);
    const shape =
      (typeof token.word === "string" ? iconsByWord.get(token.word) : undefined) ??
      iconsByTone[token.tone];
    // Decorative SVG adds no text, and the hidden brackets preserve Find offsets.
    const icon = `<svg class="pi-status-icon" aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${shape}</svg>`;
    return `<span class="pi-status-pill pi-status-pill--${token.tone}">${icon}<span class="pi-status-delimiter">[[</span>${label}<span class="pi-status-delimiter">]]</span></span>`;
  },
};
