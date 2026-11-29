export type AlertMessageRecord = {
	channel_id: string;
	message_id: string;
	parent_message_id: string | null;
	body: string;
};
