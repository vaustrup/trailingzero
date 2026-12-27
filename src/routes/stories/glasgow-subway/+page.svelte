<!--
  The Glasgow Subway story: a map that changes with each card (.step), and two games in between. Its title, opening lines and card
  picture are in meta.ts. README.md says which file does what.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import '@fontsource/overpass/400.css';
  import '@fontsource/overpass/600.css';
  import '@fontsource/overpass/800.css';
  import { at } from '#lib/site/at.ts';
  import Sources, { ref } from '#lib/site/Sources.svelte';
  import './look.css';
  import Hold from './Hold.svelte';
  import { createCrane, opening as firstJob } from './crane.js';
  import { createDrive, opening as firstShift } from './drive.js';
  import { createMap } from './map.js';
  import { meta } from './meta';

  const img = (name: string) => at(`/stories/glasgow-subway/img/${name}.webp`);
  // the opening paragraph, one sentence on each line
  const [then, now] = meta.summary.split(/(?<=\.) /);
  const pad = [['l', 'Move left', '← Left', 'ArrowLeft'], ['d', 'Lower', '↓ Down', 'ArrowDown'], ['u', 'Raise', '↑ Up', 'ArrowUp'], ['r', 'Move right', 'Right →', 'ArrowRight']];
  // The arrow keys work a game while the middle of its picture is on screen.
  const inView = (c: HTMLElement) => { const r = c.getBoundingClientRect(), mid = r.top + r.height / 2; return mid > 0 && mid < innerHeight; };
  // Up and down only do so once the clock is running, so they still scroll the page past the crane.
  const craneKey = (key: string) => inView(shed) && (key === 'l' || key === 'r' || !!lifting?.running());

  // the words around the games; the games write to them
  const drive = $state({ ...firstShift }), lift = $state({ ...firstJob });
  let driving: ReturnType<typeof createDrive> | undefined, lifting: ReturnType<typeof createCrane> | undefined;
  let map: HTMLCanvasElement, cab: HTMLCanvasElement, shed: HTMLCanvasElement, main: HTMLElement;

  onMount(() => {
    driving = createDrive(cab, drive);
    lifting = createCrane(shed, lift);
    const stopMap = createMap(map, main, img('map-1896'));
    return () => { stopMap(); driving?.destroy(); lifting?.destroy(); };
  });
</script>

<svelte:head>
  <title>{meta.title} · trailingzero</title>
  <meta name="description" content={meta.summary}>
</svelte:head>

<div class="subway">
<!-- svelte-ignore a11y_no_interactive_element_to_noninteractive_role (a drawing, nothing to operate) -->
<div class="stage"><canvas bind:this={map} role="img" aria-label="Map of the Glasgow Subway loop that changes as you scroll"></canvas></div>
<main bind:this={main}>
<section class="step"><div class="card hero"><h1>{meta.title}</h1><p>{then}</p><p>{now} Scroll to go for a ride.</p></div></section>
<section class="step"><div class="card"><h2>Not really a circle</h2><p>Under the city, the loop is a lopsided squiggle, about 10.5 km round.</p><p>Two tunnels run side by side, one for each direction, diving beneath the River Clyde twice. They took about five years to build, from 1891 to 1896{@render ref([1])}.</p></div></section>
<section class="step"><div class="card"><h2>Drawn in 1896</h2><p>This is the engineers’ own map, laid over today’s stations. It was printed ten days before the Subway opened{@render ref([2])}, and still fits the modern layout almost perfectly.</p></div></section>
<section class="step"><div class="card"><figure><img loading="lazy" src={img('platform')} width="712" height="496" alt="Two staff in uniform stand on a wooden island platform beside a two-car train under a glass roof"><figcaption>A station in the 1890s.</figcaption></figure><h2>Third in the world</h2><p>London had opened its steam-powered underground railway in 1863{@render ref([3])}. Budapest followed suit in May 1896, using electricity instead{@render ref([4])}.</p><p>In Glasgow, engineers went for an odder solution, with trains being pulled around the track on a rope.</p></div></section>
<section class="step"><div class="card"><figure><img loading="lazy" src={img('drums')} width="731" height="517" alt="Huge spoked iron wheels in an engine house"><figcaption>The wheels that drove the cables, 1898.</figcaption></figure><h2>A rope that never stopped</h2><p>Steam engines on the south side hauled two endless steel cables, one per tunnel, at about 20 km/h all day long.</p><p class="big">57 tons</p><p>was the weight of each one. To move, a driver clamped the train onto the cable. To stop, they let go{@render ref([5])}.</p></div></section>

