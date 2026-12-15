const craterFieldGLSL = `
  // Each impact has a rounded floor, a steeper inner wall and a long
  // outer apron of ejecta. The entire profile fits inside its parent cell.
  float impact(vec2 uv, float size, float seed, vec3 anchor) {
    vec2 cell = floor(uv / size + .5);
    vec3 key = vec3(cell, seed) + .5;
    float r = .07 + .23 * noise3(key);
    vec2 offset = (vec2(noise3(key+9.), noise3(key+23.)) - .5) * (1. - 2.8*r);
    if (all(equal(cell, vec2(0.)))) {
      r = anchor.z;
      offset = anchor.xy;
    }
    float d = length(uv / size - cell - offset) / r;
    float floorDepth = .245 * (1. - smoothstep(.05, 1., d*d));
    float rim = .065 * smoothstep(.69, 1., d) * (1. - smoothstep(1., 1.4, d));
    return size * r * (rim - floorDepth);
  }

  float lunarHeight(vec3 n) {
    // Stereographic coordinates preserve round craters away from the equator.
    vec3 axis = normalize(vec3(-.43,-.21,.88));
    vec3 east = normalize(cross(vec3(0.,1.,0.), axis));
    vec3 north = cross(axis,east);
    float scale = max(.12, .5 + .5 * dot(n, axis));
    vec2 uv = vec2(dot(n,east), dot(n,north)) / scale;
    uv += .009 * (vec2(noise3(n*14.), noise3(n*17.+8.)) - .5)
        + .001 * (vec2(noise3(n*121.), noise3(n*133.+5.)) - .5);
    mat2 turn = mat2(.8,.6,-.6,.8);
    float h = impact(uv, .69, 1., vec3(.19,.14,.21));
    h += impact(turn*uv, .24, 13., vec3(-.10,-.23,.18));
    h += impact(turn*turn*uv, .086, 29., vec3(-.19,.26,.15));
    h += impact(turn*turn*turn*uv, .028, 42., vec3(.17,-.13,.22));
    return scale*h + .004*(noise3(n*23.)-.5) + .0013*(noise3(n*106.)-.5);
  }

`;

const craterGLSL = `
  vec3 craterMoon(vec3 ray, float hit, vec3 sun) {
    float radius = bodies[0].w;
    vec3 origin = moonRotation() * (eye - bodies[0].xyz) / radius;
    ray = moonRotation() * ray;
    float t = hit / radius;
    float facing = max(0., -dot(ray,origin + t*ray));
    // Refine the ray intersection with the radial height field. Taper
    // displacement at grazing angles where the reference sphere clips it.
    float weight = smoothstep(.08,.47,facing);
    vec3 p = origin + t*ray;
    for (int i=0; i<5; ++i) {
      float gap = length(p)-1.-weight*lunarHeight(normalize(p));
      if (abs(gap) < .000012) break;
      t += gap / max(.56,facing);
      p = origin + t*ray;
    }
    vec3 n = normalize(p);
    vec3 u = normalize(cross(abs(n.y)<.95 ? vec3(0.,1.,0.) : vec3(1.,0.,0.), n));
    vec3 v = cross(n,u);
    float eps = clamp(.00065*t,.00016,.004);
    float h = lunarHeight(n);
    float du = lunarHeight(normalize(n+eps*u))-h;
    float dv = lunarHeight(normalize(n+eps*v))-h;
    vec3 normal = normalize(n - (du*u+dv*v)/eps);
    float grain = detailNoise(p*670.)-.5;
    float rock = fbm(p*11.) + .48*(detailNoise(p*96.)-.5) + .44*grain;
    float brightness = smoothstep(.12,.89,rock+clamp(10.*h,-.22,.15));
    vec3 stone = mix(vec3(.28,.26,.26),vec3(.92,.88,.82),brightness);
    float light = max(0.,dot(normal,sun)+.20*grain);
    float horizon = smoothstep(-.12,.24,dot(n,sun));
    float occlusion = smoothstep(-.029,.001,h);
    vec3 color = stone * (.105 + .13*occlusion + 1.13*light*horizon);
    return color + vec3(.29,.32,.37)*pow(1.-clamp(facing,0.,1.),4.)*(.25+.75*horizon);
  }
`;
