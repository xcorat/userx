import { clsx, type ClassValue } from "clsx";
import { toast } from "svelte-sonner";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

export function truncateKey(value: string, head = 10, tail = 6, maxLen = 18): string {
	if (!value) return "—";
	if (value.length <= maxLen) return value;
	return `${value.slice(0, head)}…${value.slice(-tail)}`;
}

export function truncateToken(value: string): string {
	if (!value || value.length <= 28) return value;
	return `${value.slice(0, 22)}…${value.slice(-6)}`;
}

export function formatTimeRemaining(expiresAtMs: number, nowMs: number): string {
	const diff = Math.max(0, expiresAtMs - nowMs);
	if (diff <= 0) return "Expired";
	const totalMins = Math.floor(diff / 60_000);
	const hours = Math.floor(totalMins / 60);
	const mins = totalMins % 60;
	if (hours >= 24) {
		const days = Math.floor(hours / 24);
		const remHours = hours % 24;
		return `${days}d ${remHours}h ${mins}m`;
	}
	if (hours > 0) return `${hours}h ${mins}m`;
	const secs = Math.floor((diff % 60_000) / 1000);
	return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}

export async function copyToClipboard(
	label: string,
	value: string,
	opts?: { successMessage?: string; errorMessage?: string }
): Promise<boolean> {
	if (!value) return false;
	try {
		await navigator.clipboard.writeText(value);
		toast.success(opts?.successMessage ?? `Copied ${label}`);
		return true;
	} catch {
		toast.error(opts?.errorMessage ?? `Could not copy ${label}`);
		return false;
	}
}

export function buildInviteLink(
	origin: string,
	pubkey: string,
	publicHandle?: string | null
): string {
	const base = `${origin}/?voucher=${encodeURIComponent(pubkey)}`;
	const cleaned = (publicHandle ?? "").trim().replace(/^@+/, "");
	if (!cleaned || /^u_[0-9a-f]{8,}$/i.test(cleaned)) {
		return base;
	}
	return `${base}&by=${encodeURIComponent(cleaned)}`;
}

export type WithElementRef<T, U extends HTMLElement = HTMLElement> = T & { ref?: U | null };
