function createSpaceRenderer(canvas, worlds) {
  const gl = canvas.getContext('webgl2', {alpha:false, antialias:false, depth:false});
  if (!gl) throw Error('WebGL 2 is unavailable');
  function attach(program,type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  const vertex = `#version 300 es
    void main(){
      gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.);
    }`;
  function link(source) {
    const program = gl.createProgram();
    attach(program, gl.VERTEX_SHADER, vertex);
    attach(program, gl.FRAGMENT_SHADER, source);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    return program;
  }
  const common = `#version 300 es
    precision highp float;
    precision highp sampler3D;
    uniform vec2 resolution;
    uniform vec3 eye;
    uniform vec3 angles;
    uniform vec4 bodies[7];
    uniform float seconds;
    uniform sampler3D field;
    uniform highp sampler2D fineField;

    float noise3(vec3 p){return textureLod(field,p/64.,0.).r;}
    // The short-period lattice keeps high-frequency samples in the texture
    // cache. Rotate its octaves to avoid aligning repeats with surface axes.
    float fineNoise(vec3 p){
      float z=p.z-.5;
      float row=mod(p.y-.5,16.)+.5+17.*floor(z);
      vec2 slices=textureLod(fineField,vec2(p.x,row)/vec2(16.,272.),0.).rg;
      return mix(slices.x,slices.y,fract(z));
    }
    float detailNoise(vec3 p){
      float sum=0.;
      float a=.516;
      for(int i=0;i<5;i++){
        sum+=fineNoise(p)*a;
        p=vec3(.8*p.y+.6*p.z,p.x,.6*p.y-.8*p.z)*2.07+vec3(7.1,4.7,1.2);
        a*=.5;
      }
      return sum;
    }
    float fbm(vec3 p){
      float sum=0.;
      float a=.516;
      for(int i=0;i<5;i++){
        sum+=noise3(p)*a;
        p=p.zxy*2.07+vec3(7.1,4.7,1.2);
        a*=.5;
      }
      return sum;
    }
    ${fieldAxesGLSL}
    ${planetGLSL}
  `;
  // A repeatable 3D lattice gives every octave trilinear filtering in hardware.
  const noise = new Float32Array(64**3);
  let seed=91831;
  for(let i=0;i<noise.length;i++){
    seed=seed*16807%2147483647;
    noise[i]=seed/2147483647;
  }
  gl.bindTexture(gl.TEXTURE_3D,gl.createTexture());
  gl.texImage3D(gl.TEXTURE_3D,0,gl.R16F,64,64,64,0,gl.RED,gl.FLOAT,noise);
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  // Pack adjacent depth slices into R and G so a single bilinear fetch
  // supplies both halves of a trilinear sample. Repeat the first row at
  // each slice boundary. Hardware repeat handles the other two axes.
  const slices = new Float32Array(16*17*16*2);
  let cursor=0;
  for(let z=0;z<16;z++){
    for(let y=0;y<=16;y++){
      for(let x=0;x<16;x++){
        const offset=x+16*(y%16);
        slices[cursor++]=noise[offset+256*z];
        slices[cursor++]=noise[offset+256*((z+1)%16)];
      }
    }
  }
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RG16F,16,272,0,gl.RG,gl.FLOAT,slices);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.activeTexture(gl.TEXTURE0);
  const surfaceFields=mountainFieldsGLSL+craterFieldGLSL;
  const cached = gl.getExtension('EXT_color_buffer_float') && gl.getParameter(gl.MAX_TEXTURE_SIZE)>=3584
    && bakeSurfaces(gl,link,common+surfaceFields);
  const program = link(common + (cached ? cachedFieldsGLSL : surfaceFields) + `
    out vec4 pixel;
    ${skyGLSL}

    // Surface coordinates share a polar axis with the ring plane.
    const vec3 pole=vec3(.071,.702,-.709);
    float rings(float r){
      float dust=.62+.18*sin(71.*r)+.11*sin(194.*r)+.07*sin(315.*r);
      return dust*smoothstep(1.19,1.31,r)*(1.-smoothstep(1.97,2.06,r))
        *(1.-.96*smoothstep(1.65,1.68,r)*(1.-smoothstep(1.73,1.75,r)));
    }

    ${craterGLSL}
    ${highlandsGLSL}
    ${tempestGLSL}

    vec3 render(vec3 ray){
      float nearest=1.e5;
      int id=-1;
      float halo=0.;
      // The projected closest point is more stable than subtracting large
      // squared distances when a distant planet is only a few pixels wide.
      for(int i=0;i<7;i++){
        vec3 center=bodies[i].xyz-eye;
        float along=dot(ray,center);
        if(along<=0.) continue;
        vec3 chord=center-ray*along;
        float r=bodies[i].w*(i==1 ? 1.059 : 1.);
        float d2=dot(chord,chord);
        if(d2<r*r){
          float t=max(0.,along-sqrt(r*r-d2));
          if(t<nearest){nearest=t;id=i;}
        } else if(i!=1 && i!=6 && d2<1.45*r*r){
          float edge=sqrt(d2)/r-1.;
          halo+=.21*exp(-edge*49.)+.51*exp(-edge*420.);
        }
      }
      vec3 sun=normalize(vec3(-.78,.48,.4));
      vec3 tint=vec3(.69,.81,1.);
      vec3 color;
      if(id<0){
        color=paintSky(ray)+halo*tint;
      } else if(id==1){
        color=highlands(ray,nearest,normalize(vec3(-.72,.42,-.55)));
      } else if(id==0){
        color=craterMoon(ray,nearest,normalize(vec3(-.93,.34,.10)));
      } else if(id==4){
        color=tempest(ray,nearest,normalize(vec3(.65,.55,-.61)));
      } else {
        vec3 n=normalize(eye-bodies[id].xyz+ray*nearest);
        vec3 local=n;
        vec3 albedo;
        if(id==2){
          vec3 right=normalize(cross(pole,vec3(-.98,-.095,.18)));
          local=vec3(dot(n,right),dot(n,pole),dot(n,cross(right,pole)));
          albedo=roseDusk(local);
          sun=normalize(vec3(-.58,.54,-.74));
        } else if(id==3 || id==6){
          vec3 front=normalize(vec3(-.72,-.095,-.686));
          vec3 right=normalize(cross(vec3(0.,1.,0.),front));
          local=vec3(dot(n,right),dot(n,cross(front,right)),dot(n,front));
          albedo=id==3 ? coralSea(local) : vec3(.82,.77,.71)*stoneAndIce(local,false);
          sun=normalize(vec3(.28,.56,-.83));
        } else albedo=stoneAndIce(n,true);
        // Smaller cloud systems and eddies resolve as the visible footprint shrinks.
        float closeUp=1.-smoothstep(.32,1.4,nearest/bodies[id].w);
        if(closeUp>0.){
          vec3 p=local*155.;
          float eddy=detailNoise(p);
          float filament=detailNoise(p*5.+3.*eddy);
          float micro=detailNoise(p*31.+filament*4.);
          albedo+=closeUp*(.22*(eddy-.5)+.17*(filament-.5)+.1*(micro-.5));
          if(id==3){
            float vapor=smoothstep(.55,.74,eddy+.31*(filament-.5)+.17*(micro-.5));
            albedo=mix(albedo,vec3(.96,.98,1.),vapor*closeUp*.85);
          }
        }
        float facing=max(0.,dot(n,-ray));

        if(id==5) sun=normalize(vec3(.54,.51,.68));
        float daylight=dot(n,sun);
        float shade=.105+.96*sqrt(max(0.,daylight+.04));
        if(id==2){
          float shadow=-dot(n,pole)/dot(sun,pole);
          if(shadow>0.) shade*=1.-.54*rings(length(n+shadow*sun));
        }
        color=albedo*shade;
        float rim=pow(1.-facing,3.);
        float lit=smoothstep(-.45,.55,daylight);
        color+=tint*(.07+.62*lit)*rim;
        color+=vec3(.15,.18,.27)*pow(1.-facing,1.4);
      }
      // Intersect the ring plane separately for correct front/back occlusion.
      vec3 origin=eye-bodies[2].xyz;
      float denom=dot(ray,pole);
      float t=-dot(origin,pole)/denom;
      if(t>0. && t<nearest){
        vec3 p=(origin+t*ray)/bodies[2].w;
        float r=length(p);
        if(r>1.19 && r<2.06){
          vec3 ringSun=normalize(vec3(-.58,.54,-.74));
          float light=dot(p,ringSun)<0. ? smoothstep(.94,1.04,length(cross(p,ringSun))) : 1.;
          vec3 sand=mix(vec3(.59,.25,.45),vec3(1.,.72,.83),.58+.39*sin(r*33.));
          color=mix(color,sand*(.25+.9*light),rings(r));
        }
      }
      return color;
    }
    void main(){
      vec2 p=(gl_FragCoord.xy*2.-resolution)/resolution.y*tan(angles.z*.5);
      vec3 right=vec3(cos(angles.x),0.,sin(angles.x));
      vec3 forward=vec3(sin(angles.x)*cos(angles.y),sin(angles.y),-cos(angles.x)*cos(angles.y));
      vec3 ray=normalize(forward+p.x*right+p.y*cross(right,forward));
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
      pixel=vec4(render(ray)+.032*(grain-.5),1.);
    }`);
  gl.useProgram(program);
  const loc = name => gl.getUniformLocation(program,name);
  gl.uniform4fv(loc('bodies[0]'), worlds.flatMap(w=>[...w.center,w.radius]));
  gl.uniform1i(loc('fineField'),2);
  gl.activeTexture(gl.TEXTURE0);
  if(cached) {
    gl.uniform1i(loc('heightMap'),1);
    gl.uniform1i(loc('cloudMap'),3);
    gl.uniform1i(loc('craterMap'),4);
  }
  const resolution=loc('resolution'), eye=loc('eye'), angles=loc('angles');
  let width=0, height=0;
  const time=loc('seconds'), moon=loc('bodies[6]'), sky=loc('skyTheme');
  canvas.hidden=false;
  return pose => {
    const ratio=Math.min(devicePixelRatio,Math.sqrt(8294400/(innerWidth*innerHeight)));
    const w=Math.round(innerWidth*ratio), h=Math.round(innerHeight*ratio);
    if(width!==w || height!==h){
      width=w; height=h;
      canvas.width=w;
      canvas.height=h;
      gl.viewport(0,0,w,h);
      gl.uniform2f(resolution,w,h);
    }
    gl.uniform1f(time,pose.seconds);
    gl.uniform1i(sky,pose.skyTheme);
    gl.uniform4fv(moon,pose.moon);
    gl.uniform3fv(eye,pose.eye);
    gl.uniform3f(angles,pose.yaw,pose.pitch,pose.fov);
    gl.drawArrays(gl.TRIANGLES,0,3);
  };
}

