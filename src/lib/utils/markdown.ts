/**
 * Minimal, XSS-safe markdown renderer for channel intros, campaign descriptions, and results.
 * Escapes ALL HTML before applying a strict subset of Markdown syntax:
 * headings (#/##/###), paragraphs, bold, italic, inline code, safe https? links,
 * unordered/ordered lists, blockquotes, horizontal rules, fenced code blocks, and GFM tables.
 */
function escapeHtml(raw: string): string {
	return raw
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

function renderInline(escaped: string): string {
	// Protect inline code spans so asterisks/brackets inside code aren't formatted.
	const codeSpans: string[] = [];
	let out = escaped.replace(/`([^`]+)`/g, (_match, code: string) => {
		const token = `\u0000CODE${codeSpans.length}\u0000`;
		codeSpans.push(`<code class="rounded bg-muted px-1 py-0.5 font-mono text-xs">${code}</code>`);
		return token;
	});
	// Bold: **text**
	out = out.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold text-foreground">$1</strong>');
	// Italic: *text*
	out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
	// Safe links: [label](https://...)
	out = out.replace(
		/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
		'<a href="$2" target="_blank" rel="noopener noreferrer" class="underline underline-offset-2 text-primary hover:opacity-80">$1</a>'
	);
	// Restore inline code spans.
	out = out.replace(/\u0000CODE(\d+)\u0000/g, (_m, idx: string) => codeSpans[Number(idx)] ?? '');
	return out;
}

function isTableSeparator(line: string): boolean {
	return /^\|?(\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?$/.test(line.trim());
}

function splitTableRow(line: string): string[] {
	let trimmed = line.trim();
	if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
	if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);
	return trimmed.split('|').map((cell) => cell.trim());
}

function parseTableAligns(separatorLine: string): Array<'left' | 'center' | 'right'> {
	return splitTableRow(separatorLine).map((cell) => {
		const left = cell.startsWith(':');
		const right = cell.endsWith(':');
		if (left && right) return 'center';
		if (right) return 'right';
		return 'left';
	});
}

function isHorizontalRule(line: string): boolean {
	return /^(-{3,}|\*{3,}|_{3,})$/.test(line);
}

export function renderSafeMarkdown(source: string): string {
	if (!source?.trim()) return '';
	const lines = escapeHtml(source).split(/\r?\n/);
	const html: string[] = [];

	let i = 0;
	let inUl = false;
	let inOl = false;
	let inBlockquote = false;

	const closeLists = () => {
		if (inUl) {
			html.push('</ul>');
			inUl = false;
		}
		if (inOl) {
			html.push('</ol>');
			inOl = false;
		}
	};

	const closeBlockquote = () => {
		if (inBlockquote) {
			html.push('</blockquote>');
			inBlockquote = false;
		}
	};

	const closeBlocks = () => {
		closeLists();
		closeBlockquote();
	};

	while (i < lines.length) {
		const rawLine = lines[i];
		const trimmed = rawLine.trim();

		// Fenced code blocks: ``` ... ``` (preserve exact whitespace; bypass renderInline).
		if (trimmed.startsWith('```')) {
			closeBlocks();
			const codeLines: string[] = [];
			i += 1;
			while (i < lines.length && !lines[i].trim().startsWith('```')) {
				codeLines.push(lines[i]);
				i += 1;
			}
			// Skip closing fence if present.
			if (i < lines.length) i += 1;
			html.push(
				`<pre class="my-3 overflow-x-auto rounded-lg border border-border bg-muted/60 p-3 font-mono text-xs leading-snug text-foreground"><code>${codeLines.join('\n')}</code></pre>`
			);
			continue;
		}

		if (!trimmed) {
			closeBlocks();
			i += 1;
			continue;
		}

		// GFM pipe tables: header row + separator row + 0+ body rows.
		if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
			closeBlocks();
			const headers = splitTableRow(rawLine);
			const aligns = parseTableAligns(lines[i + 1]);
			i += 2;
			const bodyRows: string[][] = [];
			while (i < lines.length) {
				const rowLine = lines[i].trim();
				if (!rowLine || !rowLine.includes('|')) break;
				bodyRows.push(splitTableRow(rowLine));
				i += 1;
			}

			const alignClass = (idx: number) => {
				const a = aligns[idx] ?? 'left';
				return a === 'right' ? 'text-right' : a === 'center' ? 'text-center' : 'text-left';
			};

			const thead = headers
				.map(
					(cell, idx) =>
						`<th class="border-b border-border px-3 py-2 font-semibold text-foreground ${alignClass(idx)}">${renderInline(cell)}</th>`
				)
				.join('');
			const tbody = bodyRows
				.map((cells) => {
					const tds = headers
						.map(
							(_h, idx) =>
								`<td class="border-b border-border/60 px-3 py-2 text-muted-foreground ${alignClass(idx)}">${renderInline(cells[idx] ?? '')}</td>`
						)
						.join('');
					return `<tr>${tds}</tr>`;
				})
				.join('');

			html.push(
				`<div class="my-3 overflow-x-auto rounded-lg border border-border/70"><table class="w-full border-collapse text-xs"><thead class="bg-muted/50"><tr>${thead}</tr></thead><tbody>${tbody}</tbody></table></div>`
			);
			continue;
		}

		// Horizontal rule.
		if (isHorizontalRule(trimmed)) {
			closeBlocks();
			html.push('<hr class="my-4 border-border" />');
			i += 1;
			continue;
		}

		// Blockquote (remember `>` is already HTML-escaped to `&gt;`).
		if (trimmed.startsWith('&gt;')) {
			closeLists();
			if (!inBlockquote) {
				html.push(
					'<blockquote class="my-3 border-l-2 border-primary/50 pl-3 text-sm italic text-muted-foreground">'
				);
				inBlockquote = true;
			}
			const content = trimmed.replace(/^&gt;\s?/, '');
			html.push(`<p class="my-1 leading-relaxed">${renderInline(content)}</p>`);
			i += 1;
			continue;
		}

		closeBlockquote();

		if (trimmed.startsWith('### ')) {
			closeLists();
			html.push(
				`<h3 class="mt-4 mb-1.5 text-base font-semibold text-foreground">${renderInline(trimmed.slice(4))}</h3>`
			);
		} else if (trimmed.startsWith('## ')) {
			closeLists();
			html.push(
				`<h2 class="mt-4 mb-2 text-lg font-semibold text-foreground">${renderInline(trimmed.slice(3))}</h2>`
			);
		} else if (trimmed.startsWith('# ')) {
			closeLists();
			html.push(
				`<h1 class="mb-2 text-2xl font-bold tracking-tight text-foreground">${renderInline(trimmed.slice(2))}</h1>`
			);
		} else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
			if (inOl) {
				html.push('</ol>');
				inOl = false;
			}
			if (!inUl) {
				html.push('<ul class="my-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">');
				inUl = true;
			}
			html.push(`<li>${renderInline(trimmed.slice(2))}</li>`);
		} else if (/^\d+\.\s+/.test(trimmed)) {
			if (inUl) {
				html.push('</ul>');
				inUl = false;
			}
			if (!inOl) {
				html.push('<ol class="my-2 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">');
				inOl = true;
			}
			html.push(`<li>${renderInline(trimmed.replace(/^\d+\.\s+/, ''))}</li>`);
		} else {
			closeLists();
			html.push(`<p class="my-2 text-sm leading-relaxed text-muted-foreground">${renderInline(trimmed)}</p>`);
		}

		i += 1;
	}

	closeBlocks();
	return html.join('\n');
}
