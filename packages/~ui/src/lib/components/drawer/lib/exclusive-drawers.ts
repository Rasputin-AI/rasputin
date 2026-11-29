export const INLINE_DRAWER_CLOSE_MS = 250;
export const OVERLAY_DRAWER_CLOSE_MS = 200;

export type ExclusiveDrawerSeat = {
	close: () => void;
	isShown: () => boolean;
	closeMs: () => number;
};

const seats = new Set<ExclusiveDrawerSeat>();

export const drawerCloseMs = (inline: boolean) => {
	return inline ? INLINE_DRAWER_CLOSE_MS : OVERLAY_DRAWER_CLOSE_MS;
};

export const joinDrawers = (seat: ExclusiveDrawerSeat) => {
	seats.add(seat);
	return () => seats.delete(seat);
};

export const yieldToDrawer = (seat: ExclusiveDrawerSeat) => {
	let wait = 0;
	for (const other of seats) {
		if (other === seat || !other.isShown()) continue;
		wait = Math.max(wait, other.closeMs());
		other.close();
	}
	return wait;
};