// Allocate more samples per radian under the approach path. The same mapping
// is used for the surface bake and for every terrain intersection in flight.
const fieldAxesGLSL = `
  mat3 surfaceAxes(vec3 axis) {
    vec3 z=normalize(axis);
    vec3 x=normalize(cross(vec3(0.,1.,0.),z));
    return mat3(x,cross(z,x),z);
  }
  mat3 mountainAxes(){return surfaceAxes(vec3(-.303,.79,.534));}
  mat3 craterAxes(){return surfaceAxes(vec3(-.43,-.21,.88));}
  // Keep the original landing sites facing the camera in their new orbits.
  mat3 moonRotation(){return craterAxes()*transpose(mountainAxes());}
`;
const cachedFieldsGLSL = `
  uniform highp sampler2D heightMap, cloudMap, craterMap;
  vec2 fieldUV(vec3 n,mat3 axes){
    vec3 v=n*axes;
    vec2 p=v.xy/(1.+v.z);
    return .5+.5*p/(.20+.80*abs(p));
  }
  float terrainHeight(vec3 n){return textureLod(heightMap,fieldUV(n,mountainAxes()),0.).r;}
  float cloudCover(vec3 n){return textureLod(cloudMap,fieldUV(n,mountainAxes()),0.).r;}
  float lunarHeight(vec3 n){return textureLod(craterMap,fieldUV(n,craterAxes()),0.).r;}
`;

