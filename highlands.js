// Asteria: ridged continental crust, sea level at radius 1, clouds above
// the summits and a thin scattering layer out to radius 1.059.
const mountainFieldsGLSL = `
float terrainHeight(vec3 n){
  float drift=fbm(n*4.);
  vec3 q=n*13.+2.3*drift;
  float continent=fbm(q*.53)+.32*(drift-.5);
  float range=rockFolds(q+.54*noise3(q*2.1));
  float h=.016*(continent-.52)+.019*(range-.42);
  return clamp(h,0.,.016);
}

float cloudCover(vec3 n){
  vec3 q=n*vec3(12.,22.,12.);
  float curl=fbm(q*.41);
  float front=fbm(q+vec3(3.7,-2.4,1.4)*curl);
  float fine=fbm(q*5.+2.*front);
  float lace=fbm(q*21.+3.*fine);
  return smoothstep(.54,.735,front+.38*(fine-.5)+.21*(lace-.5)+.22*(curl-.5));
}

`;

const highlandsGLSL = `
// The atmosphere is transparent outside the terrain. Preserve the moon
// behind it as the horizon rises across the sky.
vec3 behindAtmosphere(vec3 ray){
  vec3 center=bodies[0].xyz-eye;
  float t=dot(center,ray);
  vec3 chord=center-t*ray;
  float d2=dot(chord,chord);
  float r=bodies[0].w;
  if(t>0. && d2<r*r)
    return craterMoon(ray,t-sqrt(r*r-d2),normalize(vec3(-.93,.34,.10)));
  return paintSky(ray);
}

vec3 highlands(vec3 ray,float hit,vec3 sun){
  vec3 skyRay=ray;
  mat3 rotation=transpose(moonRotation());
  vec3 origin=rotation*(eye-bodies[1].xyz)/bodies[1].w;
  ray=rotation*ray;
  hit/=bodies[1].w;
  float center=-dot(origin,ray);
  float impact=length(origin+center*ray);
  vec3 tangent=normalize(origin+center*ray);
  float light=smoothstep(-.18,.7,dot(tangent,sun));
  vec3 air=mix(vec3(.07,.23,.62),vec3(.26,.65,1.),light);
  float edge=max(0.,impact-1.);
  float glow=(.4*exp(-edge*82.)+.67*exp(-edge*365.))*(1.-smoothstep(.036,.059,edge));
  vec3 color;
  if(impact>1.016){
    color=behindAtmosphere(skyRay);
  }else{
    // Refine the intersection with the height field, including at low
    // grazing angles. No separate texture is swapped in during descent.
    float t=max(hit,center-sqrt(max(0.,1.016*1.016-impact*impact)));
    float limit=center-sqrt(max(0.,1.-impact*impact));
    for(int i=0;i<20;i++){
      vec3 p=origin+t*ray;
      float gap=length(p)-1.-terrainHeight(normalize(p));
      if(gap<.000015 || t>=limit) break;
      t=min(limit,t+gap/(.28+abs(dot(p,ray))));
    }
    vec3 n=normalize(origin+t*ray);
    float h=terrainHeight(n);
    if(impact>1. && length(origin+t*ray)>1.+h+.0001){
      color=behindAtmosphere(skyRay);
    }else{
      float facing=clamp(-dot(n,ray),0.,1.);
      float day=dot(n,sun);
      float dusk=smoothstep(-.17,.15,day);
      float grain=detailNoise(n*1140.)-.5;
      vec3 water=mix(vec3(.018,.067,.145),vec3(.056,.24,.31),smoothstep(.42,.66,fbm(n*19.)));
      float glint=max(0.,dot(reflect(ray,n),sun));
      water+=vec3(1.,.84,.62)*pow(glint,68.)*(.65+.48*grain);
      vec3 land=water;
      if(h>.00001){
        float eps=clamp(t*.001,.00014,.0015);
        vec3 u=normalize(cross(n,vec3(1.,0.,0.))),v=cross(n,u);
        vec2 slope=vec2(terrainHeight(normalize(n+eps*u))-terrainHeight(normalize(n-eps*u)),
                        terrainHeight(normalize(n+eps*v))-terrainHeight(normalize(n-eps*v)))/(2.*eps);
        vec3 normal=normalize(n-1.25*(u*slope.x+v*slope.y));
        float rock=detailNoise(n*133.)+.36*grain;
        float snow=smoothstep(.002,.0056,h+.0026*(rock-.5)-.001*length(slope));
        vec3 stone=mix(vec3(.11,.135,.15),vec3(.49,.4,.33),rock);
        vec3 albedo=mix(stone,vec3(.92,.95,1.),snow);
        float ridge=max(0.,dot(normal,sun));
        float shade=smoothstep(-.001,.001,h+.003*day-terrainHeight(normalize(n+.003*sun)));
        land=albedo*(vec3(.19,.25,.34)+vec3(1.12,1.,.88)*ridge*(.23+.77*shade));
        land+=.10*grain+.06*(detailNoise(n*5910.)-.5);
      }
      color=mix(water,land,smoothstep(.00001,.00032,h))*(.13+.87*dusk);
      color*=1.-.32*cloudCover(normalize(n+.034*sun));
      float path=pow(1.-facing,3.);
      color=mix(color,air,.56*path);
      color+=vec3(.68,.79,1.)*pow(1.-facing,12.);
      glow=0.;
    }
  }
  if(impact<1.019){
    float tCloud=center-sqrt(1.019*1.019-impact*impact);
    vec3 cn=normalize(origin+tCloud*ray);
    float cover=cloudCover(cn)*(1.-smoothstep(1.006,1.019,impact));
    float shine=smoothstep(-.15,.45,dot(sun,cn));
    vec3 clouds=mix(vec3(.09,.15,.25),vec3(1.,.97,.95),shine);
    clouds*=.84+.34*(detailNoise(cn*480.)-.35);
    color=mix(color,clouds,.89*cover);
  }
  return color+glow*air;
}
`;