<section class="play" id="drive"><div><h2>Your turn: drive it</h2><p class="task">{drive.text}</p>
<div class="screen">
<!-- svelte-ignore a11y_no_interactive_element_to_noninteractive_role (operated with the buttons below) -->
<canvas class="cab" bind:this={cab} role="img" aria-label="Side view of a cable-hauled train in a tunnel"></canvas>
<div class="levels"><button type="button" onclick={() => driving?.restart()}>Restart this level</button><button type="button" onclick={() => driving?.skip()}>{drive.skip}</button></div>
</div>
<div class="meters" role="group" aria-label="How it’s going"><span>{drive.job}</span><span>{drive.pax}</span><span>{drive.clock}</span><span class="tz-sr-only">{drive.where}</span></div>
<div class="row"><Hold class="main" key="ArrowRight" ready={() => inView(cab)} on={(held) => driving?.grip(held)}>Hold to grip</Hold><Hold class="brake" key="ArrowLeft" ready={() => inView(cab)} disabled={drive.noBrake} on={(held) => driving?.brake(held)}>{drive.brake}</Hold></div>
<p class="keys">On a keyboard: → to grip{drive.noBrake ? '' : ', ← to brake'}.</p>
<p class="say" aria-live="polite">{drive.say}</p>
<figure><img loading="lazy" src={img('gripper')} width="660" height="436" alt="A heavy iron clamp of levers and jaws closed around a cable"><figcaption>The real thing: a gripper clamped on the cable, 1898.</figcaption></figure></div></section>
<div class="gap"></div>

<section class="step"><div class="card"><h2>Opening night</h2><p>The first train left Govan at 5 am on 14 December 1896. Some 1,400 people rode in the first hour{@render ref([6])}.</p><p>In the afternoon, one of the two circles broke down, and passengers had to walk through the tunnel to the nearest station. Worse came at around 11 pm, when a train waiting for a signal under the Clyde was hit from behind by another one{@render ref([1])}. Four people were hurt. One woman broke her arm, and a boy was knocked unconscious{@render ref([7])}.</p><p>The Subway closed that same day, and stayed closed for about five weeks{@render ref([5])}.</p></div></section>
<section class="step"><div class="card"><h2>Cutting the cable</h2><p>Despite that start, the cable lasted 39 years. The last cable-hauled train ran on 30 November 1935, when electricity finally took over{@render ref([1])}.</p></div></section>
<section class="step"><div class="card"><figure><img loading="lazy" src={img('tunnel')} width="788" height="574" alt="A round iron-ringed tunnel with one track and a cable running down the middle"><figcaption>One of the tunnels, with the cable between the rails, 1898.</figcaption></figure><h2>Round and round she goes</h2><p>At first, one penny got you in for as long as you liked. The company soon found people riding round and round, for the fun of it or just to cheat the company.</p><p>Tickets put an end to that. They were priced by distance: one penny for four stations, two for the whole circle{@render ref([8])}.</p></div></section>
<section class="step"><div class="card"><h2>No way out</h2><p>The tunnels had no junctions and no ramp to the surface. Once a train was down there, it was stuck in the circle.</p><p>To repair a carriage, you had to lift it out. Between Govan and Ibrox, the tunnels ran right under the car shed, the building where carriages were kept and repaired. Through a pit in its floor, a crane hoisted them up from the track, and lowered them back in afterwards{@render ref([8])}.</p><p>The 1896 map marks the spot as the “opening for lowering cars”.</p></div></section>

