// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		interface PageData {
			post?: import('$lib/pages/blog/lib/blog-post').BlogPost;
			deploymentMode?: import('~env/deployment').DeploymentMode;
		}
		interface PageState {
			errorGroupInvestigation?: string | null;
		}
		// interface Platform {}
	}
}

export {};
