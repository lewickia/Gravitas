# Gravitas

Open [index.html](index.html) in a browser. No build, server, or account is required.

Estimate five weights per game using g, kg, oz, or lb. The first game opens with the tennis ball. Play again draws from the remaining questions until all 1,000 have appeared across 200 games, then reshuffles. Reloading resets the deck and settings.

## Answer log

[questions.js](questions.js) combines 13 original entries with the datasets below. Gram values are divided by 1,000 and pounds multiplied by 0.45359237. Icons may represent the general category. The game spreads each source or product category across the deck.

- 664 individual objects in [catalog.js](catalog.js), [gear.js](gear.js) and [decor.js](decor.js) from [Amazon Berkeley Objects](https://amazon-berkeley-objects.s3.amazonaws.com/index.html), Amazon, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Titles were shortened and icons added. Each record retains the ASIN and normalized item weight in pounds. Values refer to specific models.
- 103 household averages from [MRWA and the Furniture Re-use Network](https://www.merseysidewda.gov.uk/wp-content/uploads/2024/01/Average-weights-of-materials.pdf) in [catalog.js](catalog.js).
- 150 models in [devices.js](devices.js) with Apple specifications via [iPhone Dimensions](https://github.com/iPhoneSize/iphone-dimensions/blob/main/data/iphones.csv), [laptop data](https://github.com/MainakRepositor/Datasets/blob/master/laptop_price.csv) and [camera data](https://gist.github.com/Clairehkx/e5f68d38b194b63ae6676be87e8c5576).
- 50 individual foods from [USDA SR28](https://fdc.nal.usda.gov/download-datasets/) in [whole-foods.js](whole-foods.js). The NDB numbers identify single-unit edible weights in WEIGHT.txt. Prompts specify preparation where needed.
- 20 familiar animals in [common-animals.js](common-animals.js) from [AnAge build 15](https://genomics.senescence.info/species/), © João Pedro de Magalhães, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Shortened names, added symbols and used reference adult weights as estimates of species averages. See [Tacutu et al., 2013](https://pubmed.ncbi.nlm.nih.gov/23193293/).

## Pictures

The game loads one local image at a time. [pictures.js](pictures.js) maps product IDs to [Amazon Berkeley Objects](https://amazon-berkeley-objects.s3.amazonaws.com/index.html) thumbnails (Amazon, CC BY 4.0) and question names to reference images from Wikimedia Commons and Apple support. The answer screen links to the source and any listed license. Apple images retain their original rights. Review reuse permissions before publishing. Some photos show a representative example, several items or a different preparation. The written question defines the quantity to weigh.

[item-art.js](item-art.js) and [illustrations.js](illustrations.js) draw the remaining items locally. Device drawings are schematic and can share a design across models.

## Scoring

Percentage error is the absolute difference between guess and target divided by the target, multiplied by 100. The first matching tier wins.

| Tier | Maximum error | Points |
| --- | ---: | ---: |
| Zero Gravity | 5% | 100 |
| Deadweight | 20% | 85 |
| Well Balanced | 50% | 60 |
| Lightweight | 80% | 30 |
| Off the Scale | Anything higher | 10 |

The six planet goals are 425, 340, 255, 170, 85 and 0 points. Five Deadweight guesses complete the first approach. Every planet starts at 0 km travelled. Points earned on that planet advance the camera proportionally up to 1,200 km. Zero Gravity contributes to the game total and starts a new approach. Glacia is the finish after five jumps. Scoring debug adjusts the current planet’s goal independently, except on Glacia.

Press **F5** to open **Scoring debug** and adjust the four cutoffs in steps of 0.1 percentage points and set each award independently from 1 to 100. Cutoffs stay in ascending order. Changes immediately rescore all answers in the current game and carry over to new games until you reload or select **Reset defaults**. Edit `defaultTiers` in [scoring.js](scoring.js) to rename tiers or change defaults.

Run the scoring and journey tests with `node --test`.

## Space rendering

Open **Themes** in the top bar (the sparkle icon on mobile) to change the sky without restarting. Classic is the default. Minimal, Matrix, Solar, Candy, Comet, Synthwave and Nebula use the same planets and camera. The browser remembers the selected sky when local storage is available. Reduced motion freezes the Matrix animation. Themes require WebGL 2.

The WebGL 2 renderer draws six spheres, orbital rings, an atmospheric horizon and a continuous star field. It renders at the display pixel ratio up to 8.3 million pixels and redraws during flight, resizing, and animated scenes. The opening camera descends toward the surface of Crater Moon. Zero Gravity lifts the camera back into orbit and moves it to the next world. Reduced motion skips the flight. Browsers without WebGL 2 use the supplied static painting as the backdrop and retain scoring and distance updates.

The route starts at Crater Moon, then passes Asteria’s snowy mesas, Rose Dusk, Coral Sea, Blue Tempest and Glacia. Coral Sea’s moon orbits every 64 seconds. Blue Tempest’s approach dives into the moving cloud deck. Reduced motion freezes both animations.

Camera paths and the score goal live in [space.js](space.js). [renderer.js](renderer.js) handles ray intersections, surface relief, lighting and ring shadows. [planet-shader.js](planet-shader.js) and [sky-shader.js](sky-shader.js) define the procedural materials. [highlands.js](highlands.js), [crater.js](crater.js) and [tempest.js](tempest.js) render the terrain and storm systems.

Press **F5** and choose **Preview planet transitions** to hide the game and test flights. Pick a world or press **Next planet** to fly to its starting orbit. Drag **Approach** from 0% to 100% to move from orbit to the surface. **Return to game** or Escape restores the current round and camera without changing the score.

On GPUs with compatible floating-point render targets, the renderer generates terrain and cloud maps for Asteria and crater heights for Crater Moon once at startup. These maps use about 61 MiB of GPU memory. Other WebGL 2 devices compute the same fields during rendering.

For an optional performance check with Chrome and Playwright installed, run `node benchmark.cjs` or pass a viewport size such as `node benchmark.cjs 2560 1440`. The benchmark times browser animation callbacks during orbit changes, full descents and departures. Check the reported GPU and canvas size when comparing runs. At 60 Hz, a frame interval should be about 16.7 ms. The count over 20 ms helps spot stutters that the average FPS can hide.
