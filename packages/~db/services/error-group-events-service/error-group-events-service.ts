import { listErrorGroupEvents } from './lib/list-error-group-events';
import { recordErrorGroupEvent } from './lib/record-error-group-event';

export class ErrorGroupEvents {
	static record = recordErrorGroupEvent;
	static listByErrorGroupId = listErrorGroupEvents;
}
