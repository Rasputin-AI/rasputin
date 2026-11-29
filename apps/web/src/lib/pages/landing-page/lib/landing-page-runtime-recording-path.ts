import type { Point } from './landing-page-hero-polyline';

// Matches the 32px CSS grid in the feature stage, which is centered on the stage.
const CELL = 32;
const WIDE_MIN_WIDTH = 500;
const CONNECTOR = 36;
const HOT_RADIUS = 9;

type RecordingPath = {
	compact: boolean;
	calls: {
		handleCheckout: Point;
		reserveStock: Point;
		chargePayment: Point;
	};
	spine: Point[];
	capture: Point[];
	panel: Point;
};

export const planRecordingPath = (width: number, height: number): RecordingPath => {
	const compact = width < WIDE_MIN_WIDTH;

	const at = (col: number, row: number): Point => ({
		x: width / 2 - CELL / 2 + col * CELL,
		y: height / 2 - CELL / 2 + row * CELL,
	});

	if (compact) {
		const y = height / 2 - CELL * 2.5;
		const mid = width / 2;
		const span = CELL * 3;
		const handleCheckout = { x: mid - span, y };
		const reserveStock = { x: mid, y };
		const chargePayment = { x: mid + span, y };
		const inlet = { x: reserveStock.x, y: reserveStock.y + HOT_RADIUS };
		const panel = { x: inlet.x, y: inlet.y + CONNECTOR };

		return {
			compact: true,
			calls: { handleCheckout, reserveStock, chargePayment },
			spine: [handleCheckout, chargePayment],
			capture: [inlet, panel],
			panel,
		};
	}

	const column = -3;
	const handleCheckout = at(column, -2);
	const reserveStock = at(column, 0);
	const chargePayment = at(column, 2);
	const inlet = { x: reserveStock.x + HOT_RADIUS, y: reserveStock.y };
	const panel = { x: inlet.x + CONNECTOR, y: reserveStock.y };

	return {
		compact: false,
		calls: { handleCheckout, reserveStock, chargePayment },
		spine: [handleCheckout, chargePayment],
		capture: [inlet, panel],
		panel,
	};
};
