const skyGLSL = `
// Scatter points in a thin spherical shell. No longitude seam or polar pinch.
vec3 skyStars(vec3 ray, float scale, float radius, float glow) {
  vec3 p = ray * scale;
  vec3 cell = floor(p);
  vec3 h = fract(cell * vec3(.1031, .1030, .0973));
  h += dot(h, h.yxz + 33.33);
  vec3 rnd = fract((h.xxy + h.yzz) * h.zyx);
  vec3 offset = cell + .22 + .56 * rnd - p;
  float depth = dot(ray, offset);
  vec3 delta = offset - depth * ray;
  float size = radius * scale * max(.00095, .93 / resolution.y);
  float d2 = dot(delta, delta);
  float r2 = d2 / (size * size);
  float light = exp2(-1.45 * r2) + glow * exp2(-.088 * r2);
  light *= (1. - smoothstep(.04, .14, abs(depth))) * (1. - smoothstep(.022, .048, d2));
  vec3 tint = mix(vec3(.74, .85, 1.), vec3(1., .87, .73), rnd.x);
  return tint * light * (.32 + .88 * rnd.z);
}

uniform int skyTheme;

// Longitude wraps at a whole number of columns so turns never split a trail.
vec3 digitalRain(vec3 ray) {
  vec2 grid=vec2(atan(ray.x,-ray.z)*64.298597,asin(clamp(ray.y,-1.,1.))*43.);
  float col=floor(grid.x);
  float seed=fract(sin(col*73.71)*3387.);
  grid.y+=seconds*(2.+4.*seed)+seed*91.;
  float phase=mod(floor(grid.y),37.);
  vec2 uv=fract(grid);
  vec2 pixel=floor(uv*vec2(7.,10.));
  float bit=fract(sin(dot(pixel,vec2(43.1,7.7))+col*13.+phase*17.)*5421.);
  float glyph=step(.47,bit)*step(1.,pixel.x)*step(pixel.x,5.)*step(1.,pixel.y)*step(pixel.y,7.);
  float tail=exp(-phase*.14)*(.3+.7*seed);
  vec3 green=mix(vec3(.03,.89,.38),vec3(.67,1.,.86),1.-step(.5,phase));
  return vec3(.005,.034,.025)+green*tail*(glyph+.15);
}

vec3 paintSky(vec3 ray) {
  if(skyTheme==2) return digitalRain(ray);
  if(skyTheme!=0){
    if(skyTheme==1) return vec3(.012,.016,.028)+skyStars(ray,4.,.88,0.)*.38;
    vec3 stars=skyStars(ray,22.,1.07,.08);
    stars+=.52*skyStars(ray,53.,.79,.04);
    if(skyTheme==3){
      // A fixed direction in the sky, separate from the planets' lighting.
      bool portrait=resolution.x<resolution.y;
      vec3 axis=normalize(portrait ? vec3(.45,.441,-1.) : vec3(.15,.27,-1.));
      float r=length(ray-axis)*(portrait ? 1.95 : 1.);
      float edge=max(0.,r-.066);
      float plume=fbm(normalize(ray-axis+.00001)*7.);
      float glow=exp(-edge*5.)+.8*exp(-edge*24.)+exp(-edge*110.)*plume;
      vec3 sky=vec3(.042,.019,.072)+stars+vec3(.86,.31,.063)*glow*(.72+.54*plume);
      return mix(vec3(1.,.99,.77)+.2*plume,sky,smoothstep(.065,.067,r));
    }
    if(skyTheme==4){
      vec3 p=ray*4.;
      float swirl=fbm(p+fbm(p*1.6));
      float stripe=.5+.5*sin(14.*ray.y+6.*ray.x+11.*swirl);
      vec3 candy=mix(vec3(.15,.42,.68),vec3(.94,.32,.63),stripe);
      candy=mix(candy,vec3(1.,.83,.89),smoothstep(.69,.98,stripe)*.64);
      return candy*(.26+.84*swirl)+stars*1.6;
    }
    if(skyTheme==5){
      vec3 head=normalize(vec3(.17,.19,-1.));
      vec3 side=normalize(cross(head,vec3(-1.,.38,0.)));
      float along=dot(ray,cross(side,head));
      float width=.0016+.028*max(0.,along);
      float offset=(dot(ray,side)-.055*along*along)/width;
      float tail=exp(-offset*offset-5.*abs(along))*smoothstep(-.004,.002,along);
      float r=length(ray-head);
      vec3 sky=vec3(.012,.032,.095)+vec3(.02,.09,.21)*exp(-3.*abs(ray.y-.13));
      return sky+stars*.6+vec3(.37,.77,1.)*(tail+exp(-65.*r))*smoothstep(.6,.9,dot(ray,head))
        +vec3(1.3)*exp(-25000.*r*r);
    }
    if(skyTheme==6){
      float lat=ray.y+.06;
      vec3 sky=vec3(.07,.016,.18)+vec3(.78,.12,.33)*exp(-abs(lat)*6.);
      if(lat<-.004){
        vec2 grid=ray.xz*(-3./lat);
        vec2 dist=abs(fract(grid+.5)-.5)/max(fwidth(grid),vec2(.0001));
        sky+=vec3(.13,.58,1.)*smoothstep(.01,.24,-lat)*(1.-smoothstep(.3,1.3,min(dist.x,dist.y)));
      }
      return sky+stars;
    }
    float dust=fbm(ray*3.6+vec3(3.,4.,1.));
    float cloud=fbm(ray*8.+dust*2.);
    float band=ray.y+.43*ray.x+.68*(dust-.5);
    vec3 gas=mix(vec3(.18,.22,1.),vec3(.94,.12,.73),smoothstep(-.21,.15,band));
    return vec3(.037,.016,.094)+stars+exp(-6.*abs(band))*gas*cloud*1.65+
      vec3(.22,.13,.42)*smoothstep(.49,.77,dust);
  }
  // Tilt the washes across the horizon and break their edges with turbulent ink.
  vec3 p = ray + vec3(3.7, 2.1, 1.4);
  float bend = fbm(p * 3.8) - .5;
  float wash = fbm(p * 8.5 + vec3(.8, 2., -.6) * bend) - .5;
  float flecks = fbm(p * 35. + 3. * wash) - .5;
  float latitude = dot(ray, vec3(.31, .93, -.19)) + .49*bend + .21*wash + .096*flecks;
  float ridge = abs(abs(latitude) - .35);
  float veil = exp2(-49. * ridge * ridge);
  float lace = exp2(-370. * ridge * ridge);
  float clouds = veil * (.115 + .38 * wash) + lace * (.126 + .47 * flecks);
  float pools = smoothstep(.29, .75, noise3(p * 4.3 + wash));
  clouds = max(0., clouds) * (.21 + 1.36 * pools);
  vec3 dust = mix(vec3(.63, .77, .98), vec3(.99, .84, .81), noise3(p * 6.));
  vec3 sky = vec3(.032, .039, .056) + .055 * wash + .05 * flecks;
  sky += clouds * dust + .037 * (noise3(p * 439.) - .5);
  sky += skyStars(ray, 115., .68, .0) * (.12 + clouds);
  sky += skyStars(ray, 46., .86, .035) * .57;
  sky += skyStars(ray, 17., 1.23, .125) * 1.36;
  return sky;
}
`;
