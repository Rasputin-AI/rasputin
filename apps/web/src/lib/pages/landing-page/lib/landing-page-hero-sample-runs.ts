import type { Point } from './landing-page-hero-polyline';

type Note = { kind: 'exception' | 'observation'; text: string };

export type SampleFunction = {
	name: string;
	calls: number;
	averageMs: number;
	note?: Note;
	anchor: { u: number; v: number };
	compact: Point;
};

type SampleCall = { from: number; to: number };
type Beat = { call: number; at: number; reverse?: boolean };

export type SampleRun = {
	id: string;
	label: string;
	short: string;
	defaultFunction: number;
	functions: SampleFunction[];
	calls: SampleCall[];
	beats: Beat[];
	loopSeconds: number;
};

const INVOICES = 20;
const INVOICE_SPACING = 1.3;

const invoiceBeats = () => {
	const beats: Beat[] = [{ call: 0, at: 0 }];
	for (let invoice = 0; invoice < INVOICES; invoice++) {
		const at = 0.9 + invoice * INVOICE_SPACING;
		beats.push(
			{ call: 1, at },
			{ call: 2, at: at + 0.3 },
			{ call: 3, at: at + 0.62 },
			{ call: 4, at: at + 0.86 },
		);
	}
	return beats;
};

// Function slots line up across runs, so switching runs moves each node a cell or two.
export const SAMPLE_RUNS: SampleRun[] = [
	{
		id: 'checkout',
		label: 'POST /api/checkout',
		short: 'HTTP',
		defaultFunction: 3,
		functions: [
			{
				name: 'handleCheckout()',
				calls: 1,
				averageMs: 5058,
				note: { kind: 'observation', text: 'Responded with a 500 after reserveStock() failed.' },
				anchor: { u: 0.07, v: 0.38 },
				compact: { x: -2, y: 1 },
			},
			{
				name: 'priceCart()',
				calls: 1,
				averageMs: 42,
				anchor: { u: 0.2, v: 0.86 },
				compact: { x: -1, y: 2 },
			},
			{
				name: 'respondWithError()',
				calls: 1,
				averageMs: 4,
				note: { kind: 'observation', text: 'Sent the 500 response to the client.' },
				anchor: { u: 0.34, v: 0.62 },
				compact: { x: -1, y: 0 },
			},
			{
				name: 'reserveStock()',
				calls: 1,
				averageMs: 5004,
				note: { kind: 'exception', text: 'Inventory service timed out.' },
				anchor: { u: 0.63, v: 0.8 },
				compact: { x: 1, y: 1 },
			},
			{
				name: 'requestInventoryHold()',
				calls: 3,
				averageMs: 1660,
				note: { kind: 'observation', text: 'All 3 attempts went unanswered.' },
				anchor: { u: 0.88, v: 0.7 },
				compact: { x: 2, y: 2 },
			},
			{
				name: 'chargePayment()',
				calls: 0,
				averageMs: 0,
				note: { kind: 'observation', text: 'Never reached. The request failed before payment.' },
				anchor: { u: 0.85, v: 0.26 },
				compact: { x: 2, y: 0 },
			},
		],
		calls: [
			{ from: 0, to: 1 },
			{ from: 0, to: 3 },
			{ from: 3, to: 4 },
			{ from: 0, to: 2 },
		],
		beats: [
			{ call: 0, at: 0 },
			{ call: 1, at: 0.7 },
			{ call: 2, at: 1.1 },
			{ call: 2, at: 2.5 },
			{ call: 2, at: 3.9 },
			{ call: 1, at: 5.3, reverse: true },
			{ call: 3, at: 5.8 },
		],
		loopSeconds: 8.2,
	},
	{
		id: 'invoice-import',
		label: 'Invoice import',
		short: 'Background Job',
		defaultFunction: 3,
		functions: [
			{
				name: 'runInvoiceImport()',
				calls: 1,
				averageMs: 6262,
				note: { kind: 'observation', text: 'Finished after importing 20 invoices.' },
				anchor: { u: 0.09, v: 0.3 },
				compact: { x: -2, y: 0 },
			},
			{
				name: 'fetchInvoiceBatch()',
				calls: 1,
				averageMs: 318,
				note: { kind: 'observation', text: 'Loaded all 20 invoices in one request.' },
				anchor: { u: 0.17, v: 0.84 },
				compact: { x: -2, y: 2 },
			},
			{
				name: 'importInvoice()',
				calls: INVOICES,
				averageMs: 296,
				note: {
					kind: 'observation',
					text: 'Most of each call is spent waiting on lookupCustomer().',
				},
				anchor: { u: 0.4, v: 0.68 },
				compact: { x: 0, y: 1 },
			},
			{
				name: 'lookupCustomer()',
				calls: INVOICES,
				averageMs: 205,
				note: {
					kind: 'observation',
					text: 'The same customer ID appears in multiple recorded calls.',
				},
				anchor: { u: 0.57, v: 0.78 },
				compact: { x: 2, y: 1 },
			},
			{
				name: 'applyTaxRules()',
				calls: INVOICES,
				averageMs: 12,
				anchor: { u: 0.78, v: 0.58 },
				compact: { x: 1, y: 2 },
			},
			{
				name: 'saveInvoice()',
				calls: INVOICES,
				averageMs: 64,
				anchor: { u: 0.91, v: 0.22 },
				compact: { x: 1, y: 0 },
			},
		],
		calls: [
			{ from: 0, to: 1 },
			{ from: 0, to: 2 },
			{ from: 2, to: 3 },
			{ from: 2, to: 4 },
			{ from: 2, to: 5 },
		],
		beats: invoiceBeats(),
		loopSeconds: 0.9 + INVOICES * INVOICE_SPACING + 1.6,
	},
];

const formatDuration = (ms: number) => (ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(2)} s`);

export const describeCalls = (fn: SampleFunction) => {
	if (fn.calls === 0) return { count: 'Not called in this run', average: undefined };
	return {
		count: `${fn.calls} ${fn.calls === 1 ? 'call' : 'calls'} in this run`,
		average: `${formatDuration(fn.averageMs)} average per call`,
	};
};

export const isFailedFunction = (run: SampleRun, index: number) =>
	run.functions[index].note?.kind === 'exception';

export const connectedFunctions = (run: SampleRun, index: number | undefined) => {
	const connected = new Set<number>();
	if (index === undefined) return connected;
	for (const call of run.calls) {
		if (call.from === index) connected.add(call.to);
		if (call.to === index) connected.add(call.from);
	}
	return connected;
};
