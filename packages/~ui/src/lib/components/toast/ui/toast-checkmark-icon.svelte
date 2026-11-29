<script lang="ts"></script>

<div class="toast-checkmark-icon"></div>

<style>
	.toast-checkmark-icon {
		position: relative;
		width: 20px;
		min-width: 20px;
		height: 20px;
		border-radius: var(--radius-pill);
		opacity: 0;
		transform: rotate(45deg);
		background: hsl(152 55% 36%);
		animation: circleAnimation 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
		animation-delay: 100ms;
	}

	.toast-checkmark-icon::after {
		content: '';
		position: absolute;
		bottom: 6px;
		left: 6px;
		box-sizing: border-box;
		width: 6px;
		min-width: 6px;
		height: 10px;
		border-right: 2px solid;
		border-bottom: 2px solid;
		border-color: var(--color-foreground-contrast);
		opacity: 0;
		animation: checkmarkAnimation 0.2s ease-out forwards;
		animation-delay: 200ms;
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

	@keyframes checkmarkAnimation {
		0% {
			width: 0;
			height: 0;
			opacity: 0;
		}
		40% {
			width: 6px;
			height: 0;
			opacity: 1;
		}
		100% {
			height: 10px;
			opacity: 1;
		}
	}
</style>
