type InstrumentationManifestUploadReservationRow = {
	status: string;
	reservedUntil: Date | null;
	tokenHash: string | null;
	manifestId: string | null;
};

export const reservationIsAcquirable = (
	row: Pick<InstrumentationManifestUploadReservationRow, 'status' | 'reservedUntil'>,
	now: Date,
): boolean =>
	row.status !== 'stored' &&
	(row.reservedUntil === null || row.reservedUntil.getTime() < now.getTime());

export const reservationTokenOwnsPending = (
	row: Pick<InstrumentationManifestUploadReservationRow, 'status' | 'tokenHash'>,
	tokenHash: string,
): boolean => row.status === 'pending' && row.tokenHash === tokenHash;

export const reservationTokenIsValid = (
	row: InstrumentationManifestUploadReservationRow,
	tokenHash: string,
	now: Date,
): boolean =>
	reservationTokenOwnsPending(row, tokenHash) &&
	row.reservedUntil !== null &&
	row.reservedUntil.getTime() > now.getTime();
