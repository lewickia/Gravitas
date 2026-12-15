const test = require("node:test");
const assert = require("node:assert/strict");
const { cameraPose, worlds } = require("./space.js");

const subtract = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
const cross = ([a, b, c], [x, y, z]) => [b*z - c*y, c*x - a*z, a*y - b*x];
const unit = v => {
  const length = Math.hypot(...v);
  assert.ok(length > 0 && Number.isFinite(length), "Invalid camera direction");
  return v.map(x => x / length);
};

for (const aspect of [16/9, 1, 0.5]) {
  test(`Opening view aims above the first planet at aspect ${aspect}`, () => {
    const world = worlds[0];
    const { eye, target } = cameraPose(world, 0, aspect);
    const forward = unit(subtract(target, eye));
    const toCenter = unit(subtract(world.center, eye));
    assert.ok(forward[1] > toCenter[1], "Camera must aim higher than the planet center");
  });

  for (const world of worlds) {
    test(`${world.name} approach stays above the surface at aspect ${aspect}`, () => {
      let previous = Infinity;
      for (let i = 0; i <= 100; i++) {
        const { eye } = cameraPose(world, i / 100, aspect);
        const distance = Math.hypot(...subtract(world.center, eye));
        assert.ok(distance > world.radius, `Reached or crossed surface at ${i}%`);
        assert.ok(distance < previous, `Stopped approaching at ${i}%`);
        previous = distance;
      }
    });

    test(`${world.name} fills all four corners on arrival at aspect ${aspect}`, () => {
      const { eye, target, fov } = cameraPose(world, 1, aspect);
      assert.ok(fov > 0 && fov < Math.PI);
      const forward = unit(subtract(target, eye));
      const right = unit(cross(forward, [0, 1, 0]));
      const up = cross(right, forward);
      const halfHeight = Math.tan(fov / 2);
      const toCenter = subtract(world.center, eye);
      for (const x of [-1, 1]) {
        for (const y of [-1, 1]) {
          const ray = unit(forward.map((v, i) =>
            v + halfHeight * (x * aspect * right[i] + y * up[i])));
          // The closest point on the ray must lie ahead of the eye and inside the sphere.
          const depth = dot(toCenter, ray);
          const miss = Math.hypot(...subtract(toCenter, ray.map(v => v * depth)));
          assert.ok(depth > 0 && miss <= world.radius, `Corner (${x}, ${y}) misses the planet`);
        }
      }
    });
  }
}

test('Coral Sea moon follows a closed orbit clear of the camera and planet', () => {
  const { moonPose } = require('./space');
  const host = worlds[3];
  const observer = cameraPose(host,0,16/9).eye;
  const forward = unit(subtract(host.center,observer));
  let front = false, behind = false;
  assert.ok(Math.hypot(...subtract(moonPose(0),moonPose(64))) < 1e-8);
  for (let i=0;i<128;i++) {
    const [x,y,z,radius] = moonPose(i/2);
    const moon = [x,y,z];
    const orbit = subtract(moon,host.center);
    assert.ok(Math.hypot(...orbit) > host.radius+radius);
    const gap = Math.hypot(...cross(forward,orbit));
    assert.ok(gap>radius);
    if (gap < host.radius-radius) {
      if (dot(forward,orbit)<0) front=true;
      else behind=true;
    }
  }
  assert.ok(front && behind);
});

test('Blue Tempest camera enters cloud volume before full approach', () => {
  const storm = worlds[4];
  const depth = p => Math.hypot(...subtract(cameraPose(storm,p,16/9).eye,storm.center))/storm.radius-1;
  assert.ok(depth(.5)>.2);
  assert.ok(depth(.9)<.2);
  assert.ok(depth(1)<.055);
});
