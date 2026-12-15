const tempestGLSL = `
vec3 tempest(vec3 ray, float hit, vec3 sun) {
  vec4 globe = bodies[4];
  vec3 origin = (eye - globe.xyz) / globe.w;
  float depth = hit / globe.w;
  vec3 n = normalize(origin + depth * ray);

  // Offset the polar vortex from the flight path so we enter the eyewall.
  vec3 axis = normalize(vec3(.128, -.095, -.987) + vec3(.055, .032, .004));
  vec3 east = normalize(cross(vec3(0.,1.,0.),axis));
  vec3 north = cross(axis,east);
  vec2 uv = vec2(dot(n,east),dot(n,north));
  float r = length(uv);
  // Smaller storms shear around the main cyclone at opposite latitudes.
  float minor=1.;
  for(int i=0;i<2;i++){
    vec2 satellite = i==0 ? vec2(.43,.39) : vec2(-.51,-.29);
    vec2 offset = uv - satellite;
    float dist = length(offset);
    minor=min(minor,dist);
    float spin = 4.8*exp(-dist*dist*19.);
    uv = satellite + mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*offset;
  }
  float turn = 2.12*log(.054+length(uv)) - .055*seconds - .15*sin(.23*seconds)/(.35+r);
  float c = cos(turn), s = sin(turn);
  vec3 flow = vec3(mat2(c,s,-s,c)*uv, dot(n,axis));
  float drift = fbm(flow*5.8)-.5;
  vec3 swirl = flow*19. + drift*1.67;
  float cloud = fbm(swirl);
  float frost = fbm(swirl*3.8 + cloud*2.4);
  float angle = atan(flow.y, flow.x+.000001);
  float spiral = sin(3.*angle + 4.*drift + 1.5*(cloud-.5));
  float bands = .15*spiral + .07*sin(7.*angle + 4.*cloud);
  float wall = 1.-smoothstep(.008,.045,abs(r-.068));
  float wisps=fbm(n*88.+vec3(4.*drift,2.*frost,1.7*cloud));
  float cover = .32*(wisps-.5)+cloud + .46*(frost-.5) + bands + .25*wall;
  cover *= smoothstep(.032,.059,r+.014*(frost-.5));
  cover=mix(cover,.07,1.-smoothstep(.012,.039,minor));
  vec3 blue = mix(vec3(.012,.024,.105),vec3(.096,.26,.79),smoothstep(.17,.63,cover));
  blue = mix(blue,vec3(.55,.8,1.),smoothstep(.62,.92,cover));
  blue += .17*(frost-.5)*smoothstep(.3,.7,cover);

  // Composite the moving cloud deck back to front in planet coordinates.
  // Each sample has a second density lookup toward the light for self-shadow.
  float nearView = 1.-smoothstep(.055,.20,depth);
  if (nearView > 0.) {
    vec3 velocity = vec3(.26,-.5,.18)*seconds;
    float reach = min(depth,.018/max(.35,-dot(n,ray)));
    vec3 fog = blue;
    for (int i=0; i<10; ++i) {
      vec3 p = origin + ray*(depth-reach*(float(i)+.5)/10.);
      vec3 q = (p-axis)*492. + velocity;
      float billow=detailNoise(q*2.6+.48*fineNoise(q*2.3));
      q+=1.3*(billow-.5);
      float curl = fineNoise(q*.62);
      q += .67*curl;
      float mass = .40*fineNoise(q)+.19*fineNoise(q*2.35)+.12*fineNoise(q*6.8)+.29*billow;
      float density = smoothstep(.44,.65,mass+.09*(cover-.5));
      float scatter = clamp(.45 + 1.35*(mass-fineNoise(q+.67*sun)),0.,1.);
      float pulse = .5+.5*sin(seconds*.84+4.*curl);
      vec3 vapor = mix(vec3(.012,.025,.115),vec3(.65,.85,1.),scatter);
      vapor += vec3(.13,.26,.45)*pulse*smoothstep(.52,.8,curl);
      fog = mix(fog,vapor,.49*density);
    }
    blue = mix(blue,fog,nearView);
  }
  float day = dot(n,sun);
  float facing = clamp(dot(n,-ray),0.,1.);
  float rim = pow(1.-facing,3.);
  vec3 color = blue*(.11+1.03*sqrt(max(0.,day+.04)));
  color += vec3(.32,.61,1.)*(.14+.85*smoothstep(-.36,.5,day))*rim;
  return color;
}
`;
