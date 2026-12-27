// Passengers carried by the Subway, in millions a year. A year here is the one it starts in: 1899 is 1899/1900.

/** Before 1970, only some years have a known figure. They come from the study by Pooley and Turnbull (its table 6, after the
 *  Corporation's annual reports), except 1936, 1939 and 1948, which are from Scottish Trains; 1936 and 1939 are years to 31 May.
 *  1970 to 1975 are measured from the graph of actual traffic in the Glasgow Rail Impact Study (its figure 7), and 1976 is its
 *  "about 10M by the time of its closure in 1977". */
export const early: [year: number, millions: number][] = [
  [1899, 13.7], [1904, 16.3], [1909, 15.1], [1914, 14.8], [1919, 11.0], [1924, 20.0], [1929, 19.9], [1934, 14.4], [1936, 21.5],
  [1939, 26.7], [1940, 17.1], [1946, 36.5], [1948, 37.1], [1949, 37.3], [1956, 33.5], [1964, 20.0], [1969, 23.0], [1970, 16.5],
  [1971, 15.0], [1972, 13.8], [1973, 13.2], [1974, 12.1], [1975, 11.0], [1976, 10]
];

/** Every year from 1980/81 on. Up to 2003/04 from the Department for Transport (1980 and 1981 from its table TSGB0102, the others
 *  from LRT9902), then from Transport Scotland,
 *  whose table leaves out 2003/04 and has the years before it in the wrong columns. */
export const later: [year: number, millions: number][] = [
  9.8, 10.6, 11.8, 12.3, 12.7, 13.1, 13.7, 13.6, 13.6, 13.5, 13.7, 13.6, 13.5, 14.3, 14.7, 14.3, 13.7, 14.1, 14.6, 14.7, 14.4, 13.8, 13.4, 13.3,
  13.3, 13.2, 13.2, 14.4, 14.1, 13.1, 13.0, 12.9, 12.6, 12.7, 13.0, 12.7, 11.4, 12.7, 13.1, 12.7, 2.5, 8.0, 11.9, 13.4, 13.0
].map((millions, i) => [1980 + i, millions]);
