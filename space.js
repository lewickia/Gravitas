const add = (a,b,k=1) => a.map((v,i) => v+k*b[i]);
const mix = (a,b,t) => a.map((v,i) => v+(b[i]-v)*t);
const direction = (yaw,pitch) => [Math.sin(yaw)*Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw)*Math.cos(pitch)];
const ease = t => t*t*(3-2*t);

// Positions share one coordinate system. Each new destination is already in
// the sky from the previous orbit. Units are Crater Moon radii.
const worlds = [{name:'Crater Moon', center:[.58,-1.056,-1.06], radius:1, start:[0,0,0], yaw:0}];
for (const [i,name] of ['Asteria','Rose Dusk','Coral Sea','Blue Tempest','Glacia'].entries()) {
  const yaw = .45 + i*.94;
  const radius = [1.58,1.34,1.25,1.66,1.2][i];
  const axis = direction(yaw, i===0 ? .208 : .095);
  const center = add(worlds[i].start, axis, i===0 ? 12 : 14);
  worlds.push({name,center,radius,yaw,start:add(center,axis,-3.85*radius)});
}

function cameraPose(world, progress, aspect) {
  const first = world === worlds[0];
  const portrait = aspect < 1;
  const offset = add(world.center,world.start,-1);
  const initial = Math.hypot(...offset);
  // Keep enough angular radius for all four corners, including ultrawide displays.
  const clearance = first ? .055 : world===worlds[4] ? .049 :
    Math.min(world===worlds[1] ? .10 : .26, .92/(1+aspect*aspect));
  // Spend the last part of the Tempest descent flying through the clouds.
  const distance = world===worlds[4]
    ? world.radius + (initial-world.radius)*Math.pow(world.radius*clearance/(initial-world.radius),progress**1.65)
    : initial + (world.radius*(1+clearance)-initial)*(first ? 1-(1-progress)**1.45 : progress);
  // Bank over the lunar horizon, keeping altitude independent
  // of lateral position so the approach never dips through a ridge.
  const radial = first
    ? mix(offset.map(x => -x/initial), [-.303,.79,.534],ease(progress))
    : offset.map(x => -x/initial);
  const eye = add(world.center,radial,distance/Math.hypot(...radial));
  const down = Math.atan2(offset[1],Math.hypot(offset[0],offset[2]));
  const yaw = first ? (portrait ? .32 : 0) + .27*progress : world.yaw - Math.min(.29,aspect*(portrait ? .06 : .18))*(1-progress);
  const pitch = first ? (portrait ? -.04 : 0) - .65*progress**2.7 : down - (portrait ? .26 : .07)*(1-progress);
  const rings = world===worlds[2] ? .21*(1-progress) : 0;
  const baseFov = (portrait ? 1.12 : .91) - progress*.19 + rings;
  const widthNeeded = world===worlds[3] || world===worlds[2] ? .56 : .35;
  const orbitFov = portrait && !first ? 2*Math.atan(widthNeeded/aspect) : 0;
  const fov = Math.min(baseFov + Math.max(0,orbitFov-baseFov)*(1-progress), 1.9/aspect);
  return {eye,target:add(eye,direction(yaw,pitch)),fov,yaw,pitch};
}

const defaultGoals = worlds.map((_, i) => 425 - 85*i);
const distanceTravelled = progress => Math.round(1200 * progress);
function journey(history, topTier, goals = defaultGoals) {
  let index = 0, points = 0;
  for (const answer of history) {
    if (answer.tier === topTier) {
      index++;
      points = 0;
    } else points += answer.score;
  }
  // Glacia is reached on the fifth jump, with no guesses left to play.
  const goal = goals[index];
  const progress = goal ? Math.min(1, points / goal) : 0;
  return {index, points, goal, progress, distance: distanceTravelled(progress)};
}

// A single path parameter allows interruption and reversal during flight.
const view = {world:0, zoom:0};
let renderer, frame, flying=false;
let skyTheme=0;
const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)');

// The inclined orbit keeps the moon clear of the camera's descent corridor.
function moonPose(seconds) {
  const host = worlds[3];
  const right = direction(host.yaw+Math.PI/2,0);
  const tilt = direction(host.yaw,.68);
  const angle = seconds * Math.PI / 32 + .32;
  const radius = host.radius*1.51;
  const position = add(add(host.center,right,radius*Math.cos(angle)),tilt,radius*Math.sin(angle));
  return [...position,host.radius*.116];
}

// Count camera draws once per display frame, even when several slider events
// arrive together. Stationary planets don't need a separate render loop.
let sampleStart, lastFrame, samples = 0, idleTimer;
function resetFps() {
  clearTimeout(idleTimer);
  sampleStart = lastFrame = undefined;
  samples = 0;
  document.getElementById('fps').textContent = renderer ? 'FPS · Idle' : 'FPS · Unavailable';
}

function recordFrame() {
  if (!document.getElementById('cameraDebug').open || document.hidden) return;
  const now = document.timeline.currentTime ?? performance.now();
  if (now === lastFrame) return;
  lastFrame = now;
  clearTimeout(idleTimer);
  idleTimer = setTimeout(resetFps, 650);
  const counter = document.getElementById('fps');
  if (sampleStart === undefined) {
    sampleStart = now;
    counter.textContent = 'FPS · …';
    return;
  }
  samples++;
  const elapsed = now - sampleStart;
  if (elapsed >= 350) {
    counter.textContent = Math.round(samples * 1000 / elapsed) + ' FPS';
    sampleStart = now;
    samples = 0;
  }
}

