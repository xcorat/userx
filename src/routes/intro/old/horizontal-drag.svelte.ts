const INTERACTIVE_SELECTOR =
	'button, a, input, textarea, select, label, [role="button"], [data-no-drag]';

export interface HorizontalDragOptions {
	getStageEl: () => HTMLDivElement | null;
	getStageWidth: () => number;
	getPeekPx: () => number;
	isLocked: () => boolean;
	onInteractionStart: () => void;
	onProgressChange: (progress: number) => void;
	onNext: () => void;
	onPrev: () => void;
	onCompleteNavigation: () => void;
	completeDurationMs?: number;
}

function clampProgress(value: number): number {
	return Math.max(0, Math.min(1, value));
}

export class HorizontalDragController {
	isDragging = $state(false);
	isCompletingDrag = $state(false);
	dragProgress = $state(0);

	private activePointerId: number | null = null;
	private dragStartX = 0;
	private dragStartY = 0;
	private dragStartTime = 0;
	private dragLastX = 0;
	private dragLastTime = 0;
	private dragPrevX = 0;
	private dragPrevTime = 0;
	private dragAxis: 'pending' | 'horizontal' | 'vertical' = 'pending';
	private dragFromHandle = false;
	private completeTimer: ReturnType<typeof setTimeout> | null = null;

	constructor(private readonly options: HorizontalDragOptions) {}

	private isInteractiveTarget(target: EventTarget | null): boolean {
		const stageEl = this.options.getStageEl();
		if (!target || !(target instanceof Element)) return false;
		const matched = target.closest(INTERACTIVE_SELECTOR);
		return matched !== null && matched !== stageEl;
	}

	private setProgress(value: number): void {
		this.dragProgress = value;
		this.options.onProgressChange(value);
	}

	private beginTracking(event: PointerEvent, fromHandle: boolean): void {
		const now = performance.now();
		this.activePointerId = event.pointerId;
		this.dragStartX = this.dragLastX = this.dragPrevX = event.clientX;
		this.dragStartY = event.clientY;
		this.dragStartTime = this.dragLastTime = this.dragPrevTime = now;
		this.dragFromHandle = fromHandle;
		this.dragAxis = fromHandle ? 'horizontal' : 'pending';

		if (fromHandle) {
			this.options.onInteractionStart();
			this.setProgress(0);
			this.isDragging = true;
			this.options.getStageEl()?.setPointerCapture(event.pointerId);
		}
	}

	private completeSwipe(): void {
		this.options.onInteractionStart();
		this.isDragging = false;
		this.isCompletingDrag = true;
		this.setProgress(1);

		if (this.completeTimer) clearTimeout(this.completeTimer);
		this.completeTimer = setTimeout(() => {
			this.completeTimer = null;
			this.options.onCompleteNavigation();
		}, this.options.completeDurationMs ?? 280);
	}

	handlePointerDown(event: PointerEvent): void {
		if (this.options.isLocked() || this.isCompletingDrag) return;
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		if (this.isInteractiveTarget(event.target)) return;
		this.beginTracking(event, false);
	}

	handleHandlePointerDown(event: PointerEvent): void {
		event.stopPropagation();
		if (this.options.isLocked() || this.isCompletingDrag) return;
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		this.beginTracking(event, true);
	}

	handleHandleClick(event: MouseEvent): void {
		event.stopPropagation();
		// Keyboard activation (Enter/Space) fires click with detail === 0.
		if (event.detail === 0 && !this.isCompletingDrag) {
			this.options.onNext();
		}
	}

	handlePointerMove(event: PointerEvent): void {
		if (this.activePointerId === null || event.pointerId !== this.activePointerId) return;
		const dx = event.clientX - this.dragStartX;
		const dy = event.clientY - this.dragStartY;

		if (this.dragAxis === 'pending') {
			if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
			if (Math.abs(dx) > Math.abs(dy) * 1.1) {
				this.dragAxis = 'horizontal';
				this.options.onInteractionStart();
				this.setProgress(0);
				this.isDragging = true;
				this.options.getStageEl()?.setPointerCapture(event.pointerId);
			} else {
				this.dragAxis = 'vertical';
				return;
			}
		}

		if (this.dragAxis === 'horizontal') {
			const now = performance.now();
			this.dragPrevX = this.dragLastX;
			this.dragPrevTime = this.dragLastTime;
			this.dragLastX = event.clientX;
			this.dragLastTime = now;
			const travel = Math.max(1, this.options.getStageWidth() - this.options.getPeekPx());
			this.setProgress(clampProgress(-dx / travel));
		}
	}

	finishPointer(event: PointerEvent, cancelled: boolean): void {
		if (this.activePointerId === null || event.pointerId !== this.activePointerId) return;
		const stageEl = this.options.getStageEl();
		if (stageEl?.hasPointerCapture(event.pointerId)) {
			stageEl.releasePointerCapture(event.pointerId);
		}

		const dx = event.clientX - this.dragStartX;
		const dy = event.clientY - this.dragStartY;
		const now = performance.now();
		const recentDt = now - this.dragPrevTime;
		const vx =
			recentDt > 0 && recentDt <= 150
				? (event.clientX - this.dragPrevX) / recentDt
				: (event.clientX - this.dragStartX) / Math.max(1, now - this.dragStartTime);

		const axis = this.dragAxis;
		const fromHandle = this.dragFromHandle;

		this.activePointerId = null;
		this.dragAxis = 'pending';
		this.dragFromHandle = false;

		if (cancelled) {
			this.isDragging = false;
			this.setProgress(0);
			return;
		}

		if (fromHandle && Math.abs(dx) <= 4) {
			this.isDragging = false;
			this.setProgress(0);
			this.options.onNext();
			return;
		}

		if (axis === 'horizontal') {
			if (this.dragProgress > 0.2 || vx < -0.35) {
				this.completeSwipe();
			} else {
				this.isDragging = false;
				this.setProgress(0);
			}
			return;
		}

		if (axis === 'vertical') {
			if (dy < -45) {
				this.options.onNext();
			} else if (dy > 45) {
				this.options.onPrev();
			}
		}
	}

	destroy(): void {
		if (this.completeTimer) {
			clearTimeout(this.completeTimer);
			this.completeTimer = null;
		}
		this.options.onProgressChange(0);
	}
}
