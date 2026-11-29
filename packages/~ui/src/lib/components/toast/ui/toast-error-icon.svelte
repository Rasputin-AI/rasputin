<script lang="ts"></script>

<div class="toast-error-icon"></div>

<style>
	.toast-error-icon {
		position: relative;
		width: 20px;
		min-width: 20px;
		height: 20px;
		border-radius: var(--radius-pill);
		opacity: 0;
		transform: rotate(45deg);
		background: var(--color-destructive-default);
		animation: circleAnimation 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
		animation-delay: 100ms;
	}

	.toast-error-icon::after,
	.toast-error-icon::before {
		content: '';
		position: absolute;
		bottom: 9px;
		left: 4px;
		width: 12px;
		min-width: 12px;
		height: 2px;
		border-radius: var(--radius-sm);
		opacity: 0;
		background: var(--color-foreground-contrast);
		animation: firstLineAnimation 0.15s ease-out forwards;
		animation-delay: 150ms;
	}

	.toast-error-icon::before {
		animation: secondLineAnimation 0.15s ease-out forwards;
		animation-delay: 180ms;
		transform: rotate(90deg);
	}

	@keyframes circleAnimation {
		from {
			transform: scale(0) rotate(45deg);
			opacity: 0;
		}
		to {
			transform: scale(1) rotate(45deg);
			opacity: 1;
		}
	}

	@keyframes firstLineAnimation {
		from {
			transform: scale(0);
			opacity: 0;
		}
		to {
			transform: scale(1);
			opacity: 1;
		}
	}

	@keyframes secondLineAnimation {
		from {
			transform: scale(0) rotate(90deg);
			opacity: 0;
		}
		to {
			transform: scale(1) rotate(90deg);
			opacity: 1;
		}
	}
</style>