// Bake all three fields in one pass. Separate single-channel textures avoid
// pulling cloud and crater data into cache for every mountain march step.
function bakeSurfaces(gl,link,source) {
  const size=3584;
  const buffer=gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
  const attachments=[];
  const textures=[1,3,4].map((unit,i)=>{
    const texture=gl.createTexture();
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texStorage2D(gl.TEXTURE_2D,1,i===1 ? gl.R8 : gl.R16F,size,size);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    attachments.push(gl.COLOR_ATTACHMENT0+i);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,attachments[i],gl.TEXTURE_2D,texture,0);
    return texture;
  });
  gl.activeTexture(gl.TEXTURE0);
  gl.drawBuffers(attachments);
  const ready=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
  if(ready){
    const bake=link(source+`
      layout(location=0) out float heightValue;
      layout(location=1) out float cloudValue;
      layout(location=2) out float craterValue;
      void main() {
        vec2 uv=gl_FragCoord.xy*(2./${size}.)-1.;
        vec2 p=.20*uv/(1.-.80*abs(uv));
        float r2=dot(p,p);
        vec3 n=vec3(2.*p,1.-r2)/(1.+r2);
        vec3 mountain=mountainAxes()*n;
        heightValue=terrainHeight(mountain);
        cloudValue=cloudCover(mountain);
        craterValue=lunarHeight(craterAxes()*n);
      }
    `);
    gl.viewport(0,0,size,size);
    gl.useProgram(bake);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.deleteProgram(bake);
  }else{
    textures.forEach(texture=>gl.deleteTexture(texture));
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.deleteFramebuffer(buffer);
  return ready;
}
