# Vendored libraries

Bundled locally so the app loads nothing from other servers. Built with esbuild
(`--bundle --format=esm --minify`) from these npm packages. Their license texts are in `licenses/`.

| File | Package | License |
|---|---|---|
| d3.js | d3-geo 3.1.2 (+ d3-array), d3-interpolate 3.0.2 (+ d3-color) | ISC |
| topojson.js | topojson-client 3.1.0 | ISC |
| gifenc.js | gifenc 1.0.3 | MIT |
| mp4-muxer.js | mp4-muxer 5.2.2 | MIT |
| ../data/countries-*.json | world-atlas 2.0.2 (Natural Earth, public domain) | ISC |
