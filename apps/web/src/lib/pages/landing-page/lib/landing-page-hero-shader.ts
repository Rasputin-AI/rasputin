const quietMask = `
uniform vec4 quiet;
uniform float quietFade;

float quietMask(vec2 p) {
	vec2 center = (quiet.xy + quiet.zw) * 0.5;
	vec2 extent = (quiet.zw - quiet.xy) * 0.5;
	vec2 q = abs(p - center) - extent;
	float outside = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
	return smoothstep(0.0, quietFade, outside);
}
`;

export const fieldVertexShader = `#version 300 es
void main() {
	vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
	gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}
`;

export const fieldFragmentShader = `#version 300 es
precision highp float;

uniform vec2 size;
uniform vec2 resolution;
uniform float scale;
uniform vec2 gridOrigin;
uniform vec3 accent;
uniform vec4 lights[8];
uniform int lightCount;
${quietMask}
out vec4 color;

void main() {
	vec2 p = vec2(gl_FragCoord.x, resolution.y - gl_FragCoord.y) / resolution * size;
	float lit = 0.0;
	for (int i = 0; i < 8; i++) {
		if (i >= lightCount) break;
		vec2 offset = (p - lights[i].xy) / lights[i].z;
		lit += lights[i].w * exp(-dot(offset, offset) * 2.0);
	}
	lit = clamp(lit, 0.0, 1.0) * quietMask(p);
	if (lit <= 0.003) {
		color = vec4(0.0);
		return;
	}

	// Dots sit on the 16px subdivisions of the CSS grid, so a lit area reads as part of it.
	float pixel = 1.0 / scale;
	vec2 local = p - gridOrigin;
	local -= floor(local / 16.0 + 0.5) * 16.0;
	float radius = mix(0.6, 1.5, lit);
	float dotMask = 1.0 - smoothstep(radius - pixel * 0.5, radius + pixel * 0.5, length(local));
	float alpha = dotMask * 0.5 * lit;
	color = vec4(accent * alpha, alpha);
}
`;

export const signalVertexShader = `#version 300 es
layout(location = 0) in vec4 segment;
layout(location = 1) in vec4 style;

uniform vec2 size;

out vec2 world;
flat out vec4 vSegment;
flat out vec4 vStyle;

void main() {
	vec2 a = segment.xy;
	vec2 b = segment.zw;
	vec2 span = b - a;
	float len = length(span);
	vec2 direction = len > 0.001 ? span / len : vec2(1.0, 0.0);
	vec2 normal = vec2(-direction.y, direction.x);
	float pad = style.z * 0.5 + 8.0;
	vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
	world = mix(a - direction * pad, b + direction * pad, corner.x) + normal * pad * (corner.y * 2.0 - 1.0);
	vSegment = segment;
	vStyle = style;
	vec2 clip = world / size * 2.0 - 1.0;
	gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}
`;

export const signalFragmentShader = `#version 300 es
precision highp float;

in vec2 world;
flat in vec4 vSegment;
flat in vec4 vStyle;

uniform float scale;
uniform vec3 accent;
${quietMask}
out vec4 color;

void main() {
	float pixel = 1.0 / scale;
	vec2 a = vSegment.xy;
	vec2 b = vSegment.zw;
	vec2 span = b - a;
	float len = length(span);
	vec2 direction = len > 0.001 ? span / len : vec2(1.0, 0.0);
	vec2 rel = world - a;
	float along = dot(rel, direction);
	float across = abs(dot(rel, vec2(-direction.y, direction.x)));
	float alpha = mix(vStyle.x, vStyle.y, clamp(along / max(len, 0.001), 0.0, 1.0));
	// Flat ends keep the joints between consecutive pieces of a trail from doubling up.
	float ends = clamp(along / pixel + 0.5, 0.0, 1.0) * clamp((len - along) / pixel + 0.5, 0.0, 1.0);
	float width = max(vStyle.z, pixel);
	float core = 1.0 - smoothstep(width * 0.5 - pixel * 0.5, width * 0.5 + pixel * 0.5, across);
	float reach = length(world - b);
	float head = vStyle.w * vStyle.y * 0.7 * exp(-reach * reach / 10.0);
	float coverage = clamp(core * ends * alpha * vStyle.z / width + head, 0.0, 1.0);
	color = vec4(accent * coverage, coverage) * quietMask(world);
}
`;
