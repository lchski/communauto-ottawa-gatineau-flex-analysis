# Communauto FLEX in Ottawa: The first six months

This is an [Observable Framework](https://observablehq.com/framework/) app. To install the required dependencies, run:

```
npm install
```

Then, to start the local preview server, run:

```
npm run dev
```

Then visit <http://localhost:3000> to preview the app.

## Data

The raw data isn’t committed. Put these files in place before running or building the site:

- `src/data/communauto/flex-location-observations.tsv` (the scraped FLEX observations)
- `src/data/ottawa.ca/`: `Road_Centrelines_simplify_25.shp`, `ons_boundaries.shp`, `wards_2022_to_2026-optim.geojson`, `residential_parking_zones.geojson`, `residential_parking_roads.geojson`
- `src/data/gatineau.ca/VOIE_PUBLIQUE.shp`

Two data loaders turn these into what the pages load:

- `src/data/flex-observations.csv.js` drops unused fields and erroneous rows, and normalizes both timestamps to UTC (`LastUseDate` is Eastern time in the raw data).
- `src/data/basemap.json.js` trims the map layers to the area the maps show and drops unused attributes.

Framework caches loader output, and only reruns a loader when the loader itself changes. **After updating any raw data, run `npm run clean`** so the loaders pick it up.

Dates and times are binned and shown in Eastern time (`America/Toronto`), wherever the viewer is; see `src/lib/time.js`.

For more, see <https://observablehq.com/framework/getting-started>.

## Command reference

| Command           | Description                                              |
| ----------------- | -------------------------------------------------------- |
| `npm install`            | Install or reinstall dependencies                        |
| `npm run dev`        | Start local preview server                               |
| `npm run build`      | Build your static site, generating `./dist`              |
| `npm run deploy`     | Deploy your app to Observable                            |
| `npm run clean`      | Clear the local data loader cache                        |
| `npm run observable` | Run commands like `observable help`                      |
