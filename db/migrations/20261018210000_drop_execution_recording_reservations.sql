-- migrate:up

ALTER TABLE public.execution_recordings
    DROP CONSTRAINT execution_recordings_reservation_id_fkey;

ALTER TABLE public.execution_recordings
    DROP CONSTRAINT execution_recordings_reservation_id_key;

ALTER TABLE public.execution_recordings
    DROP COLUMN reservation_id;

ALTER TABLE public.execution_recordings
    ADD CONSTRAINT execution_recordings_session_execution_id_key UNIQUE (session_id, execution_id);

DROP TABLE public.execution_recording_reservations;

ALTER TABLE public.execution_recording_sessions
    DROP CONSTRAINT execution_recording_sessions_count_check;

ALTER TABLE public.execution_recording_sessions
    ADD CONSTRAINT execution_recording_sessions_count_check CHECK (requested_count BETWEEN 1 AND 60);

-- migrate:down

ALTER TABLE public.execution_recording_sessions
    DROP CONSTRAINT execution_recording_sessions_count_check;

ALTER TABLE public.execution_recording_sessions
    ADD CONSTRAINT execution_recording_sessions_count_check CHECK (requested_count BETWEEN 1 AND 10);

CREATE TABLE public.execution_recording_reservations (
    id text NOT NULL,
    session_id text NOT NULL,
    instance_id text,
    status text NOT NULL,
    granted_at timestamp with time zone,
    consumed_at timestamp with time zone,
    received_at timestamp with time zone,
    CONSTRAINT execution_recording_reservations_pkey PRIMARY KEY (id),
    CONSTRAINT execution_recording_reservations_status_check
        CHECK (status IN ('available', 'allocated', 'consumed', 'received', 'released', 'expired')),
    CONSTRAINT execution_recording_reservations_session_id_fkey
        FOREIGN KEY (session_id) REFERENCES public.execution_recording_sessions(id) ON DELETE CASCADE
);

CREATE INDEX execution_recording_reservations_session_status_idx
    ON public.execution_recording_reservations (session_id, status);

ALTER TABLE public.execution_recordings
    DROP CONSTRAINT execution_recordings_session_execution_id_key;

ALTER TABLE public.execution_recordings
    ADD COLUMN reservation_id text NOT NULL;

ALTER TABLE public.execution_recordings
    ADD CONSTRAINT execution_recordings_reservation_id_key UNIQUE (reservation_id);

ALTER TABLE public.execution_recordings
    ADD CONSTRAINT execution_recordings_reservation_id_fkey
        FOREIGN KEY (reservation_id) REFERENCES public.execution_recording_reservations(id) ON DELETE CASCADE;
