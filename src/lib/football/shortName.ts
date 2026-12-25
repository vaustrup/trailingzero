// Short team names for the "Team Season" labels on highlighted marks (the tooltip keeps full names).
// A hand-picked name wins; otherwise names over 13 characters lose club-type prefixes, "Calcio",
// a trailing "FC" and founding years. If two teams in one league would end up with the same short
// name, both keep their full name.

const SHORT: Record<string, string> = {
  // England
  'Wolverhampton Wanderers': 'Wolves', 'Brighton & Hove Albion': 'Brighton', 'West Bromwich Albion': 'West Brom',
  'Manchester United': 'Man Utd', 'Manchester City': 'Man City', 'Tottenham Hotspur': 'Spurs',
  'Queens Park Rangers': 'QPR', 'Sheffield Wednesday': 'Sheff Wed', 'Sheffield United': 'Sheff Utd',
  'Nottingham Forest': "Nott'm Forest", 'Newcastle United': 'Newcastle', 'West Ham United': 'West Ham',
  'Huddersfield Town': 'Huddersfield', 'Peterborough United': 'Peterborough', 'Middlesbrough Ironopolis': 'Ironopolis',
  'Bradford Park Avenue': 'Bradford PA', 'Preston North End': 'Preston', 'Glossop North End': 'Glossop',
  'Gainsborough Trinity': 'Gainsborough', 'Milton Keynes Dons': 'MK Dons', 'Northwich Victoria': 'Northwich',
  'New Brighton Tower': 'New Brighton', 'Charlton Athletic': 'Charlton', 'Colchester United': 'Colchester',
  'Scunthorpe United': 'Scunthorpe', 'Wycombe Wanderers': 'Wycombe', 'Northampton Town': 'Northampton',
  'Burton Wanderers': 'Burton', 'Cambridge United': 'Cambridge Utd', 'Bolton Wanderers': 'Bolton',
  'Blackburn Rovers': 'Blackburn', 'Stockport County': 'Stockport', 'Doncaster Rovers': 'Doncaster',
  'Southend United': 'Southend', 'Hereford United': 'Hereford', 'Oldham Athletic': 'Oldham',
  'AFC Bournemouth': 'Bournemouth', 'Carlisle United': 'Carlisle', 'Plymouth Argyle': 'Plymouth',
  'Birmingham City': 'Birmingham', 'Shrewsbury Town': 'Shrewsbury', 'Tranmere Rovers': 'Tranmere',
  'Crewe Alexandra': 'Crewe', 'Mansfield Town': 'Mansfield', 'Newport County': 'Newport', 'Wigan Athletic': 'Wigan',
  'Leicester City': 'Leicester', 'Walsall Town Swifts': 'Walsall', 'Chesterfield Town': 'Chesterfield', 'Accrington F.C.': 'Accrington', 'Rotherham United': 'Rotherham Utd',
  // Germany
  'Borussia Mönchengladbach': 'Gladbach', 'Borussia Dortmund': 'Dortmund', 'Borussia Neunkirchen': 'Neunkirchen',
  'Bayer 04 Leverkusen': 'Leverkusen', 'Bayer 05 Uerdingen': 'Uerdingen', 'KFC Uerdingen 05': 'KFC Uerdingen', 'FC Bayern München': 'Bayern',
  'Eintracht Frankfurt': 'Frankfurt', 'Eintracht Braunschweig': 'Braunschweig', 'Eintracht Bad Kreuznach': 'Bad Kreuznach',
  'Eintracht Trier': 'Trier', 'Fortuna Düsseldorf': 'Düsseldorf', 'Arminia Bielefeld': 'Bielefeld',
  'Alemannia Aachen': 'Aachen', 'Kickers Offenbach': 'Offenbach', 'Tennis Borussia Berlin': 'TeBe Berlin',
  'Viktoria Aschaffenburg': 'Aschaffenburg', 'HSV Barmbek-Uhlenhorst': 'Barmbek-Uhlenhorst', 'SV Röchling Völklingen': 'Völklingen',
  'BSV Stahl Brandenburg': 'Stahl Brandenburg', 'Olympia Wilhelmshaven': 'Wilhelmshaven',
  'Rot-Weiss Lüdenscheid': 'RW Lüdenscheid', 'Rot-Weiß Oberhausen': 'RW Oberhausen', 'Rot-Weiss Essen': 'RW Essen',
  'Rot-Weiss Erfurt': 'RW Erfurt', 'Rot Weiss Ahlen': 'RW Ahlen', 'Schwarz-Weiss Essen': 'SW Essen',
  'Sportfreunde Siegen': 'Siegen', 'SV Waldhof Mannheim': 'Waldhof', 'SV Chio Waldhof Mannheim': 'Chio Waldhof', 'SV Wehen Wiesbaden': 'Wehen Wiesbaden',
  'Wacker Burghausen': 'Burghausen', 'Energie Cottbus': 'Cottbus', 'Erzgebirge Aue': 'Aue', 'Jahn Regensburg': 'Regensburg',
  'Westfalia Herne': 'Herne', 'Wormatia Worms': 'Worms', 'TSV 1860 München': '1860 München', 'TSG 1899 Hoffenheim': 'Hoffenheim', 'SV Werder Bremen': 'Werder Bremen',
  // France
  'Association Sportive Avignonaise': 'Avignon', 'Stade Olympique Montpellierain': 'SO Montpellier',
  'Olympique Lillois Lille': 'Olympique Lillois', 'Racing Club de France': 'Racing Paris', 'Evian Thonon Gaillard': 'Evian TG',
  'Olympique Charleville': 'Charleville', 'AS Troyes-Savinienne': 'Troyes', 'Paris Saint-Germain': 'PSG',
  'Olympique Marseille': 'Marseille', 'Girondins Bordeaux': 'Bordeaux', 'CO Roubaix-Tourcoing': 'Roubaix-Tourcoing', 'Toulouse FC (1937–67)': 'Toulouse 1937–67',
  'Racing Club de Paris': 'Racing Paris', 'Racing Pierrots Strasbourg-Meinau': 'RP Strasbourg', 'Stade Français-Red Star': 'SF-Red Star',
  'US Valenciennes-Anzin': 'Valenciennes', 'AS Béziers (1911–90)': 'Béziers 1911–90', 'Montpellier Paillade SC': 'Montpellier PSC',
  'Excelsior Roubaix': 'Roubaix', 'Chamois Niortais': 'Niort', 'Grenoble Foot 38': 'Grenoble', 'Clermont Foot 63': 'Clermont',
  'Montpellier HSC': 'Montpellier', 'Nîmes Olympique': 'Nîmes', 'Olympique Lyon': 'Lyon', 'Olympique Alès': 'Alès',
  'SC Fives Lille': 'Fives',
  // Spain
  'RC Deportivo La Coruña': 'Deportivo', 'Gimnàstic de Tarragona': 'Gimnàstic', 'Arenas Club de Getxo': 'Arenas Getxo',
  'Recreativo de Huelva': 'Recreativo', 'Racing de Santander': 'Racing', 'Sporting de Gijón': 'Sporting Gijón',
  'Albacete Balompié': 'Albacete', 'RC Celta de Vigo': 'Celta', 'Deportivo Alavés': 'Alavés', 'Athletic Bilbao': 'Athletic',
  'Atlético Madrid': 'Atlético', 'Real Valladolid': 'Valladolid', 'Rayo Vallecano': 'Rayo', 'Atlético de Bilbao': 'Atlético Bilbao', 'Gimnástico de Tarragona': 'Gimnástico', 'Unión Club de Irún': 'Unión Club',
  // Portugal
  'Vitória de Guimarães': 'Guimarães', 'Vitória de Setúbal': 'Setúbal', 'Estrela da Amadora': 'Estrela', 'Estrela da Amadora (1932–2011)': 'Estrela 1932–2011',
  'Académico de Viseu': 'Académico Viseu', 'Paços de Ferreira': 'Paços Ferreira', 'Naval 1º de Maio': 'Naval',
  'União da Madeira': 'União Madeira', 'União de Leiria': 'Leiria',
  // Italy
  'SPAL 1907 Ferrara': 'SPAL', 'Unione Triestina': 'Triestina', 'Virtus Lanciano': 'Lanciano', 'Alzano Virescit': 'Alzano',
  'Fidelis Andria': 'Andria', 'Virtus Entella': 'Entella', 'A.C.R. Messina': 'Messina',
  // Netherlands
  'Sportclub Enschede': 'Enschede', 'Roda JC Kerkrade': 'Roda JC', 'Rapid JC Heerlen': 'Rapid JC', 'Heracles Almelo': 'Heracles',
  'RBC Roosendaal': 'RBC', 'Fortuna Sittard': 'Fortuna', 'Sparta Rotterdam': 'Sparta', "VV Alkmaar '54": "Alkmaar '54"
};

