<!--
  London to Sydney, 1937: a scrollytelling story with the globe pinned beside the text (src/lib/flights/scrolly.js).
  The 1940s look (paper and ink, vintage globe) is the default; add ?globe=modern to the address for the standard one.
  Styles: src/lib/flights/kangaroo-post.css. Data and pictures: static/stories/kangaroo-route-1937/.
-->
<script lang="ts">
  import { at } from '#lib/site/at.ts';
  import { onMount } from 'svelte';
  import '#lib/flights/kangaroo-post.css';
  import { meta } from './meta';
  import Share from '#lib/site/Share.svelte';

  const DIR = at('/stories/kangaroo-route-1937');
  const DATA = at('/data/flights');

  let failed = $state(false); // the globe couldn't be loaded: a note takes its place
  onMount(() => { startGlobe().catch((e) => { console.error('globe:', e); failed = true; }); });

  async function startGlobe() {
    const [topojson, { loadAirports, normalizeJourney }, scrolly] = await Promise.all([
      import('#lib/flights/vendor/topojson.js'), import('#lib/flights/flights.js'), import('#lib/flights/scrolly.js')
    ]);
    const get = (url: string) => fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.json(); });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const world = (topo: any) => ({
      land: topojson.merge(topo, topo.objects.countries.geometries),
      borders: topojson.mesh(topo, topo.objects.countries, (a: unknown, b: unknown) => a !== b)
    });
    const [journey, w110] = await Promise.all([
      get(`${DIR}/journey-with-2027.json`).then(normalizeJourney),
      get(`${DATA}/countries-110m.json`)
    ]);
    // Every stop in this journey has its own name and position; the big airport list is only for stops given by code.
    const byCode = (ep: string | { lat?: number }) => typeof ep === 'string' || ep.lat == null;
    const airports = journey.flights.some((f: { from: string; to: string }) => byCode(f.from) || byCode(f.to))
      ? await get(`${DATA}/airports.json`).then(loadAirports) : {};
    // scrolly.js is plain JS; its option types are only guessed from the defaults
    const setupScrolly = scrolly.setupScrolly as (section: HTMLElement | null, options: object) => void;
    setupScrolly(document.getElementById('scrolly'), {
      journey, airports,
      worlds: { coarse: world(w110), detailed: get(`${DATA}/countries-50m.json`).then(world) },
      // On wide screens the globe runs on under the text; it is centred in the left part.
      focus: scrolly.globeColumn,
      themes: document.documentElement.classList.contains('vintage')
        ? { light: 'vintage', dark: 'vintage-dark' } : { light: 'light', dark: 'dark' }
    });
  }
</script>

<svelte:head>
  <title>{meta.title}: London to Sydney in 1937 · trailingzero</title>
  <meta name="description" content={meta.summary}>
  <!-- the 1940s look, set before first paint -->
  {@html `<script>if (new URLSearchParams(location.search).get("globe") !== "modern") document.documentElement.classList.add("vintage");<\/script>`}
</svelte:head>

