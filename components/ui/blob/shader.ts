import { COOKIE_SIDES } from './geometry';

export const MAX_SHAPES = 8;

export const VERTEX = `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;

uniform float uHeight;
uniform float uDpr;
uniform vec3 uColour;
uniform bool uDrawFrame;
uniform vec4 uFrame;
uniform float uFrameRadius;
uniform int uCount;
uniform vec4 uRect[${MAX_SHAPES}];
uniform vec4 uRadii[${MAX_SHAPES}];
uniform vec2 uCookie[${MAX_SHAPES}];
uniform float uJoin[${MAX_SHAPES}];
uniform int uExclude[${MAX_SHAPES}];

out vec4 outColour;

// rect is centre, half size. radii are top left, top right, bottom right, bottom left.
float roundedBox(vec2 p, vec4 rect, vec4 radii) {
  p -= rect.xy;
  vec2 side = p.x > 0.0 ? radii.yz : radii.xw;
  float radius = p.y > 0.0 ? side.y : side.x;
  vec2 q = abs(p) - rect.zw + radius;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - radius;
}

// cookie is depth, turn. Mirrors cookieDistance in geometry.ts.
float cookieShape(vec2 p, vec4 rect, vec2 cookie) {
  p -= rect.xy;
  float phase = ${COOKIE_SIDES}.0 * (atan(p.x, -p.y) - cookie.y);
  float edge = 1.0 - cookie.x + cookie.x * cos(phase);
  float slope = ${COOKIE_SIDES}.0 * cookie.x * sin(phase) / edge;
  return (length(p) - rect.z * edge) / length(vec2(1.0, slope));
}

float shapeDistance(vec2 p, int i) {
  if (uCookie[i].x > 0.0) return cookieShape(p, uRect[i], uCookie[i]);
  return roundedBox(p, uRect[i], uRadii[i]);
}

// Circular smooth minimum: the fillet is a true arc of radius k.
float blend(float a, float b, float k) {
  if (k < 0.01) return min(a, b);
  return max(k, min(a, b)) - length(max(vec2(k) - vec2(a, b), 0.0));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uHeight - gl_FragCoord.y) / uDpr;
  float frame = -roundedBox(p, uFrame, vec4(uFrameRadius));
  float merged = uDrawFrame ? frame : 1e10;
  float d[${MAX_SHAPES}];
  for (int i = 0; i < uCount; i++) {
    d[i] = shapeDistance(p, i);
    merged = min(merged, blend(d[i], frame, uJoin[i]));
  }
  for (int i = 0; i < uCount; i++) {
    for (int j = i + 1; j < uCount; j++) {
      if ((uExclude[i] & (1 << j)) == 0)
        merged = min(merged, blend(d[i], d[j], min(uJoin[i], uJoin[j])));
    }
  }
  float alpha = clamp(0.5 - merged * uDpr, 0.0, 1.0);
  if (!uDrawFrame) alpha *= clamp(0.5 + frame * uDpr, 0.0, 1.0);
  outColour = vec4(uColour * alpha, alpha);
}`;
