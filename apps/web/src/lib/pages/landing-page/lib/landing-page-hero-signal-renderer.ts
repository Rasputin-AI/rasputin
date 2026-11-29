import type { Point } from './landing-page-hero-polyline';
import {
	fieldFragmentShader,
	fieldVertexShader,
	signalFragmentShader,
	signalVertexShader,
} from './landing-page-hero-shader';
import type { Rect } from './landing-page-hero-stage-layout';

type Color = [red: number, green: number, blue: number];

export const INSTANCE_FLOATS = 8;
export const INSTANCE_CAPACITY = 1024;
export const LIGHT_CAPACITY = 8;
const QUIET_FADE = 28;

const compileShader = (gl: WebGL2RenderingContext, type: number, source: string) => {
	const shader = gl.createShader(type);
	if (!shader) return;
	gl.shaderSource(shader, source);
	gl.compileShader(shader);
	if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
	gl.deleteShader(shader);
};

const createProgram = (
	gl: WebGL2RenderingContext,
	vertexSource: string,
	fragmentSource: string,
) => {
	const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
	if (!vertex) return;
	const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
	if (!fragment) {
		gl.deleteShader(vertex);
		return;
	}

	const program = gl.createProgram();
	if (program) {
		gl.attachShader(program, vertex);
		gl.attachShader(program, fragment);
		gl.linkProgram(program);
	}
	gl.deleteShader(vertex);
	gl.deleteShader(fragment);
	if (!program) return;
	if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
	gl.deleteProgram(program);
};

const readAccent = (probe: CanvasRenderingContext2D, from: Element): Color => {
	// Canvas normalizes any CSS color string to #rrggbb, which saves parsing hsl() tokens here.
	probe.fillStyle = '#000';
	probe.fillStyle = getComputedStyle(from).getPropertyValue('--color-border-brand').trim();
	const hex = Number.parseInt(String(probe.fillStyle).slice(1), 16);
	return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
};

export const createSignalRenderer = (gl: WebGL2RenderingContext) => {
	const probe = document.createElement('canvas').getContext('2d');
	const field = createProgram(gl, fieldVertexShader, fieldFragmentShader);
	const signal = createProgram(gl, signalVertexShader, signalFragmentShader);
	const vertexArray = gl.createVertexArray();
	const buffer = gl.createBuffer();
	const dispose = () => {
		gl.useProgram(null);
		gl.deleteProgram(field ?? null);
		gl.deleteProgram(signal ?? null);
		gl.deleteVertexArray(vertexArray);
		gl.deleteBuffer(buffer);
	};
	if (!probe || !field || !signal || !vertexArray || !buffer) {
		dispose();
		return;
	}

	gl.bindVertexArray(vertexArray);
	gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
	gl.bufferData(gl.ARRAY_BUFFER, INSTANCE_CAPACITY * INSTANCE_FLOATS * 4, gl.DYNAMIC_DRAW);
	for (const location of [0, 1]) {
		gl.enableVertexAttribArray(location);
		gl.vertexAttribPointer(location, 4, gl.FLOAT, false, INSTANCE_FLOATS * 4, location * 16);
		gl.vertexAttribDivisor(location, 1);
	}
	gl.bindVertexArray(null);
	gl.enable(gl.BLEND);
	gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
	gl.clearColor(0, 0, 0, 0);

	const lightsUniform = gl.getUniformLocation(field, 'lights');
	const lightCountUniform = gl.getUniformLocation(field, 'lightCount');

	return {
		configure: (width: number, height: number, quiet: Rect, gridOrigin: Point) => {
			const accent = readAccent(
				probe,
				gl.canvas instanceof HTMLCanvasElement ? gl.canvas : document.documentElement,
			);
			for (const program of [field, signal]) {
				gl.useProgram(program);
				const uniform = (name: string) => gl.getUniformLocation(program, name);
				gl.uniform2f(uniform('size'), width, height);
				gl.uniform2f(uniform('resolution'), gl.drawingBufferWidth, gl.drawingBufferHeight);
				gl.uniform1f(uniform('scale'), gl.drawingBufferWidth / width);
				gl.uniform2f(uniform('gridOrigin'), gridOrigin.x, gridOrigin.y);
				gl.uniform4f(uniform('quiet'), quiet.left, quiet.top, quiet.right, quiet.bottom);
				gl.uniform1f(uniform('quietFade'), QUIET_FADE);
				gl.uniform3fv(uniform('accent'), accent);
			}
		},
		draw: (instances: Float32Array, count: number, lights: Float32Array, lightCount: number) => {
			gl.clear(gl.COLOR_BUFFER_BIT);
			if (lightCount > 0) {
				gl.useProgram(field);
				gl.uniform4fv(lightsUniform, lights);
				gl.uniform1i(lightCountUniform, lightCount);
				gl.drawArrays(gl.TRIANGLES, 0, 3);
			}
			if (count === 0) return;
			gl.useProgram(signal);
			gl.bindVertexArray(vertexArray);
			gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
			gl.bufferSubData(gl.ARRAY_BUFFER, 0, instances, 0, count * INSTANCE_FLOATS);
			gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
			gl.bindVertexArray(null);
		},
		dispose,
	};
};
