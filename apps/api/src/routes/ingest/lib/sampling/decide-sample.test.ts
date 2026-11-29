import { describe, expect, test } from 'bun:test';
import { OCCURRENCE_EXEMPLAR_CAP } from '~core/constants';
import { decideSample } from './decide-sample';

describe('decideSample', () => {
	test('stores first_n while under the live exemplar floor', () => {
		for (let live = 0; live < OCCURRENCE_EXEMPLAR_CAP; live++) {
			expect(
				decideSample({
					liveExemplars: live,
					releaseSeen: true,
					environmentSeen: true,
				}),
			).toEqual({ store: true, reason: 'first_n' });
		}
	});

	test('stores first_n when under the floor even if the release is new', () => {
		expect(
			decideSample({
				liveExemplars: 0,
				releaseSeen: false,
				environmentSeen: true,
			}),
		).toEqual({ store: true, reason: 'first_n' });
	});

	test('stores dimension_change for an unseen release once the floor is met', () => {
		expect(
			decideSample({
				liveExemplars: OCCURRENCE_EXEMPLAR_CAP,
				releaseSeen: false,
				environmentSeen: true,
			}),
		).toEqual({ store: true, reason: 'dimension_change' });
	});

	test('stores dimension_change for an unseen environment once the floor is met', () => {
		expect(
			decideSample({
				liveExemplars: OCCURRENCE_EXEMPLAR_CAP,
				releaseSeen: true,
				environmentSeen: false,
			}),
		).toEqual({ store: true, reason: 'dimension_change' });
	});

	test('drops when the floor is met and release and environment were already seen', () => {
		expect(
			decideSample({
				liveExemplars: OCCURRENCE_EXEMPLAR_CAP,
				releaseSeen: true,
				environmentSeen: true,
			}),
		).toEqual({ store: false, reason: null });
	});
});
