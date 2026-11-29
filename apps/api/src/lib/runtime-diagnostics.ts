const SAMPLE_INTERVAL_MS = 60_000;

/** Sample this API process without retaining samples or forcing garbage collection. */
export const startRuntimeDiagnostics = () => {
	let previousCpu = process.cpuUsage();
	let previousTime = performance.now();

	const sample = () => {
		const now = performance.now();
		const cpu = process.cpuUsage();
		const elapsedMs = now - previousTime;
		const cpuUserMicros = cpu.user - previousCpu.user;
		const cpuSystemMicros = cpu.system - previousCpu.system;
		const memory = process.memoryUsage();

		console.log(
			JSON.stringify({
				event: 'api.runtime.memory',
				timestamp: new Date().toISOString(),
				machineId: process.env.FLY_MACHINE_ID ?? null,
				region: process.env.FLY_REGION ?? null,
				release: process.env.RASPUTIN_RELEASE ?? null,
				pid: process.pid,
				bunVersion: Bun.version,
				uptimeSeconds: process.uptime(),
				rss: memory.rss,
				heapUsed: memory.heapUsed,
				heapTotal: memory.heapTotal,
				external: memory.external,
				arrayBuffers: memory.arrayBuffers,
				elapsedMs,
				cpuUserMicros,
				cpuSystemMicros,
				// Percentage of one CPU, averaged over the actual sample interval.
				cpuPercent: elapsedMs > 0 ? (cpuUserMicros + cpuSystemMicros) / (elapsedMs * 10) : null,
			}),
		);

		previousCpu = cpu;
		previousTime = now;
	};

	const timer = setInterval(sample, SAMPLE_INTERVAL_MS);
	timer.unref();
	return () => clearInterval(timer);
};
