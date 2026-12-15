// All fields live in object space so features stay attached during flight.
const planetGLSL = `
// Sharpen folds into ridges, breaking up steep slopes more than low basins.
float rockFolds(vec3 p) {
  float h = 0., a = .49, weight = 1.;
  for (int i = 0; i < 7; ++i) {
    float ridge = 1. - abs(noise3(p) * 2. - 1.);
    ridge *= ridge;
    h += a * ridge * weight;
    weight = .33 + .67 * smoothstep(.12,.83,ridge);
    a *= .56;
    p = p.yzx * 2.11 + vec3(7.3,18.7,2.6);
  }
  return h;
}

vec3 stoneAndIce(vec3 n, bool glacier) {
  vec3 p = n * (glacier ? 8. : 16.);
  float drift = fbm(p * .48);
  p += vec3(.76,-.44,.53) * drift;
  float silt = fbm(p * 6.9);
  float dust = noise3(p * 133.) - .5;
  vec3 q = p * vec3(.87,1.15,1.8) + .18 * silt;
  float crest = rockFolds(q);
  float nextCrest = rockFolds(q + vec3(-.022,-.009,.017));
  float slope = clamp((crest-nextCrest)*9.,-1.,1.);
  float relief = crest + .24*(silt-.5) + .35*(drift-.5);
  float frost = smoothstep(.51,.59,relief+.14*slope);
  float flakes = smoothstep(.57,.69,silt+.06*dust);
  float stone = .22 + .66*relief + .19*slope + .12*flakes;
  vec3 c = vec3(.96,.97,1.) * stone;
  if (glacier) {
    float fracture = abs(fbm(p * 2.1 + .37*silt)-.5);
    float cracks = 1. - smoothstep(.003,.025,fracture);
    c = mix(vec3(.03,.19,.35),vec3(.54,.88,1.),smoothstep(.18,.73,stone));
    c *= 1. - .47*cracks;
    frost = max(frost,smoothstep(.41,.60,relief+.19*(silt-.5)));
  }
  return mix(c,vec3(.96,.97,1.) + .12*slope,frost) + .085*dust;
}

vec3 roseDusk(vec3 n) {
  float a=fbm(n*4.1+3.);
  float b=fbm(n*9.+.95*a+3.);
  float c=fbm((n*9.+.95*a)*4.8+1.8*b);
  float lat=n.y+.043*(b-.5)+.016*(c-.5);
  float stria=fbm(vec3(n.x*3.,lat*76.,n.z*2.));
  float bands=.52+.16*sin(lat*13.+3.)+.06*sin(lat*34.)+.31*(stria-.5)+.14*(c-.5);
  return mix(vec3(.19,.12,.36),vec3(.88,.52,.63),smoothstep(.19,.71,bands))
    +.28*smoothstep(.61,.78,bands)+.08*(fbm(n*197.+2.5*c)-.5);
}

vec3 coralSea(vec3 n) {
  float a=fbm(n*4.1+7.);
  float b=fbm(n*9.+.95*a+7.);
  float c=fbm((n*9.+.95*a)*4.8+1.8*b);
  float d=fbm(n*197.+2.5*c);
  float h=.64*a+.31*b+.18*(c-.5)+.075*(d-.5);
  float relief=rockFolds(n*12.+a);
  float slope=clamp((relief-rockFolds(n*12.+a+vec3(-.028,.02,.01)))*6.,-1.,1.);
  float sea=h+.035*slope;
  vec3 water=mix(vec3(.008,.073,.19),vec3(.03,.81,.77),smoothstep(.42,.586,sea));
  vec3 land=vec3(.87,.78,.58)*(.68*relief+.32*h+.12*slope+.47);
  vec3 col=mix(water,land,smoothstep(.573,.582,sea));
  float cloud=fbm(n*vec3(8.,13.,8.)+vec3(2.4*a,1.8*b,c))+.19*(d-.5);
  float cover=smoothstep(.56,.76,cloud)+.75*smoothstep(.82,.99,abs(n.y)+.12*(c-.5));
  return mix(col,vec3(.96,.99,1.),min(1.,cover));
}
`;