const PREFIX = /^(?:1\. FC|1\. FSV|FC|SV|SC|AS|AC|SS|US|RC|CF|ACF|TSV|TSG|SpVgg|SG|SSV|BSV|DSC|ESV|MTV|OSC|LB|FV|TuS|Calcio)\s+/;

function rule(t: string): string {
  if (SHORT[t]) return SHORT[t];
  if (t.length <= 13) return t;
  const s = t.replace(PREFIX, '').replace(/\s+\d{2,4}(?=\s|$)/g, '').replace(/\s+(?:Calcio|FC)$/, '').trim();
  return s || t;
}

/** Short name per team for one league's teams; clashing short names fall back to the full names.
 *  `earlier`: [earlier name, club]; these keep the full name if the short one belongs to another club. */
export function shortNames(teams: string[], earlier: [string, string][] = []): Map<string, string> {
  const cand = new Map(teams.map((t) => [t, rule(t)]));
  const count = new Map<string, number>();
  for (const s of cand.values()) count.set(s, (count.get(s) ?? 0) + 1);
  const out = new Map(teams.map((t) => [t, count.get(cand.get(t)!)! > 1 ? t : cand.get(t)!]));
  const owner = new Map([...cand].map(([t, s]) => [s, t]));
  for (const [n, club] of earlier) if (!out.has(n)) out.set(n, (owner.get(rule(n)) ?? club) === club ? rule(n) : n);
  return out;
}
