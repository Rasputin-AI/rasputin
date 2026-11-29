import { uuidv7 } from 'uuidv7';

enum LOG_LEVEL {
	DEBUG = 'debug',
	INFO = 'info',
	WARNING = 'warn',
	ERROR = 'error',
}

const MAX_LOG_CONTEXTS = 500;

export class Logger {
	private contexts: Record<string, Record<string, unknown>> = {};
	private contextIds: string[] = [];
	contextCount = 0;

	private _logMessage(
		message: string,
		level: LOG_LEVEL,
		contextId?: string,
		additionalData?: Record<string, unknown>,
	) {
		if (!contextId) contextId = this.createContext();
		this.populateContext(contextId, { contextId });

		console[level](
			JSON.stringify({ message, ...this.contexts[contextId], ...additionalData }, null, 2),
		);
	}

	debug(message: string, contextId?: string, additionalData?: Record<string, unknown>) {
		this._logMessage(message, LOG_LEVEL.DEBUG, contextId, additionalData);
	}

	info(message: string, contextId?: string, additionalData?: Record<string, unknown>) {
		this._logMessage(message, LOG_LEVEL.INFO, contextId, additionalData);
	}

	warning(message: string, contextId?: string, additionalData?: Record<string, unknown>) {
		this._logMessage(message, LOG_LEVEL.WARNING, contextId, additionalData);
	}

	error(message: string, contextId?: string, additionalData?: Record<string, unknown>) {
		this._logMessage(message, LOG_LEVEL.ERROR, contextId, additionalData);
	}

	/** Creates a new context Id for logging. */
	createContext() {
		const contextId = uuidv7();
		this.track(contextId);
		return contextId;
	}

	populateContext(contextId: string, data: Record<string, unknown>) {
		this.track(contextId);
		const existing = this.contexts[contextId];
		if (!existing) return;
		this.contexts[contextId] = { ...existing, ...data };
	}

	clearContext(contextId: string) {
		delete this.contexts[contextId];
		const index = this.contextIds.indexOf(contextId);
		if (index < 0) return;
		this.contextIds.splice(index, 1);
		this.contextCount = this.contextIds.length;
	}

	// An in-flight request can log an id again after the cap dropped it. The new
	// entry has to join the list, or the cap never evicts it.
	private track(contextId: string) {
		if (this.contextIds.includes(contextId)) {
			this.contexts[contextId] ??= {};
			return;
		}
		this.contexts[contextId] ??= {};
		this.contextIds.push(contextId);
		while (this.contextIds.length > MAX_LOG_CONTEXTS) {
			const oldest = this.contextIds.shift();
			if (oldest !== undefined) delete this.contexts[oldest];
		}
		this.contextCount = this.contextIds.length;
	}
}

export const logger = new Logger();
