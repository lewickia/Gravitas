// Optional developer tool. The game itself has no runtime dependencies.
const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const {join} = require('node:path');

async function benchmark() {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({
      viewport: {width:Number(process.argv[2] || 1920), height:Number(process.argv[3] || 1080)}
    });
    page.on('pageerror', error => console.error(error));
    page.on('console', message => console.log(message.text()));
    await page.goto(pathToFileURL(join(__dirname,'index.html')).href);
    await page.keyboard.press('F5');
    await page.click('#openCamera');
    await page.waitForTimeout(600);
    await page.evaluate(async () => {
      const canvas = document.querySelector('#scene canvas');
      const gl = canvas.getContext('webgl2');
      if (!gl || canvas.hidden || !renderer || reducedMotion.matches) {
        throw Error('Benchmark requires active WebGL rendering and motion');
      }
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      console.log(canvas.width, canvas.height, info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
      async function flight(index, zoom) {
        const times = [];
        flyTo(index, zoom, false);
        while (flying) times.push(await new Promise(requestAnimationFrame));
        times.push(await new Promise(requestAnimationFrame));
        if (!renderer || gl.getError() !== gl.NO_ERROR || times.length < 2) {
          throw Error('Flight did not render correctly');
        }
        const gaps = times.slice(1).map((t,i) => t-times[i]).sort((a,b) => a-b);
        const fps = 1000*gaps.length/(times.at(-1)-times[0]);
        console.log(worlds[index].name, zoom ? 'descent' : 'orbit', fps.toFixed(1), 'FPS',
          gaps.filter(t => t>20).length, 'of', gaps.length, 'over 20 ms',
          'p95', gaps[Math.floor(.95*gaps.length)].toFixed(1), 'ms',
          'max', gaps.at(-1).toFixed(1), 'ms');
      }
      for (let i=1; i<=worlds.length; i++) await flight(i%worlds.length, 0);
      for (let i=0; i<worlds.length; i++) {
        if (i) await flight(i, 0);
        await flight(i, 1);
      }
    });
  } finally {
    await browser.close();
  }
}

benchmark().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