<section class="play" id="lift"><div><h2>Your turn: work the crane</h2><p class="task">{lift.text}</p>
<div class="screen">
<!-- svelte-ignore a11y_no_interactive_element_to_noninteractive_role (operated with the buttons below) -->
<canvas bind:this={shed} role="img" aria-label="Cutaway of a car shed with a crane above a pit in the tunnel"></canvas>
<div class="levels"><button type="button" onclick={() => lifting?.restart()}>{lift.restart}</button><button type="button" onclick={() => lifting?.skip()}>{lift.skip}</button></div>
</div>
<div class="meters" role="group" aria-label="How it’s going"><span>{lift.job}</span><span>{lift.bumps}</span><span>{lift.clock}</span><span>{lift.best}</span><span class="tz-sr-only">{lift.where}</span></div><p class="goal">{lift.goal}</p>
<div class="row"><div class="pad">{#each pad as [key, label, words, arrow] (key)}<Hold {label} key={arrow} ready={() => craneKey(key)} on={(held) => lifting?.press(key, held)}>{words}</Hold>{/each}</div></div>
<p class="keys">On a keyboard: use the arrow keys.</p>
<p class="say" aria-live="polite">{lift.say}</p>
<p class="note">Your best times are saved in this browser and aren’t sent anywhere. <a href={at('/privacy/')}>Privacy</a></p>
<figure><img loading="lazy" src={img('car')} width="697" height="469" alt="A long carriage with a rounded end standing in a shed, with a man beside it"><figcaption>One of the original carriages, 1898. Each weighed 9 tons and was just over 12 metres long.</figcaption></figure></div></section>
<div class="gap"></div>

<section class="step"><div class="card"><figure><img loading="lazy" src={img('orange')} width="635" height="475" alt="A small bright orange train arrives at a curved yellow platform"><figcaption>West Street, 2004. Photo: Finlay McWalter, CC BY-SA 3.0.</figcaption></figure><h2>Eighty years by crane</h2><p>That was how it worked until 1977, when cracks in the roof at Govan forced the Subway to close early for a rebuild.</p><p>Three years later, in 1980, it reopened with a proper ramp and bright orange trains, and has been fondly referred to as the Clockwork Orange ever since{@render ref([1])}.</p></div></section>
<section class="step"><div class="card"><h2>The lines that never came</h2><p>Glasgow kept growing for decades, yet the circle did not{@render ref([9])}. For seventy years, planners kept proposing new lines{@render ref([1])}.</p><p>Keep scrolling to watch each plan arrive.</p></div></section>
<section class="step plan"><div class="card"><p class="year">1937</p><h2>North and south</h2><p>Glasgow Corporation wanted lines to Robroyston in the north and King’s Park in the south.</p><p class="tally">Plans so far: 1. Lines built: 0.</p></div></section>
<section class="step plan"><div class="card"><p class="year">1944</p><h2>A twin for the east</h2><p>A second circle through Blochairn, Carntyne and Dalmarnock, joined to the first in the city centre.</p><p class="tally">Plans so far: 2. Lines built: 0.</p></div></section>
<section class="step plan"><div class="card"><p class="year">1948</p><h2>Reach for the edges</h2><p>A city report found the Subway too narrow and twisty to extend. It proposed separate electric railways instead, reaching as far as Paisley and Duntocher.</p><p class="tally">Plans so far: 3. Lines built: 0.</p></div></section>
<section class="step plan"><div class="card"><p class="year">1954</p><h2>Out to the new estates</h2><p>A new report wanted to extend the Subway after all, to Drumchapel in the north-west and Castlemilk in the south.</p><p class="tally">Plans so far: 4. Lines built: 0.</p></div></section>
<section class="step plan"><div class="card"><p class="year">1988</p><h2>To the airport</h2><p>Lines to Glasgow Airport and Summerston, plus a small loop through High Street and Gorbals Cross.</p><p class="tally">Plans so far: 5. Lines built: 0.</p></div></section>
<section class="step plan"><div class="card"><p class="year">2007</p><h2>The East End Circle</h2><p>Seven new stations, from St Mungo’s round to Gorbals. Plus lines to Maryhill and Cathcart.</p><p class="tally">Plans so far: 6. Lines built: 0.</p></div></section>
<section class="step"><div class="card"><h2>This time, for certain…</h2><p>The 2007 plan felt different. Glasgow had won the 2014 Commonwealth Games, and a second circle would serve the East End venues.</p><p>The Subway’s chairman promised it for 2014. “I am being unequivocal about that,” he said{@render ref([10])}.</p></div></section>
<section class="step"><div class="card"><h2>…or not?</h2><p>The Games happened, yet the East End Circle did not. It would have cost billions{@render ref([10])}.</p><p>Glasgow settled for modernising the loop it already had. Even that took a while, with the new trains starting to run only in December 2023.</p></div></section>
<!-- no card on this one: the map shows all the plans together -->
<section class="step"><div role="img" aria-label="Map of all the unbuilt plans together"></div></section>
<section class="step"><div class="card"><h2>Ups and downs</h2><p>In 1896, a ticket cost one penny. In 2026, a single cost £1.80{@render ref([11])}.</p><p>During that time, ridership increased from around 14 million passengers per year in 1899/1900 to 37 million in the city’s heyday in 1949/50{@render ref([12])}. Afterwards, numbers declined in lockstep with the city’s economy, with many people leaving as shipyards closed{@render ref([13])}, until the Subway itself closed in 1977.</p><p class="tz-sr-only">A chart of passengers per year replaces the map: about 14 million in 1899/1900, 11 million in 1919/20, a peak of 37 million in 1949/50, 23 million in 1969/70, 16.5 million a year later and about 10 million in 1976/77. The Subway was closed from 1977 to 1980. It carried 10 million in 1980/81 and mostly between 11 and 15 million a year since then, except in the pandemic, when it fell to 2.5 million.</p><p>Since the renovation and reopening in 1980, ridership has been fairly consistent at around 13 million passengers per year{@render ref([14])}.</p></div></section>
<section class="step"><div class="card"><figure><img loading="lazy" src={img('new')} width="900" height="599" alt="A white and orange driverless-ready train at the same curved yellow platform"><figcaption>West Street again, 2024. Photo: Foulger Rail Photos, CC BY-SA 2.0.</figcaption></figure><h2>Still going round</h2><p>The Subway turned 130 on 14 December 2026. Next, it’s preparing to run its trains without drivers{@render ref([15])}. It will be a very modern railway. And it will still go in a circle.</p></div></section>

<Sources wide>
  <li id="src-1"><a href="https://en.wikipedia.org/wiki/Glasgow_Subway">Glasgow Subway</a>, Wikipedia.</li>
  <li id="src-2"><a href="https://cable-car-guy.com/html/cceng_gds.html">The Glasgow District Subway</a>, The Engineer, 4 December 1896, at The Cable Car Home Page.</li>
  <li id="src-3"><a href="https://en.wikipedia.org/wiki/Metropolitan_Railway">Metropolitan Railway</a>, Wikipedia.</li>
  <li id="src-4"><a href="https://en.wikipedia.org/wiki/Budapest_Metro">Budapest Metro</a>, Wikipedia.</li>
  <li id="src-5"><a href="https://www.railwaywondersoftheworld.com/scottish-district.html">A Scottish District Subway</a>, Railway Wonders of the World.</li>
  <li id="src-6"><a href="https://www.spt.co.uk/130/">Celebrating 130 years of Subway</a>, SPT, which runs the Subway, 2026.</li>
  <li id="src-7"><a href="https://history.scot/glasgow-subway-runs-its-first-services/">Glasgow Subway runs its first services</a>, On this day in Scotland. It quotes the Glasgow Herald and Falkirk Herald of December 1896.</li>
  <li id="src-8"><a href="https://www.cable-car-guy.com/html/ccgds.html">The Glasgow District Subway</a>, Cassier’s Magazine, October 1898, at The Cable Car Home Page.</li>
  <li id="src-9"><a href="https://www.understandingglasgow.com/glasgow-indicators/population/population-estimates/glasgow-trends">Population estimates: Glasgow trends</a>, Understanding Glasgow, 2025.</li>
  <li id="src-10"><a href="https://www.citymonitor.ai/analysis/what-would-extended-glasgow-subway-look-4001/">What would an extended Glasgow Subway look like?</a>, CityMonitor, 2018.</li>
  <li id="src-11"><a href="https://www.spt.co.uk/about-us/news/subway-fares-revised-for-2026/">Subway fares revised for 2026</a>, SPT.</li>
  <li id="src-12">Passengers up to 1977: Colin Pooley and Jean Turnbull, <a href="https://eprints.lancs.ac.uk/id/eprint/337/">Commuting, transport and urban form: Manchester and Glasgow in the mid-twentieth century</a> (table 6), Urban History, 2000, and <a href="https://www.trl.co.uk/uploads/trl/documents/SR800.pdf">The Glasgow Rail Impact Study: summary report</a> (figure 7), Transport and Road Research Laboratory, 1983.</li>
  <li id="src-13"><a href="https://scottishtrains.zenfolio.com/the-glasgow-subway">The Glasgow Subway: A History</a>, Scottish Trains.</li>
  <li id="src-14">Passengers since 1980: <a href="https://www.gov.uk/government/statistical-data-sets/tsgb01-modal-comparisons">table TSGB0102</a> and <a href="https://www.gov.uk/government/statistical-data-sets/light-rail-and-tram-statistics-lrt">table LRT9902</a>, Department for Transport, and <a href="https://www.transport.gov.scot/publication/scottish-transport-statistics-2025/">Scottish Transport Statistics 2025</a> (table 7.17), Transport Scotland, 2026.</li>
  <li id="src-15"><a href="https://www.scottishnews.com/articles/glasgow-subway-to-close-for-three-sundays-as-city-prepares-for-driverless-trains">Glasgow Subway to close for three Sundays as city prepares for driverless trains</a>, ScottishNews, 2026.</li>
{#snippet more()}<h3>Maps and pictures</h3>
<ul>
  <li>Today’s map: stations and river from <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, © OpenStreetMap contributors, ODbL.</li>
  <li>Map of 1896: <a href="https://cable-car-guy.com/html/cceng_gds.html">The Engineer</a>, 4 December 1896.</li>
  <li>Photos from the 1890s: Maclure, Macdonald & Co., in <a href="https://www.cable-car-guy.com/html/ccgds.html">Cassier’s Magazine</a>, October 1898.</li>
  <li>West Street, 2004: <a href="https://commons.wikimedia.org/wiki/File:Glasgow_Underground.jpg">Finlay McWalter</a>, Wikimedia Commons, <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>, resized.</li>
  <li>West Street, 2024: <a href="https://commons.wikimedia.org/wiki/File:Glasgow_Subway_Stadler_unit_at_West_Street_160624_(53794657782).jpg">Foulger Rail Photos</a>, Wikimedia Commons, <a href="https://creativecommons.org/licenses/by-sa/2.0/">CC BY-SA 2.0</a>, resized.</li>
</ul>{/snippet}
</Sources>
</main>
</div>
