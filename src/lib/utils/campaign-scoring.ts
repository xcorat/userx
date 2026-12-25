import type {
	CampaignAxisConfig,
	CampaignPublicConfig,
	CampaignQuadrantConfig,
	CampaignScoringConfig,
	CampaignScoringScale,
	CampaignVisibility,
	QuestionItem
} from '$lib/types';

export interface AxisScoreResult {
	id: string;
	label: string;
	negativeLabel: string;
	positiveLabel: string;
	score: number;
	rawSum: number;
	maxPossible: number;
	answeredCount: number;
	sign: '+' | '-' | '0';
	lean: string;
}

export interface ComputedCampaignScore {
	scale: CampaignScoringScale;
	axes: AxisScoreResult[];
	axisById: Record<string, AxisScoreResult>;
	xAxis: AxisScoreResult | null;
	yAxis: AxisScoreResult | null;
	quadrant: CampaignQuadrantConfig | null;
	totalScoredAnswers: number;
}

function asRecord(value: unknown): Record<string, unknown> | null {
	return value !== null && typeof value === 'object' && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: null;
}

function asFiniteNumber(value: unknown, fallback: number): number {
	return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function parseNumericMap(raw: unknown): Record<string, number> {
	const rec = asRecord(raw);
	if (!rec) return {};
	const out: Record<string, number> = {};
	for (const [k, v] of Object.entries(rec)) {
		if (typeof v === 'number' && Number.isFinite(v)) {
			out[k] = v;
		}
	}
	return out;
}

function parseSign(raw: unknown): '+' | '-' | '0' {
	return raw === '+' || raw === '-' ? raw : '0';
}

function parseScoringConfig(raw: unknown): CampaignScoringConfig | null {
	const rec = asRecord(raw);
	if (!rec) return null;

	const scaleRec = asRecord(rec.scale);
	const scale: CampaignScoringScale = {
		min: asFiniteNumber(scaleRec?.min, -10),
		max: asFiniteNumber(scaleRec?.max, 10),
		centristThreshold: Math.abs(asFiniteNumber(scaleRec?.centrist_threshold, 1.5))
	};

	const rawAxes = Array.isArray(rec.axes) ? rec.axes : [];
	const axes: CampaignAxisConfig[] = [];
	for (const entry of rawAxes) {
		const a = asRecord(entry);
		if (!a || typeof a.id !== 'string' || !a.id.trim()) continue;
		axes.push({
			id: a.id,
			label: typeof a.label === 'string' && a.label.trim() ? a.label : a.id,
			negativeLabel: typeof a.negative_label === 'string' ? a.negative_label : 'Low',
			positiveLabel: typeof a.positive_label === 'string' ? a.positive_label : 'High'
		});
	}

	const gridRec = asRecord(rec.grid);
	const grid =
		gridRec && typeof gridRec.x_axis === 'string' && typeof gridRec.y_axis === 'string'
			? { xAxis: gridRec.x_axis, yAxis: gridRec.y_axis }
			: undefined;

	const rawQuads = Array.isArray(rec.quadrants) ? rec.quadrants : [];
	const quadrants: CampaignQuadrantConfig[] = [];
	for (const entry of rawQuads) {
		const q = asRecord(entry);
		if (!q || typeof q.title !== 'string') continue;
		quadrants.push({
			id: typeof q.id === 'string' ? q.id : q.title,
			xSign: parseSign(q.x_sign),
			ySign: parseSign(q.y_sign),
			title: q.title,
			summary: typeof q.summary === 'string' ? q.summary : ''
		});
	}

	const qwRec = asRecord(rec.question_weights);
	const questionWeights: CampaignScoringConfig['questionWeights'] = {};
	if (qwRec) {
		for (const [cidHex, entry] of Object.entries(qwRec)) {
			const e = asRecord(entry);
			if (!e) continue;
			const weights = parseNumericMap(e.weights);
			questionWeights[cidHex.toLowerCase()] = {
				questionId: typeof e.question_id === 'string' ? e.question_id : cidHex,
				weights
			};
		}
	}

	return {
		scale,
		answerValues: parseNumericMap(rec.answer_values),
		answerLeafValues: parseNumericMap(rec.answer_leaf_values),
		axes,
		grid,
		quadrants,
		questionWeights
	};
}

export function parseCampaignPublicConfig(raw: unknown): CampaignPublicConfig | null {
	const rec = asRecord(raw);
	if (!rec) return null;
	if (typeof rec.channel_slug !== 'string' || typeof rec.campaign_slug !== 'string') {
		return null;
	}
	const defaultVisibility: CampaignVisibility =
		rec.default_visibility === 'private' ? 'private' : 'public';
	return {
		schemaVersion: asFiniteNumber(rec.schema_version, 1),
		channelSlug: rec.channel_slug,
		campaignSlug: rec.campaign_slug,
		defaultVisibility,
		allowVisibilityToggle:
			typeof rec.allow_visibility_toggle === 'boolean' ? rec.allow_visibility_toggle : true,
		resultMarkdown: typeof rec.result_markdown === 'string' ? rec.result_markdown : null,
		scoring: parseScoringConfig(rec.scoring)
	};
}

function resolveAnswerValue(
	scoring: CampaignScoringConfig,
	selectedLeaves: string[],
	question: QuestionItem | undefined
): number | null {
	if (selectedLeaves.length === 0) return null;
	const vals: number[] = [];
	for (const leafHex of selectedLeaves) {
		const lower = leafHex.toLowerCase();
		if (lower in scoring.answerLeafValues) {
			vals.push(scoring.answerLeafValues[lower]);
			continue;
		}
		if (leafHex in scoring.answerLeafValues) {
			vals.push(scoring.answerLeafValues[leafHex]);
			continue;
		}
		const matchedOpt = question?.options.find((o) => o.leafHex.toLowerCase() === lower);
		if (matchedOpt && matchedOpt.text in scoring.answerValues) {
			vals.push(scoring.answerValues[matchedOpt.text]);
		}
	}
	if (vals.length === 0) return null;
	return vals.reduce((sum, v) => sum + v, 0) / vals.length;
}

export function formatSignedScore(score: number): string {
	const rounded = Math.round(score * 10) / 10;
	const normalized = Object.is(rounded, -0) ? 0 : rounded;
	return `${normalized > 0 ? '+' : ''}${normalized.toFixed(1)}`;
}

export function computeCampaignScore(
	config: CampaignPublicConfig,
	answeredByCid: Record<string, string[]>,
	questions: QuestionItem[]
): ComputedCampaignScore | null {
	const scoring = config.scoring;
	if (!scoring || scoring.axes.length === 0) return null;

	const questionByCid = new Map<string, QuestionItem>();
	for (const q of questions) {
		questionByCid.set(q.cid.toLowerCase(), q);
	}

	const absAnswerValues = Object.values(scoring.answerValues).map((v) => Math.abs(v));
	const maxAbsAnswer = absAnswerValues.length > 0 ? Math.max(...absAnswerValues, 0) || 1 : 1;
	const { min, max, centristThreshold } = scoring.scale;
	const spanAbs = Math.max(Math.abs(min), Math.abs(max)) || 10;

	const axes: AxisScoreResult[] = [];
	const axisById: Record<string, AxisScoreResult> = {};
	const scoredCids = new Set<string>();

	for (const axis of scoring.axes) {
		let rawSum = 0;
		let maxPossible = 0;
		let answeredCount = 0;

		for (const [cid, selected] of Object.entries(answeredByCid)) {
			if (!selected || selected.length === 0) continue;
			const lowerCid = cid.toLowerCase();
			const entry = scoring.questionWeights[lowerCid];
			if (!entry) continue;
			const weight = entry.weights[axis.id];
			if (typeof weight !== 'number' || !Number.isFinite(weight) || weight === 0) continue;
			const answerValue = resolveAnswerValue(scoring, selected, questionByCid.get(lowerCid));
			if (answerValue === null) continue;

			rawSum += answerValue * weight;
			maxPossible += Math.abs(weight) * maxAbsAnswer;
			answeredCount += 1;
			scoredCids.add(lowerCid);
		}

		const normalized =
			maxPossible > 0 ? Math.max(min, Math.min(max, (rawSum / maxPossible) * spanAbs)) : 0;
		const sign: '+' | '-' | '0' =
			normalized >= centristThreshold ? '+' : normalized <= -centristThreshold ? '-' : '0';
		const lean =
			sign === '+' ? axis.positiveLabel : sign === '-' ? axis.negativeLabel : 'Balanced / Centrist';

		const result: AxisScoreResult = {
			id: axis.id,
			label: axis.label,
			negativeLabel: axis.negativeLabel,
			positiveLabel: axis.positiveLabel,
			score: normalized,
			rawSum,
			maxPossible,
			answeredCount,
			sign,
			lean
		};
		axes.push(result);
		axisById[axis.id] = result;
	}

	const xAxis = scoring.grid
		? (axisById[scoring.grid.xAxis] ?? axes[0] ?? null)
		: (axes[0] ?? null);
	const yAxis = scoring.grid
		? (axisById[scoring.grid.yAxis] ?? axes[1] ?? null)
		: (axes[1] ?? null);

	let quadrant: CampaignQuadrantConfig | null = null;
	if (xAxis && yAxis) {
		quadrant =
			scoring.quadrants.find((q) => q.xSign === xAxis.sign && q.ySign === yAxis.sign) ?? null;
		if (!quadrant) {
			quadrant = {
				id: `${xAxis.sign}${yAxis.sign}`,
				xSign: xAxis.sign,
				ySign: yAxis.sign,
				title: `${xAxis.lean} / ${yAxis.lean}`,
				summary: `Your position combines ${xAxis.lean} (${formatSignedScore(xAxis.score)}) with ${yAxis.lean} (${formatSignedScore(yAxis.score)}).`
			};
		}
	}

	return {
		scale: scoring.scale,
		axes,
		axisById,
		xAxis,
		yAxis,
		quadrant,
		totalScoredAnswers: scoredCids.size
	};
}

function centerText(text: string, width: number): string {
	if (text.length >= width) return text.slice(0, width);
	const leftPad = Math.floor((width - text.length) / 2);
	return ' '.repeat(leftPad) + text;
}

export function renderUnicodeGrid2D(
	xAxis: AxisScoreResult,
	yAxis: AxisScoreResult,
	scale: CampaignScoringScale
): string {
	const innerW = 29; // odd width so center col is exact
	const innerH = 11; // odd height so center row is exact
	const midX = Math.floor(innerW / 2);
	const midY = Math.floor(innerH / 2);
	const span = scale.max - scale.min || 20;

	const col = Math.max(
		0,
		Math.min(innerW - 1, Math.round(((xAxis.score - scale.min) / span) * (innerW - 1)))
	);
	const row = Math.max(
		0,
		Math.min(innerH - 1, Math.round(((scale.max - yAxis.score) / span) * (innerH - 1)))
	);

	const lines: string[] = [];
	lines.push(centerText(`▲ ${yAxis.positiveLabel}`, innerW + 2));
	lines.push(`┌${'─'.repeat(innerW)}┐`);

	for (let r = 0; r < innerH; r += 1) {
		let cells = '';
		for (let c = 0; c < innerW; c += 1) {
			if (r === row && c === col) {
				cells += '●';
			} else if (r === midY && c === midX) {
				cells += '┼';
			} else if (r === midY) {
				cells += '─';
			} else if (c === midX) {
				cells += '│';
			} else {
				cells += ' ';
			}
		}
		lines.push(`│${cells}│`);
	}

	lines.push(`└${'─'.repeat(innerW)}┘`);
	lines.push(centerText(`▼ ${yAxis.negativeLabel}`, innerW + 2));
	lines.push('');
	lines.push(`◄ ${xAxis.negativeLabel}  |  ${xAxis.positiveLabel} ►`);
	lines.push(
		`● ${xAxis.id}: ${formatSignedScore(xAxis.score)}   |   ${yAxis.id}: ${formatSignedScore(yAxis.score)}`
	);
	return lines.join('\n');
}

export function renderAxesMarkdownTable(
	axes: AxisScoreResult[],
	scale: CampaignScoringScale
): string {
	const rows = [
		'| Axis | Score | Lean | Answered |',
		'| --- | ---: | --- | ---: |'
	];
	for (const axis of axes) {
		rows.push(
			`| **${axis.label}** | \`${formatSignedScore(axis.score)} / ${scale.max}\` | ${axis.lean} | ${axis.answeredCount} |`
		);
	}
	return rows.join('\n');
}

export function renderCampaignResultMarkdown(
	config: CampaignPublicConfig,
	score: ComputedCampaignScore,
	answeredCount: number,
	totalCount: number
): string {
	const template =
		config.resultMarkdown ??
		`# {{quadrant.title}}\n\n> {{quadrant.summary}}\n\n\`\`\`\n{{grid.2d}}\n\`\`\`\n\n{{axes.table}}`;

	const grid =
		score.xAxis && score.yAxis
			? renderUnicodeGrid2D(score.xAxis, score.yAxis, score.scale)
			: '';
	const axesTable = renderAxesMarkdownTable(score.axes, score.scale);

	const vars: Record<string, string> = {
		'quadrant.title': score.quadrant?.title ?? 'Completed',
		'quadrant.summary': score.quadrant?.summary ?? '',
		'grid.2d': grid,
		'axes.table': axesTable,
		answered_count: String(answeredCount),
		total_count: String(totalCount)
	};

	for (const axis of score.axes) {
		vars[`axis.${axis.id}.score`] = formatSignedScore(axis.score);
		vars[`axis.${axis.id}.label`] = axis.label;
		vars[`axis.${axis.id}.lean`] = axis.lean;
		vars[`axis.${axis.id}.answered`] = String(axis.answeredCount);
	}

	return template.replace(/\{\{([a-zA-Z0-9_.-]+)\}\}/g, (match, key: string) =>
		key in vars ? vars[key] : match
	);
}