<main>
<article class="kangaroo">
  <header class="prose">
    <!-- title and opener come from meta.ts, so the story's card shows exactly the same -->
    <h1>{meta.title}</h1>
    <p class="lede">{meta.summary}</p>
    <!-- the site's share button and panel (Share.svelte) -->
    <div class="tz-story-share"><Share title={meta.title} icon heading="Link to this story" /></div>
  </header>

  <section class="scrolly" id="scrolly">
    <!-- svelte-ignore a11y_no_interactive_element_to_noninteractive_role (a drawing, nothing to operate) -->
    <canvas class="scrolly-globe" hidden={failed} role="img" aria-label="Globe showing the 1937 route from London to Sydney"></canvas>
    {#if failed}
      <div class="scrolly-failed" role="status">
        <p>The globe couldn't be loaded. You can still read the story, or try again.</p>
        <button type="button" onclick={() => location.reload()}>Try again</button>
      </div>
    {/if}
    <div class="scrolly-text">

      <!-- Draft text: rewrite in your own words. -->
      <div class="scrolly-step" data-flight="start">
        <p>As amazing as modern air travel is, I'll be the first to admit that I get grumpy on long-haul flights.
          Limited legroom, uncomfortable seats, bland food and a night without proper sleep do not bring out the best
          in me. In those moments, I try to remind myself how unbelievable it is to board a plane in the evening and
          wake up on another continent the next morning, having had dinner served to me while watching a movie at 40,000 feet somewhere over the ocean.</p>
        <p>Less than a century ago, that would have sounded like science fiction to travellers. Take the route from London to
          Sydney, for example. In 1937, this trip took almost two weeks, hopping across Europe, Africa, Asia and Australia.
          All those hops later earned it a fitting name: the Kangaroo Route<sup class="ref"><a href="#src-1">[1]</a></sup>.</p>
        <figure>
          <a href={at('/stories/kangaroo-route-1937/img/map-1935.jpg')}><img src={at('/stories/kangaroo-route-1937/img/map-1935.webp')} width="1200" height="915" alt="Hand-drawn map of Imperial Airways' main routes: from London across Europe, the Middle East and India to Singapore and Brisbane, and from Cairo down Africa to Cape Town" /></a>
          <figcaption>"The main routes of Imperial Airways and companies in association", from the April 1935
            timetable, when the service to Australia began. Imperial Airways, via timetableimages.com.</figcaption>
        </figure>
        <p>The alternative to flying was the ship. Two British shipping lines, Orient Line and P&amp;O, ran mail liners to Australia, with many stops on the way. Orient Line's ships, for example, sailed from London via Gibraltar, Toulon,
          Naples, Port Said, the Suez Canal, Aden and Colombo, then across the Indian Ocean to Fremantle, Adelaide,
          Melbourne and Sydney<sup class="ref"><a href="#src-2">[2]</a></sup>. Even the fastest voyages took more than five weeks, with one of P&amp;O's most modern ships,
          the <i>Strathnaver</i>, setting the record of 38 days to Melbourne in 1936<sup class="ref"><a href="#src-3">[3]</a></sup>.</p>
        <figure>
          <img src={at('/stories/kangaroo-route-1937/img/strathnaver-deck.webp')} width="1200" height="853" alt="Covered promenade deck of an ocean liner, with two passengers in deckchairs on the left and a man standing at the railing" loading="lazy" />
          <figcaption>The promenade deck of the P&amp;O liner <i>Strathnaver</i>, 1934. Photographer unknown, via Wikimedia Commons.</figcaption>
        </figure>
        <p>Passengers dreaded the rough seas of the Bay of Biscay and the
          heat of the Red Sea<sup class="ref"><a href="#src-4">[4]</a></sup>. In between, they fought the
          boredom of weeks at sea with deck tennis, cricket and races<sup class="ref"><a href="#src-5">[5]</a></sup>. And even after
          reaching Australia at Fremantle, those bound for Melbourne and Sydney still had to cross the Great
          Australian Bight, where the Southern Ocean swell made many of them seasick all over again.
          </p>
      </div>

      <div class="scrolly-step" data-flight="1">
        <h2>Day 1: London to Southampton</h2>
        <!-- Draft text: rewrite in your own words. -->
        <p>Passengers checked in not at an airport but at Imperial Airways' Airways House, next to Victoria Station, a formality said to take about ten minutes<sup class="ref"><a href="#src-6">[6]</a></sup>. In the mid-1930s that meant stepping on
          the scales together with your luggage, as every pound went on the aircraft's load sheet<sup class="ref"><a href="#src-7">[7]</a></sup>.</p>
        <p>From London, passengers took the train to Southampton, where Imperial had only just moved its long-distance flying boats.
          Its base at Hythe, a village on the far side of
          Southampton Water, opened in March 1937 in sheds built for the Admiralty in the
          First World War. Passengers were handled at a makeshift terminal in the docks, next to
          the ocean liners the flying boats were competing with<sup class="ref"><a href="#src-8">[8]</a></sup>.</p>
      </div>

      <div class="scrolly-step" data-flight="2" data-to="3">
        <h2>Day 2: Southampton to Marseilles</h2>
        <figure>
          <img src={at('/stories/kangaroo-route-1937/img/clio-lake.webp')} width="1200" height="842" alt="A large flying boat, registration G-AETY, moored on a calm lake with a snow-capped mountain behind; a fuel boat alongside" loading="lazy" />
          <figcaption>Imperial Airways' Empire flying boat <i>Clio</i> (G-AETY) refuelling from a Shell boat on the Sea of Galilee,
            with Mount Hermon behind, 1930s. Matson Collection, Library of Congress.</figcaption>
        </figure>
        <p>From 1937 Imperial Airways flew its new Short Empire flying boats from Hythe.
          They were four-engined monoplanes with a hull like a boat's. With a cruising speed of about
          265 km/h, they were the fastest aircraft on the whole route<sup class="ref"><a href="#src-9">[9]</a></sup>.
          They needed water, not runways, to land and take off, so the route followed rivers, lakes and harbours.</p>
        <!-- Draft text: rewrite in your own words. -->
        <p>The first stop was in the middle of France, on the river Saône at Mâcon. Imperial Airways had first
          planned it 60 km upriver at Chalon-sur-Saône, but Victor Burtin, the three-star chef of Mâcon's
          Hôtel d'Europe et d'Angleterre, a favourite of British travellers, talked them round<sup class="ref"><a href="#src-10">[10]</a></sup>. The flying boats moored
          on the river in front of his hotel, and meals were carried out to the hungry passengers<sup class="ref"><a href="#src-11">[11]</a></sup>.</p>
        <p>Until war broke out on 1 September 1939, 211 flights with 1,356 passengers landed there to refuel.
          The town still remembers them, inviting seaplanes back to the Saône in 2003 and most recently for
          the 80th anniversary in 2016<sup class="ref"><a href="#src-12">[12]</a></sup>.</p>
        <p>Flying was still dangerous, and accidents were frequent. Barely six weeks into the new service, on 24 March 1937, one of Imperial's new Empire flying boats, <i>Capricornus</i>,
          flew into the hills of the Beaujolais near Ouroux, south-west of Mâcon, after a navigation error.
          Five people died<sup class="ref"><a href="#src-13">[13]</a></sup>.</p>
      </div>

      <div class="scrolly-step" data-flight="4">
        <h2>Day 2: Towards Italy</h2>
        <p>Rome has no harbour, so while Imperial was allowed to use the seaplane base at Ostia on the coast<sup class="ref"><a href="#src-14">[14]</a></sup>,
          the flying boats usually came down on Lake Bracciano, about 30 km north-west of the city<sup class="ref"><a href="#src-15">[15]</a></sup>.</p>
        <p>Inside, the new flying boats were more like a small ship than an aeroplane. Behind the forward saloon,
          a corridor led past the toilets and the galley to a mid-ship cabin, a spacious promenade cabin and an
          aft cabin. Today's planes routinely carry hundreds of
          passengers, but air travel then was not for the masses. There were seats for 24 passengers,
          or bunks for 16<sup class="ref"><a href="#src-9">[9]</a></sup>. Imperial
          advertised it as the “most effortless and luxurious travel the world has ever seen”<sup class="ref"><a href="#src-8">[8]</a></sup>, and as photos from the time show, the plane's interior had little in common with that of a modern airliner.</p>
        <figure>
          <img src={at('/stories/kangaroo-route-1937/img/cabin-1931.webp')} width="1200" height="1102" alt="Two rows of deep upholstered armchairs with small tables in an aircraft cabin; on the front wall, a framed route map and a row of instruments" loading="lazy" />
          <figcaption>The cabin of an earlier Imperial Airways flying boat on the Sea of Galilee, 1931, with a map of the Genoa–Alexandria route on the wall. Matson Collection, Library of Congress.</figcaption>
        </figure>
      </div>

      <div class="scrolly-step" data-flight="5" data-to="7">
        <h2>Day 3: Across the Mediterranean</h2>
        <figure>
          <img src={at('/stories/kangaroo-route-1937/img/clio.webp')} width="1200" height="883" alt="Diners in a lakeside restaurant; through the open door, a flying boat moored on the water" loading="lazy" />
          <figcaption>Lunch at the Galilee Lido on the Sea of Galilee, with the Imperial Airways flying boat <i>Clio</i> moored outside, 1930s. Matson Collection, Library of Congress.</figcaption>
        </figure>
        <p>After Rome came the harbours of Brindisi, Athens and Alexandria. In Egypt, passengers left the flying
          boats behind and boarded the first of several landplanes for the long journey across Asia.</p>
        <p>Safety remained an issue. Two of those harbours saw crashes that same year. In October 1937 another Empire flying boat,
          <i>Courtier</i>, came down hard in
          Phaleron Bay at Athens in poor visibility, and two of the 15 on board were killed. In December
          its sister ship <i>Cygnus</i> crashed taking off from Brindisi with its flaps set wrong, killing two more. In total, three of the
          new flying boats were lost in their first year<sup class="ref"><a href="#src-13">[13]</a></sup>.</p>
      </div>

      <div class="scrolly-step" data-flight="8" data-to="15">
        <h2>Days 3–5: Gaza to Karachi</h2>
        <figure>
          <img src={at('/stories/kangaroo-route-1937/img/hp42.webp')} width="1200" height="528" alt="A large four-engined biplane on a dusty airfield, surrounded by people, cars and fuel drums" loading="lazy" />
          <figcaption>The HP42 <i>Hanno</i> of Imperial Airways being refuelled at Samakh, Palestine, October 1931. Matson Collection, Library of Congress.</figcaption>
        </figure>
        <p>From Gaza, Imperial's big biplanes hopped east via Baghdad, Basra, Kuwait and Bahrain to Sharjah.
          Carrying 24 passengers and a crew of four, the Handley Page HP42 was a four-engined biplane with a wingspan of almost 40 metres, wider than a modern Airbus A320. It was slow even by the standards of the day, cruising at about 160 km/h, but its
          cabins were furnished like luxury railway carriages, with wide windows and full service on board. The HP42 was also
          remarkably safe. In almost ten years of airline service, nobody was killed on board one<sup class="ref"><a href="#src-16">[16]</a></sup>.</p>
        <figure>
          <img src={at('/stories/kangaroo-route-1937/img/gaza-sign.webp')} width="1200" height="873" alt="A man in uniform and a pith helmet standing beside a large sign reading Imperial Airways, Gaza, with low buildings behind" loading="lazy" />
          <figcaption>The Imperial Airways station at Gaza, about 1935. Matson Collection, Library of Congress.</figcaption>
        </figure>
        <p>Pilots found their way mostly by looking out of the window. Between Gaza and Baghdad the
          planes crossed the Syrian desert, which had almost no landmarks. When the RAF started flying mail
          from Cairo to Baghdad in 1921, it marked a track across the sand for its pilots to follow, ploughed by
          a tractor or pressed in by the wheels of an armoured car, and laid out 26 emergency landing grounds
          along the way, some with spare fuel<sup class="ref"><a href="#src-17">[17]</a></sup>. When Imperial Airways took
          over the route at the end of 1926, its pilots kept following the track, which was still clearly
          visible. Halfway across, at Rutbah Wells, a desert fort had a radio and a tower with a beacon that
          pilots could see from 130 km away<sup class="ref"><a href="#src-18">[18]</a></sup>.</p>
        <figure>
          <img src={at('/stories/kangaroo-route-1937/img/rutbah.webp')} width="878" height="642" alt="A walled fort alone in an empty desert, seen from the air under the wing of a plane, with a pale track running past it" loading="lazy" />
          <figcaption>The fort at Rutbah Wells from the air, with the desert track to Baghdad, about 1932. Matson Collection, Library of Congress.</figcaption>
        </figure>
        <p>Sharjah became a stop in 1932, when Persia let Imperial's permission to fly along its
          coast lapse, and the airline needed a new route down the Arab side of the Gulf. After long
          negotiations, the ruler of Sharjah, Sultan bin Saqr Al Qasimi, agreed to an airfield in return for
          landing fees and a personal subsidy, and built a fort, Mahatta, to protect it.</p>
        <p>The first flight landed on 5 October 1932, and its passengers slept in tents. The fortified rest
          house was only finished in 1937. After that, passengers spent the night behind the fort's walls,
          watched over by guards and not allowed into town without the ruler's permission<sup class="ref"><a href="#src-19">[19]</a></sup>.</p>
        <p>From Sharjah the HP42 crossed the Gulf of Oman to Gwadar, a small port on the
          Makran coast, the dry, thinly populated shore of what is now south-western Pakistan, and then followed
          the coast east to Karachi<sup class="ref"><a href="#src-19">[19]</a></sup>.</p>
      </div>

      <div class="scrolly-step" data-flight="16" data-to="25">
        <h2>Days 5–8: Across India to Singapore</h2>
        <p>At Karachi an enormous hangar stood next to the airfield. It had been built for the R101, a British
          airship meant to carry passengers to India, but the R101 crashed in France on its first overseas voyage
          in 1930, killing 48 of the 54 people on board, so it never reached Karachi<sup class="ref"><a href="#src-20">[20]</a></sup>. Instead, the hangar
          housed Imperial's HP42s and Atalantas, and pilots used it as a landmark when coming in to land<sup class="ref"><a href="#src-21">[21]</a></sup>.</p>
        <p>Here a second airline took over. Indian Trans-Continental flew its Armstrong Whitworth Atalantas
          across India via Jodhpur, Delhi, Cawnpore, Allahabad and Calcutta, a route Imperial had flown since
          July 1933<sup class="ref"><a href="#src-22">[22]</a></sup>, then down the coast of Burma and the Malay peninsula.</p>
        <p>The Atalanta was a four-engined monoplane for nine to 17 passengers. It cruised at about 190 km/h, at
          around 2,700 metres<sup class="ref"><a href="#src-23">[23]</a></sup>. At that speed, the first hop, 615 km from Karachi to Jodhpur, took
          about four hours.</p>
        <p>At Jodhpur, the aerodrome was the work of the ruler, Maharaja Umaid Singh, a keen pilot, who cleared a landing strip
          in 1924 and in 1931 founded the first flying club in an Indian princely state. By 1937 the aerodrome
          handled 877 aircraft a year, among them Dutch and French airliners on their way to Batavia and
          Saigon<sup class="ref"><a href="#src-24">[24]</a></sup>.</p>
        <p>At Allahabad, passengers landed at the birthplace of airmail in India. In February 1911 the French
          pilot Henri Piquet had flown a Humber biplane with a bag of letters from a polo ground in the city
          across the river to Naini<sup class="ref"><a href="#src-22">[22]</a></sup>.</p>
        <p>Calcutta's Dum Dum aerodrome had been a crossroads since the early days of air travel, with KLM
          stopping there since 1924 on its way to Batavia<sup class="ref"><a href="#src-25">[25]</a></sup>. In June 1937 it saw what might be its most famous
          visitor, when Amelia Earhart stopped there on her flight around the world, before leaving the
          next morning for Burma<sup class="ref"><a href="#src-26">[26]</a></sup>. Two weeks later, she disappeared over the Pacific.</p>
        <p>At the end of the line, Singapore had just opened a new airport. Kallang, built on reclaimed mangrove
          swamp close to the city, opened on 12 June 1937<sup class="ref"><a href="#src-27">[27]</a></sup> and took over
          civil flights from the RAF base at Seletar<sup class="ref"><a href="#src-28">[28]</a></sup>. At the time it was
          regarded as the finest airport in the Far East<sup class="ref"><a href="#src-29">[29]</a></sup>.</p>
        <figure>
          <img src={at('/stories/kangaroo-route-1937/img/atalanta.webp')} width="1200" height="1053" alt="A four-engined monoplane airliner registered G-ABPI seen from above, flying over clouds" loading="lazy" />
          <figcaption>An Armstrong Whitworth Atalanta in flight, 1932. NACA Aircraft Circular 167.</figcaption>
        </figure>
      </div>

      <div class="scrolly-step" data-flight="26" data-to="30">
        <h2>Days 9–10: Island hopping</h2>
        <p>From Singapore, Qantas flew the last third in de Havilland DH.86s, stopping at Batavia, Sourabaya,
          Rambang on Lombok and Koepang on Timor. The DH.86 was another four-engined biplane, smaller than the HP42, with ten seats and two pilots, cruising at about 230 km/h<sup class="ref"><a href="#src-30">[30]</a></sup>. The type had a troubled start. In November 1934 one of Qantas's new DH.86s crashed near
          Longreach on its delivery flight from England, killing four<sup class="ref"><a href="#src-31">[31]</a></sup>. The planes
          were grounded until February 1935, and the Singapore service only began after that<sup class="ref"><a href="#src-32">[32]</a></sup>.</p>
        <p>The first day began at six in the morning in Singapore and ended at
          Rambang eleven hours later, with a meal stop at Sourabaya on the way<sup class="ref"><a href="#src-33">[33]</a></sup>.</p>
        <p>From Koepang, the plane flew about 820 km across the Timor Sea to Darwin, the most exposed leg of
          the journey. It wasn't the longest flight of the trip, as Bangkok to Penang was a little further, but it was the
          longest stretch of open sea flown in a landplane. The flying boats on the Mediterranean could come down on the
          water if they had to, whereas the DH.86 could not. The crossing took about four hours. After a meal stop, the plane left at
          10.40 in the morning and landed in Darwin at 4.10 in the afternoon, with the clocks put forward by an hour
          and a half<sup class="ref"><a href="#src-33">[33]</a></sup>.</p>
        <figure>
          <img src={at('/stories/kangaroo-route-1937/img/dh86-darwin.webp')} width="728" height="488" alt="A four-engined biplane parked on a grass airfield in front of a low airport building" loading="lazy" />
          <figcaption>The Qantas DH.86 <i>Adelaide</i> (VH-UUA) at Darwin, 22 May 1938. Charles Eaton Collection, Library &amp; Archives NT.</figcaption>
        </figure>
      </div>

      <div class="scrolly-step" data-flight="31" data-to="42">
        <h2>Days 11–12: The outback</h2>
        <figure>
          <img src={at('/stories/kangaroo-route-1937/img/charleville.jpg')} width="1000" height="380" alt="Several biplanes in front of a hangar marked Q.A.N.T.A.S. on a grass airfield" loading="lazy" />
          <figcaption>Qantas aircraft in front of the company's hangar at Charleville, one of the outback stops, 1935. <i>The Queenslander</i>, via State Library of Queensland.</figcaption>
        </figure>
        <p>Crossing Australia took two long days. The DH.86 left Darwin at 5.45 in the morning and landed seven
          times, at Daly Waters, Newcastle Waters, the Brunette Downs cattle station, Camooweal, Mount Isa,
          Cloncurry and Winton, with meals at Daly Waters and Camooweal. It reached Longreach for the night at
          6.35 in the evening. The next morning it left at 5.30 and stopped at Blackall, Charleville and Roma
          on the way to Brisbane, with breakfast at Charleville<sup class="ref"><a href="#src-33">[33]</a></sup>.</p>
        <p>Brunette Downs, where the plane landed late in
          the morning, is a cattle station of more than 12,000 square kilometres, today the second largest in the
          Northern Territory<sup class="ref"><a href="#src-34">[34]</a></sup>. Mount Isa was barely fourteen years
          old. In 1923 a lone prospector, John Campbell Miles, had stumbled on one of the world's richest mineral
          deposits there, and a mining town grew up around it<sup class="ref"><a href="#src-35">[35]</a></sup>.</p>
        <p>Qantas was founded in 1920 in Winton, Queensland, one of the stops on this route, as <i>Queensland and Northern Territory Aerial Services</i> (hence the name Qantas), and moved its base to Longreach a year later. In 1934 it joined
          Imperial Airways to form Qantas Empire Airways, which took over the Brisbane–Darwin route and, from 1935,
          the flights to Singapore<sup class="ref"><a href="#src-36">[36]</a></sup>. To win passengers, its advertisements promised
          “safety, speed, courteous attention” and “reasonable fares”, under the slogan “By airways is the best
          way”<sup class="ref"><a href="#src-37">[37]</a></sup>.</p>
        <figure>
          <img src={at('/stories/kangaroo-route-1937/img/qantas-ad-1935.webp')} width="630" height="631" alt="Colour advertisement showing a four-engined biplane in flight above the words Brisbane–Singapore Air Service, Qantas Empire Airways Ltd., with slogans promising safety, speed, courteous attention and reasonable fares" loading="lazy" />
          <figcaption>A Qantas Empire Airways advertisement for the Brisbane–Singapore service, about 1935, on a glass lantern slide. H.B. Green and Co., State Library of New South Wales.</figcaption>
        </figure>
        <p>At small stops like Daly Waters, the planes were refuelled and the passengers fed<sup class="ref"><a href="#src-33">[33]</a></sup><sup class="ref"><a href="#src-38">[38]</a></sup>. The
          original Qantas hangar at Daly Waters is still standing<sup class="ref"><a href="#src-39">[39]</a></sup>, and so are the ones at Longreach<sup class="ref"><a href="#src-40">[40]</a></sup> and
          at Cloncurry, where the hangar is still in use<sup class="ref"><a href="#src-41">[41]</a></sup>.</p>
      </div>

      <div class="scrolly-step" data-flight="43">
        <h2>Day 12: Brisbane to Sydney</h2>
        <p>The international service ended in Brisbane, on the twelfth day after departure in London. The final
          730 km to Sydney required one more flight.</p>
        <p>None of this came cheap at all. When the route opened in 1935, a single ticket from London to Brisbane cost
          £195<sup class="ref"><a href="#src-1">[1]</a></sup>. That price included every hotel night and meal on the way, except alcoholic
          drinks<sup class="ref"><a href="#src-42">[42]</a></sup>. While this price may seem surprisingly low at first,
          in 1938 the average British working man earned just 69 shillings a week, or about £180 a
          year<sup class="ref"><a href="#src-43">[43]</a></sup>, which puts the fare into perspective. Only the well-off could afford to spend the
          equivalent of around 57,000 US dollars today on this journey<sup class="ref"><a href="#src-44">[44]</a></sup>.</p>
      </div>

      <div class="scrolly-step" data-flight="44">
        <h2>2027: one flight</h2>
        <p>From October 2027, Qantas plans to fly Sydney to London non-stop, in an Airbus A350-1000ULR,
          in about 20 to 22 hours<sup class="ref"><a href="#src-45">[45]</a></sup>. It has two Rolls-Royce Trent XWB-97
          engines<sup class="ref"><a href="#src-46">[46]</a></sup> and, like other modern airliners, cruises at around
          900 km/h, more than ten kilometres up.</p>
        <p>Qantas has ordered 12 of them. Outside they look like any other A350-1000, but an extra 20,000-litre
          fuel tank at the back of the hold stretches the range to almost 18,500 km<sup class="ref"><a href="#src-46">[46]</a></sup>. Sydney to London is
          about 17,000 km in a straight line.</p>
        <p>To carry all that fuel, the cabin is kept light. There are only 238 seats, where other airlines fit
          well over 300 into the same plane: six first-class suites, 52 in business, 40 in premium economy and
          140 in economy<sup class="ref"><a href="#src-47">[47]</a></sup>.</p>
        <p>The first A350-1000ULR, a test aircraft, flew for the first time on 2 June 2026
          in Toulouse, in south-western France, where Airbus has its headquarters and builds the A350<sup class="ref"><a href="#src-46">[46]</a></sup>.
          In July it put the range to the test. With Airbus test pilots and engineers on board but no
          passengers, it flew non-stop from Toulouse to Melbourne in about 20 hours<sup class="ref"><a href="#src-48">[48]</a></sup>.
          Five days later it flew back the long way round, east across the Pacific, North America and the
          Atlantic, with two Qantas pilots joining the crew. It landed in Toulouse on 28 July after 24 hours and
          24 minutes in the air, having covered about 23,000 km<sup class="ref"><a href="#src-49">[49]</a></sup>.</p>
        <figure>
          <img src={at('/stories/kangaroo-route-1937/img/a350-1000.webp')} width="1200" height="750" alt="A twin-engined airliner in white Airbus colours with a large '1000' on the fuselage, banking through a cloudy sky" loading="lazy" />
          <figcaption>An Airbus A350-1000 in Airbus's own colours at the Paris Air Show, 2019. Photo: <a href="https://commons.wikimedia.org/wiki/File:Airbus_A350-1000,_SIAE_19,_Le_Bourget_(SIAE9522).jpg">Matti Blume</a>,
            <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>, cropped.</figcaption>
        </figure>
      </div>

      <!-- Draft text: rewrite in your own words. -->
      <div class="scrolly-step" data-flight="end">
        <p>Twelve days and more than forty stops in 1937 have turned into about 20 hours non-stop in 2027.
          In just 90 years, travelling between opposite sides of the Earth has gone from a strenuous two-week
          journey to a single overnight flight.</p>
        <p>The world is now almost fully connected. With Sydney to London as a proof of concept, other routes of
          similar length may follow sooner rather than later. Qantas, for example, already has plans to fly Sydney to New York
          the same way<sup class="ref"><a href="#src-50">[50]</a></sup>, a distance of about 16,000 km. What's next? In a few years, maybe we will fly
          non-stop from Auckland to Istanbul (about 17,100 km),
          from Buenos Aires to Bangkok (16,900 km) or from Miami to Singapore (17,000 km).</p>
      </div>

      <div class="scrolly-end"></div>
    </div>
  </section>

  <footer class="prose">
    <p class="try">Draw your own flights on the globe and follow them from stop to stop using <a href={at('/tools/travel/flight-globe/')}>the tool here</a>.</p>
    <h2 class="sources-title">Sources</h2>
    <ol class="sources">
      <li id="src-1"><a href="https://en.wikipedia.org/wiki/Kangaroo_Route">Wikipedia, “Kangaroo Route”</a></li>
      <li id="src-2"><a href="https://www.timetableimages.com/maritime/images/orient.htm">Orient Line sailings March 1937 – February 1938 (ports of call), via timetableimages.com</a></li>
      <li id="src-3"><a href="https://www.pmhps.org.au/2025/06/strathnaver-luxury-liner-and-migrant-ship/">Port Melbourne Historical &amp; Preservation Society, “Strathnaver: Luxury liner and migrant ship”, 2025</a></li>
      <li id="src-4"><a href="https://www.riverstonehistoricalsociety.org.au/blog/?page_id=872">Riverstone Historical Society, “Migrating from Scotland to Australia” (a voyage in 1948)</a></li>
      <li id="src-5"><a href="https://poheritage.com/story/anyone-for-quoits/">P&amp;O Heritage, “Anyone for quoits? How deck games kept P&amp;O passengers amused”</a></li>
      <li id="src-6"><a href="https://croydonairportcalling.blogspot.com/2015/07/the-ten-minute-check-in.html">Croydon Airport Calling, “The ten-minute check-in”, 2015</a></li>
      <li id="src-7"><a href="https://www.smithsonianmag.com/air-space-magazine/then-amp-now-a-weighty-matter-46320857/">Air &amp; Space / Smithsonian, “Then &amp; Now: A Weighty Matter”</a></li>
      <li id="src-8"><a href="https://nfhwa.org/hythes-flying-boat-history/">New Forest Heritage, “Hythe’s Flying Boat History”</a></li>
      <li id="src-9"><a href="https://en.wikipedia.org/wiki/Short_Empire">Wikipedia, “Short Empire”</a></li>
      <li id="src-10"><a href="https://www.macon-infos.com/fr/site-map/91-macon/45325-macon-la-chambre-de-commerce-et-d-industrie-une-si-longue-histoire">Mâcon Infos, “La Chambre de Commerce et d’Industrie, une si longue histoire” (French)</a></li>
      <li id="src-11"><a href="https://www.hotel-europeangleterre-macon.com/en/victor-burtin">Hôtel Europe d’Angleterre, “Victor Burtin” (the hotel’s own history page)</a></li>
      <li id="src-12"><a href="https://france3-regions.franceinfo.fr/bourgogne-franche-comte/saone-et-loire/macon/macon-deuxieme-edition-des-imperial-airways-sur-la-saone-1088085.html">France 3 Bourgogne-Franche-Comté, “Deuxième édition des Imperial Airways sur la Saône”, 2016 (French)</a></li>
      <li id="src-13"><a href="https://en.wikipedia.org/wiki/Imperial_Airways">Wikipedia, “Imperial Airways” (accidents and incidents)</a></li>
      <li id="src-14"><a href="https://de.wikipedia.org/wiki/Italienisches_Luftfahrtmuseum_Vigna_di_Valle">Wikipedia (German), “Italienisches Luftfahrtmuseum Vigna di Valle”</a></li>
      <li id="src-15"><a href="https://paperspast.natlib.govt.nz/newspapers/CHP19370130.2.100"><i>The Press</i> (Christchurch), 30 January 1937, via Papers Past</a></li>
      <li id="src-16"><a href="https://en.wikipedia.org/wiki/Handley_Page_H.P.42">Wikipedia, “Handley Page H.P.42”</a></li>
      <li id="src-17"><a href="https://en.wikipedia.org/wiki/Cairo%E2%80%93Baghdad_air_route">Wikipedia, “Cairo–Baghdad air route”</a></li>
      <li id="src-18"><a href="https://archive.aramcoworld.com/issue/200102/flying.the.furrow.htm">Alan McGregor, “Flying the Furrow”, <i>Saudi Aramco World</i>, March/April 2001</a></li>
      <li id="src-19"><a href="https://en.wikipedia.org/wiki/Mahatta_Fort">Wikipedia, “Mahatta Fort”</a></li>
      <li id="src-20"><a href="https://en.wikipedia.org/wiki/R101">Wikipedia, “R101”</a></li>
      <li id="src-21"><a href="https://en.wikipedia.org/wiki/Jinnah_International_Airport">Wikipedia, “Jinnah International Airport” (history)</a></li>
      <li id="src-22"><a href="https://en.wikipedia.org/wiki/Prayagraj_Airport">Wikipedia, “Prayagraj Airport” (formerly Allahabad Airport)</a></li>
      <li id="src-23"><a href="https://en.wikipedia.org/wiki/Armstrong_Whitworth_Atalanta">Wikipedia, “Armstrong Whitworth Atalanta”</a></li>
      <li id="src-24"><a href="https://en.wikipedia.org/wiki/Jodhpur_Airport">Wikipedia, “Jodhpur Airport”</a></li>
      <li id="src-25"><a href="https://en.wikipedia.org/wiki/Netaji_Subhas_Chandra_Bose_International_Airport">Wikipedia, “Netaji Subhas Chandra Bose International Airport”</a></li>
      <li id="src-26"><a href="https://pacificwrecks.com/airfield/india/dum_dum/index.html">Pacific Wrecks, “Dum Dum Airfield”</a></li>
      <li id="src-27"><a href="https://en.wikipedia.org/wiki/Kallang_Airport">Wikipedia, “Kallang Airport”</a></li>
      <li id="src-28"><a href="https://en.wikipedia.org/wiki/Seletar_Airport">Wikipedia, “Seletar Airport”</a></li>
      <li id="src-29"><a href="https://en.wikipedia.org/wiki/Penang_International_Airport">Wikipedia, “Penang International Airport”</a></li>
      <li id="src-30"><a href="https://en.wikipedia.org/wiki/De_Havilland_Express">Wikipedia, “de Havilland Express”</a></li>
      <li id="src-31"><a href="https://en.wikipedia.org/wiki/List_of_Qantas_fatal_accidents">Wikipedia, “List of Qantas fatal accidents”</a></li>
      <li id="src-32"><a href="https://goodall.com.au/australian-aviation/dh86/dh86.html">Geoff Goodall, “The de Havilland DH.86 in Australia”</a></li>
      <li id="src-33"><a href="https://www.timetableimages.com/ttimages/qf3711.htm">Qantas Empire Airways timetable, effective 11 November 1937, with Imperial Airways’ connecting services, via timetableimages.com</a></li>
      <li id="src-34"><a href="https://en.wikipedia.org/wiki/Brunette_Downs_Station">Wikipedia, “Brunette Downs Station”</a></li>
      <li id="src-35"><a href="https://en.wikipedia.org/wiki/Mount_Isa">Wikipedia, “Mount Isa”</a></li>
      <li id="src-36"><a href="https://en.wikipedia.org/wiki/Qantas">Wikipedia, “Qantas” (history)</a></li>
      <li id="src-37"><a href="https://commons.wikimedia.org/wiki/File:Brisbane-Singapore_air_service_(DH_86)_advertisement,_ca._1935_-_H.B._Green_and_Co._(3532443184).jpg">Qantas Empire Airways, “Brisbane–Singapore Air Service”, advertisement on a glass lantern slide, ca. 1935, State Library of New South Wales (via Wikimedia Commons)</a></li>
      <li id="src-38"><a href="https://en.wikipedia.org/wiki/Daly_Waters,_Northern_Territory">Wikipedia, “Daly Waters, Northern Territory”</a></li>
      <li id="src-39"><a href="https://en.wikipedia.org/wiki/Daly_Waters_Airfield">Wikipedia, “Daly Waters Airfield”</a></li>
      <li id="src-40"><a href="https://en.wikipedia.org/wiki/Longreach_Airport">Wikipedia, “Longreach Airport”</a></li>
      <li id="src-41"><a href="https://en.wikipedia.org/wiki/Cloncurry_Airport">Wikipedia, “Cloncurry Airport”</a></li>
      <li id="src-42"><a href="https://www.naa.gov.au/blog/empire-air-dawn-international-aviation-australia">Peter Hobbins, “Empire of the air: the dawn of international aviation in Australia”, National Archives of Australia, 2 July 2020</a></li>
      <li id="src-43"><a href="https://api.parliament.uk/historic-hansard/written-answers/1962/feb/26/weekly-earnings">Hansard, House of Commons written answer on weekly earnings, 26 February 1962 (men aged 21 and over, October 1938)</a></li>
      <li id="src-44"><a href="https://www.ons.gov.uk/employmentandlabourmarket/peopleinwork/earningsandworkinghours/bulletins/annualsurveyofhoursandearnings/2026">Office for National Statistics, “Employee earnings in the UK: 2026” (median full-time annual earnings, £40,911)</a></li>
      <li id="src-45"><a href="https://australianaviation.com.au/2026/06/and-the-winner-is-london-project-sunrise-to-launch-october-2027/">Australian Aviation, “And the winner is London: Project Sunrise to launch October 2027”, June 2026</a></li>
      <li id="src-46"><a href="https://airpronews.com/2026/06/04/airbus-a350-1000ulr-maiden-flight-advances-qantas-project-sunrise/">AirPro News, “Airbus A350-1000ULR maiden flight advances Qantas Project Sunrise”, 4 June 2026</a></li>
      <li id="src-47"><a href="https://en.wikipedia.org/wiki/Qantas_fleet">Wikipedia, “Qantas fleet”</a></li>
      <li id="src-48"><a href="https://aircargoweek.com/extending-the-horizon-inside-the-a350-1000ulrs-longest-development-flight/">Air Cargo Week, “Extending the horizon: Inside the A350-1000ULR’s longest development flight”, 30 July 2026</a></li>
      <li id="src-49"><a href="https://avitrader.com/2026/07/29/airbus-a350-1000ulr-completes-record-24-hour-test-flight/">AviTrader, “Airbus A350-1000ULR completes record 24-hour test flight”, 29 July 2026</a></li>
      <li id="src-50"><a href="https://airlinegeeks.com/2026/05/26/qantas-ultra-long-haul-project-sunrise-a350s-face-delays/">AirlineGeeks, “Qantas’ ultra-long-haul ‘Project Sunrise’ A350s face delays”, 26 May 2026</a></li>
    </ol>
  </footer>
</article>
</main>
