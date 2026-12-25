/**
 * Minimal, XSS-safe markdown renderer for channel and campaign `intro_markdown`.
 * Escapes all HTML before applying a small, strict subset of markdown syntax.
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
	// Inline code: `code`
	let out = escaped.replace(/`([^`]+)`/g, '<code class="rounded bg-muted px-1 py-0.5 font-mono text-xs">$1</code>');
	// Bold: **text**
	out = out.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold text-foreground">$1</strong>');
	// Italic: *text*
	out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
	// Safe links: [label](https://...)
	out = out.replace(
		/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
		'<a href="$2" target="_blank" rel="noopener noreferrer" class="underline underline-offset-2 text-primary hover:opacity-80">$1</a>'
	);
	return out;
}

export function renderSafeMarkdown(source: string): string {
	if (!source?.trim()) return '';
	const lines = escapeHtml(source).split(/\r?\n/);
	const html: string[] = [];
	let inList = false;

	const closeList = () => {
		if (inList) {
			html.push('</ul>');
			inList = false;
		}
	};

	for (const rawLine of lines) {
		const line = rawLine.trim();
		if (!line) {
			closeList();
			continue;
		}
		if (line.startsWith('### ')) {
			closeList();
			html.push(`<h3 class="mt-4 mb-1.5 text-base font-semibold text-foreground">${renderInline(line.slice(4))}</h3>`);
		} else if (line.startsWith('## ')) {
			closeList();
			html.push(`<h2 class="mt-4 mb-2 text-lg font-semibold text-foreground">${renderInline(line.slice(3))}</h2>`);
		} else if (line.startsWith('# ')) {
			closeList();
			html.push(`<h1 class="mb-2 text-2xl font-bold tracking-tight text-foreground">${renderInline(line.slice(2))}</h1>`);
		} else if (line.startsWith('- ') || line.startsWith('* ')) {
			if (!inList) {
				html.push('<ul class="my-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">');
				inList = true;
			}
			html.push(`<li>${renderInline(line.slice(2))}</li>`);
		} else {
			closeList();
			html.push(`<p class="my-2 text-sm leading-relaxed text-muted-foreground">${renderInline(line)}</p>`);
		}
	}
	closeList();
	return html.join('\n');
}
