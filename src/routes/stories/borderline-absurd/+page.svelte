<!--
  Ten exclaves: a scroll story on the zoom map (src/lib/zoom-map/). The cards are here, one per stop in map.ts;
  the story's own colours are in look.css. How it all fits together: README.md next to this file.
-->
<script lang="ts">
  import { at } from '#lib/site/at.ts';
  import '@fontsource/overpass/400.css';
  import '@fontsource/overpass/600.css';
  import '@fontsource/overpass/800.css';
  import ZoomMap from '#lib/zoom-map/ZoomMap.svelte';
  import './look.css';
  import Share from '#lib/site/Share.svelte';
  import Sources, { ref } from '#lib/site/Sources.svelte';
  import { map } from './map';
  import { meta } from './meta';

  const data = [at('/data/borders/world.json'), at('/stories/borderline-absurd/borders.json'), at('/stories/borderline-absurd/borders-close.json')];
  let failed = $state(false); // some of the borders couldn't be loaded
</script>

<svelte:head>
  <title>{meta.title}: the world’s strangest exclaves · trailingzero</title>
  <meta name="description" content={meta.summary}>
</svelte:head>

<ZoomMap {map} {data} bind:failed class="exclaves">
<section class="step" id="top"><div class="card intro">
  <!-- title and opener come from meta.ts, so the story's card shows exactly the same -->
  <h1>{meta.title}</h1>
  <p>{meta.summary}</p>
  {#if failed}<p role="status">Part of the map couldn’t load. Reload the page to try again.</p>{/if}
  <div class="tz-story-share"><Share title={meta.title} icon heading="Link to this story" /></div>
</div></section>

<section class="step far" id="point-roberts"><div class="card"><h2>A line drawn from far away</h2>
<p>In 1846, what is now western Canada was still claimed by Britain. The United States and Britain agreed to run the border between them along the 49th parallel, all the way to the sea{@render ref([1])}.</p>
<p>This worked fine for most of the line. But at the western edge of the mainland, just south of today’s Vancouver, a small peninsula reaches about 3 km across it{@render ref([2])}.</p></div></section>
<section class="step"><div class="card"><h2>Point Roberts, USA</h2><p>The tip of the peninsula lies south of the line, so it belongs to the United States. The rest is Canadian.</p>
<p class="big">1,191</p><p>people lived in this American tip at the 2020 census. It covers about 12.6 km², and its only land connection is to Canada{@render ref([2])}.</p></div></section>
<section class="step"><div class="card"><h2>Four borders a day</h2><p>The local school covers only the youngest children. Older pupils can ride a bus to Blaine, Washington, about 40 km away through Canada{@render ref([2])}.</p>
<p>There and back, that is <b>four border crossings per day</b>.</p></div></section>
<section class="step"><div class="card"><h2>Border shutdown</h2><p>When Covid shut the border to most travellers in 2020, Blaine’s schools moved lessons online{@render ref([3])}.</p>
<p>For a year, a free emergency ferry linked Point Roberts directly to the rest of Washington{@render ref([4, 5])}.</p></div></section>

<section class="step far" id="martin-garcia"><div class="card"><h2>An island on the wrong side</h2><p>Follow the Americas south to the Río de la Plata, the wide brown river between Argentina and Uruguay.</p><p>For a long time, there was no agreed border in the river. In 1973, a treaty finally drew one{@render ref([6])}.</p><p>The island of Martín García lies on Uruguay’s side of that line, close to its coast, but Argentina had held it since the 1800s{@render ref([7])}.</p></div></section>
<section class="step"><div class="card"><h2>Martín García, Argentina</h2><p>The treaty left the island with Argentina, but all the water around it is Uruguayan. It also says the island must be a nature reserve{@render ref([6])}.</p>
<p><b>Fewer than 200 people</b> live here{@render ref([8])}.</p></div></section>
<section class="step"><div class="card"><h2>The sandbank that joined two countries</h2><p>In the 1960s, a sandbank rose just to the north. It was in Uruguayan water, so it was Uruguayan{@render ref([6, 9])}.</p><p>It kept growing, and by the 1980s it had joined the island. Now two countries that only ever met on water share a border on land{@render ref([9])}.</p></div></section>

<section class="step far" id="likoma"><div class="card"><h2>Borders drawn on a lake</h2><p>Cross the Atlantic to Lake Malawi. Malawi has the western side here, and Mozambique has the east.</p><p>The muted shades are water. The dot marks two islands on Mozambique’s side that aren’t Mozambican.</p></div></section>
<section class="step"><div class="card"><h2>Likoma and Chizumulu, Malawi</h2><p>British missionaries settled here in the 1880s. Because of them, Britain kept the islands when it split the lake with Portugal in 1954{@render ref([10, 11])}. Today they are part of Malawi.</p><p>Each one sits in its own small ring of Malawian water, while Mozambique has the lake all around them{@render ref([11])}.</p></div></section>
<section class="step"><div class="card"><h2>A very big church</h2><p>In 1911, the missionaries finished a stone cathedral on Likoma. It is one of the largest churches in Africa, on an island of just 18 km²{@render ref([11, 12])}.</p><p>Today the island has its own Anglican bishop, and the church runs a hospital here{@render ref([12, 13])}.</p>
<p>Around <b>15,000 people</b> live on the two islands{@render ref([14])}.</p></div></section>

<section class="step far" id="penon"><div class="card"><h2>Spain, but in Africa</h2><p>Spain holds several small places on the coast of North Africa. The oddest is a rock called Peñón de Vélez de la Gomera.</p><p>Spanish since 1564, it is also claimed by Morocco{@render ref([15])}.</p></div></section>
<section class="step"><div class="card"><h2>A rock Spain wasn’t sure about</h2><p>For centuries, a narrow channel kept the rock apart from the mainland.</p><p>Spain wasn’t always sure it wanted to keep it. In the 1700s and 1800s, officials debated giving up its rocks on this coast, and even seriously considered blowing them up{@render ref([16])}.</p></div></section>
<section class="step"><div class="card"><h2>Then came the sand</h2><p>In the 1930s, a huge storm filled the channel with sand, and it never left{@render ref([15])}.</p>
<p class="big">85 m</p><p>That’s the whole border, often called the shortest in the world. Only a few Spanish soldiers live behind it{@render ref([17])}. The way in from Morocco is closed, so their supplies come by helicopter or ship{@render ref([18])}.</p></div></section>

<section class="step far" id="llivia"><div class="card"><h2>Lost in the wording</h2><p>In 1659, a peace treaty moved the border between France and Spain into the Pyrenees. Spain agreed to hand over 33 villages{@render ref([19])}.</p>
<p>Llívia sat right among them. But Spain argued that Llívia was not a village. It was a town.</p></div></section>
<section class="step"><div class="card"><h2>Llívia, Spain</h2><p>The argument worked. Every village around it became French, and Llívia is Spanish to this day{@render ref([20])}.</p>
<p class="big">1,562</p><p>people live here (2025), at the end of a short “neutral road” through France{@render ref([20])}.</p></div></section>

<section class="step far" id="vennbahn"><div class="card"><h2>A country as wide as a railway</h2><p>After the First World War, the Vennbahn railway was given to Belgium, tracks and all{@render ref([21])}. Trouble was, parts of it ran through Germany.</p></div></section>
<section class="step"><div class="card"><h2>Five bits of Germany</h2><p>Wherever the Belgian line passed, German land on its western side was cut off. Five pieces are still stranded today{@render ref([21])}.</p><p>From up here, you can’t even see what separates them.</p></div></section>
<section class="step"><div class="card"><h2>There it is</h2><p>This thin yellow ribbon is Belgium, with Germany on both sides.</p><p>The trains are gone, and the old line is now a 125 km cycle path{@render ref([21])}. On this stretch, you cycle through Belgium with Germany to your left and right.</p></div></section>
<section class="step"><div class="card"><h2>One house, one garden</h2><p>The smallest piece of Germany cut off by the railway is Rückschlag, a single home and its garden, about 1.6 hectares in total{@render ref([21])}. The rest of Germany starts just across the old railway.</p></div></section>

<section class="step far" id="sokh"><div class="card"><h2>One valley, three countries</h2><p>Uzbekistan, Kyrgyzstan and Tajikistan meet in the Fergana Valley. Their borders were drawn when all three were parts of one country, the Soviet Union. Back then, they hardly mattered in everyday life{@render ref([22])}.</p><p>In 1991, the Soviet Union fell apart. The lines on the map now ran between independent countries{@render ref([22])}.</p></div></section>
<section class="step"><div class="card"><h2>Sokh, Uzbekistan</h2><p>Sokh belongs to Uzbekistan, with Kyrgyzstan all around it. But hardly anyone here is Uzbek or Kyrgyz.</p>
<p class="big">99%</p><p>of its roughly 80,000 people are Tajik, and Tajikistan is another country again{@render ref([23])}.</p></div></section>
<section class="step"><div class="card"><h2>The long way round</h2><p>For years, the short road to the rest of Uzbekistan was blocked, and the detour was 80 km long. It finally reopened in 2021{@render ref([24])}.</p></div></section>
<section class="step"><div class="card"><h2>Sokh is not alone</h2><p>There used to be eight exclaves in and around this valley. Since 2024, four of them have been handed over to the country around them.</p><p>Four are left: Sokh and Shohimardon belong to Uzbekistan, Vorukh and Sarvak to Tajikistan{@render ref([25])}.</p></div></section>

<section class="step far" id="nahwa"><div class="card"><h2>One level deeper</h2><p>So far, each piece has had one country around it. In the mountains of the United Arab Emirates, things are more complicated.</p></div></section>
<section class="step"><div class="card"><h2>Madha, Oman</h2><p>Around 1940, the story goes, local village elders were asked which ruler they wanted. Their neighbours chose sheikhs whose lands are now in the Emirates.</p><p>The people of Madha chose Oman{@render ref([26])}. They reportedly trusted its sultan most to protect their water from the neighbours{@render ref([27])}.</p></div></section>
<section class="step"><div class="card"><h2>Nahwa, back in the Emirates</h2><p>One village inside Madha disagreed, and stayed loyal to Sharjah. So Nahwa is in the Emirates, inside Oman, inside the Emirates{@render ref([28])}.</p><p>There’s no border post on the way in or out{@render ref([26])}.</p></div></section>

<section class="step far" id="baarle"><div class="card"><h2>A town in pieces</h2><p>Just inside the southern border of the Netherlands sits a town that is also in Belgium. Its map goes back to medieval land deals that have never been tidied up{@render ref([29])}.</p></div></section>
<section class="step"><div class="card"><h2>Baarle, Belgium and the Netherlands</h2><p class="big">22</p><p>separate pieces of Belgium lie scattered across Dutch land. Some are farm fields. One is most of a town centre{@render ref([29])}.</p></div></section>
<section class="step"><div class="card"><h2>Holes in the holes</h2><p>Six pockets of the Netherlands sit within this one piece of Belgium, and a seventh is in the piece next door{@render ref([29])}.</p><p>You can leave the Netherlands, enter Belgium, and walk into the Netherlands again.</p></div></section>
<section class="step"><div class="card">
<h2>Which country is your door in?</h2><p>Where the border cuts through a house, the front door decides its country{@render ref([30])}. In this quarter-hectare scrap of Belgium, it cuts through the door itself.</p><p>So the house has two numbers: 2 in Belgium, 19 in the Netherlands{@render ref([29, 30])}.</p></div></section>

<section class="step far" id="dahala"><div class="card"><h2>The deepest one of all</h2><p>Until 2015, 162 scraps of India and Bangladesh lay stranded inside the other country, along the north of their border.</p><p>They probably go back to 1713, when a peace treaty between the Mughal Empire and the kingdom of Koch Bihar left each with land inside the other. After British India was split up in 1947, one side’s land ended up in India and the other’s in what is now Bangladesh{@render ref([31])}.</p><p>In one spot, there was a scrap inside a scrap inside a scrap. To get to it, we start in <b>Bangladesh</b>.</p></div></section>
<section class="step"><div class="card"><h2>Cross into India</h2><p>This long pink island was Indian land, surrounded by Bangladesh. That makes it an enclave.</p></div></section>
<section class="step"><div class="card"><h2>Cross into Bangladesh</h2><p>Inside it sat a patch of Bangladesh. An enclave within an enclave: rare, but Nahwa and Baarle have those too.</p></div></section>
<section class="step"><div class="card"><h2>And into India again</h2><p>Dahala Khagrabari was the only third-order enclave in the world. It was a single field of about 7,000 m², roughly a football pitch{@render ref([32])}.</p><p>Its owner was a Bangladeshi farmer who lived in the patch around it{@render ref([32])}.</p></div></section>
<section class="step"><div class="card"><h2>Then the lines vanished</h2><p>On 1 August 2015, the two countries swapped their enclaves. Some 50,000 people became part of the country that had always surrounded them{@render ref([31])}.</p></div></section>

<!-- no card here: the map zooms back out before the sources -->
<section class="step far"><div></div></section>

{#snippet after()}
<Sources wide>
  <li id="src-1"><a href="https://en.wikipedia.org/wiki/Oregon_Treaty">Oregon Treaty</a>, Wikipedia.</li>
  <li id="src-2"><a href="https://en.wikipedia.org/wiki/Point_Roberts,_Washington">Point Roberts, Washington</a>, Wikipedia.</li>
  <li id="src-3"><a href="https://www.thenorthernlight.com/stories/blaine-school-board-votes-4-1-for-virtual-start,11222">Blaine school board votes 4-1 for virtual start</a>, The Northern Light, 2020.</li>
  <li id="src-4"><a href="https://www.whatcomtalk.com/2020/08/20/port-of-bellingham-and-whatcom-transportation-authority-begin-temporary-emergency-transportation-service-from-point-roberts">Port of Bellingham and Whatcom Transportation Authority begin temporary emergency transportation service from Point Roberts</a>, WhatcomTalk, 2020.</li>
  <li id="src-5"><a href="https://portofbellingham.com/CivicAlerts.aspx?AID=343">End of the emergency ferry service to Point Roberts</a>, Port of Bellingham, 2021.</li>
  <li id="src-6"><a href="https://www.un.org/Depts/los/LEGISLATIONANDTREATIES/PDFFILES/TREATIES/URY-ARG1973MB.PDF">Treaty between Uruguay and Argentina concerning the Río de la Plata</a>, 1973, articles 41, 44 and 45, United Nations (PDF).</li>
  <li id="src-7"><a href="https://en.wikipedia.org/wiki/Mart%C3%ADn_Garc%C3%ADa_Island">Martín García Island</a>, Wikipedia.</li>
  <li id="src-8"><a href="https://citypopulation.de/en/argentina/buenosaires/la_plata/06441060__isla_mart%C3%ADn_garc%C3%ADa/">Isla Martín García</a>, City Population (2022 census).</li>
  <li id="src-9"><a href="https://en.wikipedia.org/wiki/Timoteo_Dom%C3%ADnguez_Island">Timoteo Domínguez Island</a>, Wikipedia.</li>
  <li id="src-10"><a href="https://en.wikipedia.org/wiki/Lake_Malawi">Lake Malawi</a>, Wikipedia.</li>
  <li id="src-11"><a href="https://en.wikipedia.org/wiki/Likoma_Island">Likoma Island</a>, Wikipedia.</li>
  <li id="src-12"><a href="https://en.wikipedia.org/wiki/St_Peter%27s_Cathedral,_Likoma">St Peter’s Cathedral, Likoma</a>, Wikipedia.</li>
  <li id="src-13"><a href="https://www.uspg.org.uk/malawi">Malawi</a>, USPG, the Anglican mission agency.</li>
  <li id="src-14"><a href="https://citypopulation.de/en/malawi/sub/admin/MW106__likoma/">Likoma district</a>, City Population (2018 census).</li>
  <li id="src-15"><a href="https://en.wikipedia.org/wiki/Pe%C3%B1%C3%B3n_de_V%C3%A9lez_de_la_Gomera">Peñón de Vélez de la Gomera</a>, Wikipedia.</li>
  <li id="src-16"><a href="https://dialnet.unirioja.es/descarga/articulo/9410649.pdf">Introducción a la historia de los peñones de Vélez de la Gomera y de Alhucemas</a>, Fernando Saruel Hernández, <i>Isla de Arriarán</i> (PDF, in Spanish).</li>
  <li id="src-17"><a href="https://www.lamoncloa.gob.es/serviciosdeprensa/notasprensa/defensa/Paginas/2024/190824-robles-velez-alhucemas.aspx">Margarita Robles visita los peñones de Vélez y Alhucemas</a>, Spanish government, 2024 (in Spanish).</li>
  <li id="src-18"><a href="https://www.outono.net/elentir/?p=58688">The ship and the helicopter that provide support to a Spanish rock in North Africa</a>, Contando Estrelas.</li>
  <li id="src-19"><a href="https://amp.cnn.com/cnn/travel/article/llivia-spain-france">Llivia: The Spanish town stranded in France</a>, CNN, 2020.</li>
  <li id="src-20"><a href="https://en.wikipedia.org/wiki/Ll%C3%ADvia">Llívia</a>, Wikipedia.</li>
  <li id="src-21"><a href="https://en.wikipedia.org/wiki/Vennbahn">Vennbahn</a>, Wikipedia.</li>
  <li id="src-22"><a href="https://en.wikipedia.org/wiki/Fergana_Valley">Fergana Valley</a>, Wikipedia.</li>
  <li id="src-23"><a href="https://en.wikipedia.org/wiki/Sokh_District">Sokh District</a>, Wikipedia.</li>
  <li id="src-24"><a href="https://www.cacianalyst.org/publications/analytical-articles/item/13669-the-sokh-enclave-a-breakthrough-in-central-asian-cooperation.html">The Sokh Enclave: A Breakthrough in Central Asian Cooperation</a>, Farkhod Tolipov, CACI Analyst, 2021.</li>
  <li id="src-25"><a href="https://central-asia.guide/central-asia-guide/ferghana-valley-enclaves/">Fergana Valley enclaves</a>, Central Asia Guide, 2026.</li>
  <li id="src-26"><a href="https://en.wikipedia.org/wiki/Madha">Madha</a>, Wikipedia.</li>
  <li id="src-27"><a href="https://www.thenationalnews.com/lifestyle/madha-village-s-pledge-of-allegiance-changed-the-map-forever-1.353384/">Madha village’s pledge of allegiance changed the map forever</a>, The National, 2012.</li>
  <li id="src-28"><a href="https://en.wikipedia.org/wiki/Nahwa">Nahwa</a>, Wikipedia.</li>
  <li id="src-29"><a href="https://en.wikipedia.org/wiki/Baarle-Hertog">Baarle-Hertog</a>, Wikipedia.</li>
  <li id="src-30"><a href="https://www.brusselstimes.com/1987760/hidden-belgium-the-house-with-a-border-running-through-the-front-door">Hidden Belgium: The house with a border running through the front door</a>, The Brussels Times, 2026.</li>
  <li id="src-31"><a href="https://en.wikipedia.org/wiki/India%E2%80%93Bangladesh_enclaves">India–Bangladesh enclaves</a>, Wikipedia.</li>
  <li id="src-32"><a href="https://en.wikipedia.org/wiki/Dahala_Khagrabari">Dahala Khagrabari</a>, Wikipedia.</li>
{#snippet more()}
<!-- the licences ask for this line, so it has to stay visible -->
<p class="credit">Map: © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, Natural Earth. Dahala Khagrabari: simplified from a <a href="https://commons.wikimedia.org/wiki/File:Dahala_Khagrabari_English.png">map</a> by nittyG, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p>
{/snippet}
</Sources>
{/snippet}
</ZoomMap>