function drawCamera() {
  if (!renderer) return;
  const aspect = innerWidth/innerHeight;
  const i = Math.floor(view.world), fraction = view.world-i;
  const pose = cameraPose(worlds[i],view.zoom,aspect);
  if (fraction > 0) {
    const end = cameraPose(worlds[i+1],0,aspect);
    pose.eye = mix(pose.eye,end.eye,fraction);
    const turn = ease(fraction);
    pose.yaw += (end.yaw-pose.yaw)*turn;
    pose.pitch += (end.pitch-pose.pitch)*turn + .065*Math.sin(Math.PI*fraction);
    pose.fov += (end.fov-pose.fov)*turn + .08*Math.sin(Math.PI*fraction);
  }
  pose.seconds = reducedMotion.matches ? 0 : performance.now()/1000;
  pose.moon = moonPose(pose.seconds);
  pose.skyTheme = skyTheme;
  renderer(pose);
  recordFrame();
}

// Use the display cadence for the moving moon and storms too, without
// continuously drawing static planets or exceeding 60 Hz on fast displays.
let nextPaint = 0;
function animateOrbit(now) {
  if (!renderer || (view.world!==3 && view.world!==4 && skyTheme!==2) || reducedMotion.matches) return;
  if (now >= nextPaint - 1) {
    drawCamera();
    nextPaint = Math.max(nextPaint + 1000/60, now);
  }
  frame=requestAnimationFrame(animateOrbit);
}

function flyTo(index,progress,reset) {
  if (!flying && index===view.world && progress===view.zoom) return;
  cancelAnimationFrame(frame);
  const from = {...view};
  const jumping = index !== from.world;
  const approachTime = index===4 ? 1450 + 1850*Math.abs(progress-from.zoom) : 1450;
  const duration = jumping ? 2450 + 800*from.zoom : approachTime;
  const start = performance.now();
  flying = true;
  function move(now) {
    const t = Math.min(1, Math.max(0, (now-start)/duration));
    if (jumping) {
      const lift = .36*from.zoom;
      const arrival = 1-.28*progress;
      const pan = ease(Math.max(0,Math.min(1,(t-lift)/(arrival-lift))));
      view.world = from.world + (index-from.world)*pan;
      view.zoom = t<lift ? from.zoom*(1-ease(t/lift)) :
        t>arrival ? progress*ease((t-arrival)/(1-arrival)) : 0;
    } else view.zoom = from.zoom + (progress-from.zoom)*ease(t);
    if(t===1) Object.assign(view,{world:index,zoom:progress});
    drawCamera();
    flying=t<1;
    frame = requestAnimationFrame(flying ? move : animateOrbit);
  }
  if (reset || reducedMotion.matches) move(start+duration);
  else frame = requestAnimationFrame(move);
}

function updateJourney(history, topTier, goals) {
  const live = journey(history, topTier, goals);
  flyTo(live.index, live.progress, !history.length);
  document.getElementById('world').textContent = worlds[live.index].name;
  document.getElementById('distance').textContent = live.distance.toLocaleString('en-US') + ' km';
  return live;
}
if (typeof window !== 'undefined') {
  const canvas = document.querySelector('#scene canvas');
  const themes = document.getElementById('themes');
  const picker = document.getElementById('skies');
  const options = document.getElementById('skyOptions');
  const skies = [
    ['Classic','#101624,#737990,#101624'],
    ['Minimal','#06080d,#020306'],
    ['Matrix','#040e08,#1cfc87,#032915'],
    ['Solar','#fff3ad,#ff8022,#4a1532'],
    ['Candy','#fc77ac,#ad73f6,#51d5ff'],
    ['Comet','#061333,#20548a,#c3f4ff,#102650'],
    ['Synthwave','#ff5882,#671db2,#22cbff'],
    ['Nebula','#191045,#b84cff,#2649a0']
  ];
  try {
    const saved=localStorage.getItem('gravitas.sky');
    skyTheme=Math.max(0,skies.findIndex(([name])=>name===saved));
  } catch { /* Storage can be disabled for local files. */ }
  skies.forEach(([name,colors],index)=>{
    const button=document.createElement('button');
    button.textContent=name;
    button.style.setProperty('--sky','linear-gradient(145deg,'+colors+')');
    button.setAttribute('aria-pressed',String(index===skyTheme));
    button.onclick=()=>{
      options.children[skyTheme].setAttribute('aria-pressed','false');
      skyTheme=index;
      button.setAttribute('aria-pressed','true');
      try { localStorage.setItem('gravitas.sky',name); } catch {}
      picker.hidePopover();
      themes.focus({preventScroll:true});
      if (!flying) {
        cancelAnimationFrame(frame);
        drawCamera();
        frame=requestAnimationFrame(animateOrbit);
      }
    };
    options.append(button);
  });
  document.getElementById('cameraDebug').addEventListener('close', resetFps);
  document.addEventListener('visibilitychange', resetFps);
  function initialize() {
    try {
      renderer = createSpaceRenderer(canvas,worlds);
      themes.hidden=false;
      drawCamera();
      if(!flying) frame=requestAnimationFrame(animateOrbit);
    } catch(error) {
      console.error(error);
      canvas.hidden = true;
      themes.hidden=true;
    }
    resetFps();
  }
  reducedMotion.addEventListener('change', () => {
    if (!flying) {
      cancelAnimationFrame(frame);
      drawCamera();
      frame=requestAnimationFrame(animateOrbit);
    }
  });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); renderer=null; resetFps(); });
  canvas.addEventListener('webglcontextrestored',initialize);
  window.addEventListener('resize',drawCamera);
  initialize();
}
if (typeof module !== 'undefined') module.exports = {journey, cameraPose, worlds, moonPose};
