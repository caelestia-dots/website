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
uniform vec4 uInverse[${MAX_SHAPES}];
uniform float uJoin[${MAX_SHAPES}];
uniform int uExclude[${MAX_SHAPES}];
uniform vec2 uInset[${MAX_SHAPES}];
uniform int uOwn;

out vec4 outColour;

// rect is centre, half size. radii are top left, top right, bottom right, bottom left.
float roundedBox(vec2 p, vec4 rect, vec4 radii) {
  p -= rect.xy;
  vec2 side = p.x > 0.0 ? radii.yz : radii.xw;
  float radius = p.y > 0.0 ? side.y : side.x;
  vec2 q = abs(p) - rect.zw + radius;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - radius;
}

// inverse is the inverted stretch matrix (xx, xy, yy) and its smallest eigenvalue.
float shapeDistance(vec2 p, int i) {
  vec4 inverse = uInverse[i];
  vec2 centre = uRect[i].xy;
  vec2 local = mat2(inverse.x, inverse.y, inverse.y, inverse.z) * (p - centre);
  return roundedBox(centre + local, uRect[i], uRadii[i]) * inverse.w;
}

// Circular smooth minimum: the fillet is a true arc of radius k.
float blend(float a, float b, float k) {
  if (k < 0.01) return min(a, b);
  return max(k, min(a, b)) - length(max(vec2(k) - vec2(a, b), 0.0));
}

// uInset is how far the right border recedes from a shape, and that shape's half height.
float borderRecess(vec2 p) {
  float right = uFrame.x + uFrame.z;
  float recess = 0.0;
  for (int i = 0; i < uCount; i++) {
    float beside = max(abs(p.y - uRect[i].y) - uInset[i].y, 0.0);
    float along = 1.0 - smoothstep(0.0, 2.0 * uJoin[i], beside);
    float across = smoothstep(right - uJoin[i], right, p.x);
    recess = max(recess, uInset[i].x * along * across);
  }
  return recess;
}

float coverage(float distance) {
  return clamp(0.5 - distance * uDpr, 0.0, 1.0);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uHeight - gl_FragCoord.y) / uDpr;
  float edge = -roundedBox(p, uFrame, vec4(uFrameRadius));
  float frame = edge + borderRecess(p);
  float own = uDrawFrame ? frame : 1e10;
  float merged = own;
  float d[${MAX_SHAPES}];
  for (int i = 0; i < uCount; i++) {
    d[i] = shapeDistance(p, i);
    merged = min(merged, blend(d[i], frame, uJoin[i]));
    if (i < uOwn) own = merged;
  }
  for (int i = 0; i < uCount; i++) {
    for (int j = i + 1; j < uCount; j++) {
      if ((uExclude[i] & (1 << j)) == 0)
        merged = min(merged, blend(d[i], d[j], min(uJoin[i], uJoin[j])));
    }
  }
  // The border's canvas shows guests only inside the border, and the other only outside it.
  float alpha = uDrawFrame
    ? max(coverage(own), coverage(merged) * coverage(edge))
    : coverage(merged) * coverage(-edge);
  outColour = vec4(uColour * alpha, alpha);
}`;
