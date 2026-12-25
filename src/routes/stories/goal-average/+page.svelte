<!--
  Goal average (goals scored ÷ goals conceded), the Football League's tiebreak until 1976, and the four
  titles and promotions where it and goal difference would have picked different clubs.
  Charts are the goals tool with fixed views.
  Citations follow the post style: <sup class="ref"> before the full stop, linking to <ol class="sources">.
-->
<script lang="ts">
  import { at } from '#lib/site/at.ts';
  import GoalsChart from '#lib/football/GoalsChart.svelte';
  import Share from '#lib/site/Share.svelte';
  import { meta } from './meta';

  const TOP = 'england/premier-league', SECOND = 'england/championship';
</script>

<svelte:head>
  <title>{meta.title}: goal average and goal difference · trailingzero</title>
  <meta name="description" content={meta.summary}>
</svelte:head>

<main>
<article class="tz-article">
  <header>
    <!-- title and opener come from meta.ts, so the story's card shows exactly the same -->
    <h1>{meta.title}</h1>
    <p class="tz-lede-serif">{meta.summary}</p>
    <div class="tz-story-share"><Share title={meta.title} icon heading="Link to this story" /></div>
  </header>

  <section>
    <p>
      In one of the closest title races in the history of English football, Arsenal and Liverpool finished the 1988/89
      season level on points. Arsenal led the table for much of the season and were at one stage 11 points
      clear, but Liverpool caught up after a poor start<sup class="ref"><a href="#src-1">[1]</a></sup>. Under the rules introduced in 1976, the first tiebreaker was goal difference,
      but they were level on that too. In the end, Arsenal were crowned champions because they had scored more
      goals<sup class="ref"><a href="#src-1">[1]</a></sup>. It was the first time these rules decided the
      English champions, because from its first season in 1888 until 1976 the Football League used goal
      average, the number of goals a team scored divided by the number it conceded, to separate teams level
      on points<sup class="ref"><a href="#src-2">[2]</a></sup>.
    </p>
    <p>
      The rule favoured teams that conceded little over teams that scored a lot. A team with 60 scored and
      30 conceded has an average of 2.0, whereas a team with 42 scored and 20 conceded has 2.1 and ranks
      higher, even though it scored 18 fewer goals and its goal difference of +22 is worse than +30. In 1969, Arsenal's chairman,
      Denis Hill-Wood, campaigned to replace it with goal difference, which subtracts goals
      conceded from goals scored<sup class="ref"><a href="#src-2">[2]</a></sup>. Not only does this reward
      attacking play, but it's arguably also more intuitive for arithmetically challenged football fans. FIFA started using goal difference
      at the 1970 World Cup<sup class="ref"><a href="#src-3">[3]</a></sup>, and the Football League followed suit in
      the 1976/77 season<sup class="ref"><a href="#src-4">[4]</a></sup>.
    </p>
    <p>
      In the top two divisions, goal average separated teams level on points at a title, promotion or
      relegation place more than 30 times between 1898/99 and 1975/76. In most cases, goal difference would have resulted in the same order, but there are four cases where the new system would have made a difference.
    </p>
  </section>

  <section>
    <h2>Huddersfield and Cardiff, 1924</h2>
    <p>
      Huddersfield Town and Cardiff City both finished the 1923/24 First Division on 57 points after 42 matches. Huddersfield
      scored 60 and conceded 33, an average of 1.818, while Cardiff scored 61 and conceded 34, an average of
      1.794. Huddersfield therefore took the title by 0.024 of a goal. Under goal difference both clubs would have had
      +27, and Cardiff's extra goal would have made them champions.
    </p>
    <GoalsChart features="tooltip" league={TOP} view="?season=1923-24&zoom=0.66,2.0,0.7,1.76&pin=1923-24:huddersfield-town,1923-24:cardiff-city&lbl=1923-24:cardiff-city:70:-45,1923-24:huddersfield-town:-100:4" height="440px">
      <b>Figure 1.</b> The First Division in 1923/24. Huddersfield and Cardiff have the same number of points
      and the same goal difference. Huddersfield won on goal average.
    </GoalsChart>
    <p>
      Cardiff went into the last match day of the season with 56 points, with Huddersfield trailing by one
      point. A win at Birmingham on 3 May 1924 would have given Cardiff the title
      outright. The game was still goalless after 70 minutes when Birmingham defender Eli Ashurst stopped
      a goal-bound Cardiff header on the line with his hand. The usual penalty taker, Jack Evans, had missed
      several in the previous months, so Len Davies stepped up. He had scored 23 league goals that season,
      more than anyone else at the club, but it was the first penalty of his senior career, and the goalkeeper
      saved his weak shot comfortably<sup class="ref"><a href="#src-5">[5]</a></sup>. The game ended 0–0.
      Huddersfield in the meantime beat Nottingham Forest 3–0, giving them exactly the goals that they needed
      to edge out Cardiff for the trophy<sup class="ref"><a href="#src-5">[5]</a></sup>.
    </p>
    <p>
      It was the first of three league titles in a row for Huddersfield, who also won in 1924/25 and 1925/26.
      Cardiff have never come closer to glory. Their next-best finish in 17 top-flight seasons is a fourth place
      in 1921/22.
    </p>
    <figure class="tz-photos">
      <div>
        <img src={at('/stories/goal-average/img/cardiff-1923-24.webp')} width="698" height="1100" loading="lazy"
          alt="Western Mail postcard titled Cardiff City A.F.C. 1923–4, with portraits of eleven players including Fred Keenor, Jack Evans, Jimmy Gill and Len Davies" />
        <img src={at('/stories/goal-average/img/huddersfield-1922.webp')} width="748" height="590" loading="lazy"
          alt="Huddersfield Town team photograph from 1922, with Herbert Chapman standing on the left and the players in striped shirts" />
      </div>
      <figcaption>
        Left: Cardiff City's 1923/24 squad on a Western Mail postcard, with Len Davies at the bottom centre
        and Jack Evans on the left. Right: Team photo of Huddersfield Town in 1922, with their manager Herbert Chapman on the
        left. Source: Wikimedia Commons.
      </figcaption>
    </figure>
  </section>

  <section>
    <h2>Bury and Derby, 1924</h2>
    <p>
      In that very same season, goal average also decided promotion from the Second Division. Bury and Derby
      County finished level on 51 points in second and third place. Bury's 63 scored and 35 conceded gave 1.800, and Derby's 75 and 42 gave 1.786, even though
      Derby's goal difference was five better.
    </p>
    <GoalsChart features="tooltip" league={SECOND} view="?season=1923-24&zoom=0.66,1.95,0.6,1.86&pin=1923-24:bury,1923-24:derby-county" height="440px">
      <b>Figure 2.</b> The Second Division in 1923/24. Bury and Derby have the same number of points, but
      Derby have the better goal difference. Bury went up on goal average.
    </GoalsChart>
    <p>
      Bury had already played all their games when
      Derby met Leicester City at the Baseball Ground on 3 May 1924, the last day of the season. Derby knew
      they had to win 5–0 to go up. When they went 4–0 up after 65 minutes, promotion was within touching
      distance, but the fifth goal, which would have raised their average to 1.810, never
      came<sup class="ref"><a href="#src-6">[6]</a></sup>. Bury finished fourth in the First Division two
      years later, their best league finish ever, but went down in 1929 and have not played in the top flight
      since. Derby finished third again a year later and finally won promotion in 1926.
    </p>
    <figure class="tz-photos tz-photos-even">
      <div>
        <img src={at('/stories/goal-average/img/bury-1924.jpg')} width="1100" height="764" loading="lazy"
          alt="Cigarette card captioned Bury F.C. 1924, with two rows of players in white shirts between the trainer and the manager. A player in the back row is holding a black cat" />
        <img src={at('/stories/goal-average/img/derby-1924.jpg')} width="1100" height="760" loading="lazy"
          alt="Cigarette card captioned Derby F.C., with four rows of players in white shirts and the trainer and manager seated at either end" />
      </div>
      <figcaption>
        Left: Team photo of Bury in 1924. Right: Team photo of Derby County in 1923/24. Both are from a set of
        Bucktrout cigarette cards of football teams from 1924.
      </figcaption>
    </figure>
  </section>

  <section>
    <h2>Portsmouth and Manchester City, 1927</h2>
    <p>
      A similar scenario occurred in the Second Division again just three years later, when Portsmouth and
      Manchester City both finished the 1926/27 season on 54 points, 8 points behind the champions Middlesbrough. City scored 108 goals, second only to
      Middlesbrough's 122 and 21 more than Portsmouth. They also had the better goal difference, +47
      against +38, but Portsmouth conceded 12 fewer and their average of 1.776 beat City's 1.770 by six
      thousandths of a goal.
    </p>
    <GoalsChart features="tooltip" league={SECOND} view="?season=1926-27&zoom=1.05,3.35,0.95,2.45&pin=1926-27:portsmouth,1926-27:manchester-city&lbl=1926-27:manchester-city:0:-32" height="440px">
      <b>Figure 3.</b> The Second Division in 1926/27. Portsmouth and Manchester City have the same number
      of points, but City have the better goal difference. Portsmouth went up on goal average.
    </GoalsChart>
    <p>
      On the last day of the season, 7 May 1927, City beat Bradford City, who were already relegated and had
      nothing to play for, 8–0 at Maine Road in front of 49,384
      people<sup class="ref"><a href="#src-7">[7]</a></sup>.
      Portsmouth's home game against Preston North End at Fratton Park had kicked off 15 minutes later.
      Preston took an early lead, but Portsmouth fought back to go 4–1 up<sup class="ref"><a href="#src-8">[8]</a></sup>.
      As the game entered its final minutes, Portsmouth knew they needed one more goal<sup class="ref"><a href="#src-3">[3]</a></sup>.
      Willie Haines, who scored 40 league goals that season, made it 5–1 with his fourth
      goal of the game<sup class="ref"><a href="#src-8">[8]</a><a href="#src-9">[9]</a></sup>.
      City won the Second Division a year later. Nine years on from that they were champions of England for the
      first time, before being relegated the following season.
    </p>
    <figure class="tz-cards">
      <div>
        <img src={at('/stories/goal-average/img/pringle-1926.webp')} width="203" height="351" loading="lazy"
          alt="Ogden's cigarette card of C. Pringle, Manchester City, a painted portrait in a sky-blue shirt" />
        <img src={at('/stories/goal-average/img/martin-1926.webp')} width="205" height="390" loading="lazy"
          alt="Ogden's cigarette card of J. Martin, Portsmouth, a painted portrait in a blue shirt with a white collar" />
      </div>
      <figcaption>
        Left: Charlie Pringle, Manchester City's captain. Right: Jimmy Martin, Portsmouth's captain. Both are
        from a set of Ogden's cigarette cards of club captains from 1926. Source: Wikimedia Commons.
      </figcaption>
    </figure>
  </section>

  <section>
    <h2>Sheffield Wednesday and Sheffield United, 1950</h2>
    <p>
      Tottenham Hotspur ran away with the Second Division in 1949/50, finishing nine points clear with by far the best
      attack and the best defence in the league. Behind
      them, the two Sheffield clubs finished second and third on 52 points, with Southampton also on 52 in
      fourth. The two clubs had been rivals since 1889, when United were formed to play at Bramall
      Lane after Wednesday left the ground in a dispute over rent. Each won its home derby that season, in
      front of 55,555 at Hillsborough and 51,644 at Bramall Lane<sup class="ref"><a href="#src-10">[10]</a></sup>. Both Sheffield clubs had a goal difference of +19. United had scored one more, so would have gone up
      under today's rules, but at the time lost out on promotion to their city rivals by 0.008 of a goal, with a
      goal average of 1.388 vs Wednesday's 1.396<sup class="ref"><a href="#src-11">[11]</a><a href="#src-12">[12]</a></sup>.
    </p>
    <GoalsChart features="tooltip" league={SECOND} view="?season=1949-50&zoom=0.87,2.2,0.75,1.91&pin=1949-50:sheffield-wednesday,1949-50:sheffield-united,1949-50:southampton" height="440px">
      <b>Figure 4.</b> The Second Division in 1949/50. Sheffield Wednesday and Sheffield United have the same
      number of points and the same goal difference, but Sheffield United scored one more goal. Sheffield Wednesday went up on
      goal average.
    </GoalsChart>

    <p>
      Wednesday stumbled on the run-in and drew three of their last four games, while United made a late
      charge<sup class="ref"><a href="#src-12">[12]</a></sup>. On the last day of the season, 6 May 1950, Wednesday played Tottenham at Hillsborough. The
      champions had lost their previous four games, including a 2–1 defeat at Bramall Lane<sup class="ref"><a href="#src-13">[13]</a></sup>. Wednesday needed
      to win or draw 0–0. A defeat or a higher-scoring draw would have sent United up, and a 1–1 draw would
      have left the two clubs level on points and goal average, forcing a play-off<sup class="ref"><a href="#src-3">[3]</a></sup>. In front of 50,777
      people, the game ended 0–0<sup class="ref"><a href="#src-13">[13]</a></sup>.
    </p>

    <p>
      Wednesday's stay in the First Division lasted one season. They went straight back down in 1950/51 and
      won the Second Division in 1951/52, a year before United won it too. Both clubs were relegated again
      within three years, Wednesday in 1955 and United in 1956.
    </p>
  </section>

  <section>
    <h2>Arsenal and Liverpool, 1989</h2>

    <p>
      Liverpool went into the last match of the 1988/89 season three points ahead of Arsenal, who they hosted
      at Anfield on 26 May 1989. The game marked the end of a season of joy and grief for Liverpool. Six days earlier they had beaten their local
      rivals Everton in the FA Cup final, but their thoughts were still with the 97 people who died as a
      result of the Hillsborough disaster at their semi-final against Nottingham Forest on 15 April 1989<sup class="ref"><a href="#src-1">[1]</a><a href="#src-14">[14]</a></sup>. Liverpool's goal difference of +39 was four better than Arsenal's, so
      Arsenal had to win by at least two
      goals to claim their first league title in 18 years<sup class="ref"><a href="#src-1">[1]</a></sup>. Any other result, even a 1–0 defeat, would have given Liverpool the championship<sup class="ref"><a href="#src-1">[1]</a></sup>.
    </p>

    <p>
      When Alan Smith headed Arsenal in front after 53 minutes, the nerves set in, but Liverpool held on until
      stoppage time. Then Michael Thomas ran onto a flick-on from Smith, got past Steve Nicol and slipped the
      ball past the goalkeeper, Bruce Grobbelaar, to make it 2–0<sup class="ref"><a href="#src-1">[1]</a></sup>. Both clubs finished on 76 points with a goal difference of +37. While Liverpool had by far the best
      defence that year, conceding only 28 goals, Arsenal clinched the title thanks to their attack, scoring
      73 goals, more than anyone else. Under the old rule used until 1976, however, Liverpool's goal average of 2.32
      would have been well ahead of Arsenal's 2.03, and they would have been champions.
    </p>

    <GoalsChart features="tooltip" league={TOP} view="?season=1988-89&zoom=0.75,2.2,0.65,1.85&pin=1988-89:arsenal,1988-89:liverpool" height="440px">
      <b>Figure 5.</b> The First Division in 1988/89. Arsenal and Liverpool have the same number of points and the same goal
      difference. Arsenal won on goals scored, whereas Liverpool would have won on goal average.
    </GoalsChart>

    <p>Find out for yourself how your own team's seasons compare with those of champions and relegated sides using <a href={at('/tools/sports/goalsforagainst/')}>the tool here</a>.</p>
  </section>

  <footer>
    <p class="sources-title">Sources</p>
    <ol class="sources">
      <li id="src-1"><a href="https://en.wikipedia.org/wiki/Liverpool_0%E2%80%932_Arsenal_(1989)">Liverpool 0–2 Arsenal (1989)</a>, Wikipedia.</li>
      <li id="src-2"><a href="https://beyondthelastman.com/2023/05/24/by-the-laws-of-averages-eight-decades-of-the-goal-average-rule/">By the Laws of Averages: Eight Decades of the Goal Average Rule</a>, Beyond the Last Man, 2023.</li>
      <li id="src-3"><a href="https://en.wikipedia.org/wiki/Goal_difference">Goal difference</a>, Wikipedia.</li>
      <li id="src-4"><a href="https://en.wikipedia.org/wiki/1976%E2%80%9377_Football_League">1976–77 Football League</a>, Wikipedia.</li>
      <li id="src-5"><a href="https://en.wikipedia.org/wiki/1923%E2%80%9324_Cardiff_City_F.C._season">1923–24 Cardiff City F.C. season</a>, Wikipedia.</li>
      <li id="src-6"><a href="https://www.footballsite.co.uk/Statistics/Seasons/1923-24/Div21923-24.htm">Second Division 1923/24</a>, Football Site.</li>
      <li id="src-7"><a href="https://en.wikipedia.org/wiki/1926%E2%80%9327_Manchester_City_F.C._season">1926–27 Manchester City F.C. season</a>, Wikipedia.</li>
      <li id="src-8"><a href="https://pompeyhistory.org/entity/4095961-sat-may-7-1927-pompey-5-1-preston-north-end">Sat May 7, 1927: Pompey 5–1 Preston North End</a>, Pompey History Society.</li>
      <li id="src-9"><a href="https://en.wikipedia.org/wiki/Willie_Haines">Willie Haines</a>, Wikipedia.</li>
      <li id="src-10"><a href="https://en.wikipedia.org/wiki/Steel_City_derby">Steel City derby</a>, Wikipedia.</li>
      <li id="src-11"><a href="https://en.wikipedia.org/wiki/1949%E2%80%9350_in_English_football">1949–50 in English football</a>, Wikipedia.</li>
      <li id="src-12"><a href="https://www.wsc.co.uk/?p=3457">Gary Howard looks back at the 1949-50 Division Two season</a>, When Saturday Comes.</li>
      <li id="src-13"><a href="https://en.wikipedia.org/wiki/1949%E2%80%9350_Tottenham_Hotspur_F.C._season">1949–50 Tottenham Hotspur F.C. season</a>, Wikipedia.</li>
      <li id="src-14"><a href="https://en.wikipedia.org/wiki/Hillsborough_disaster">Hillsborough disaster</a>, Wikipedia.</li>
    </ol>
  </footer>
</article>
</main>
