// Data loader: optimized basemap layers (issue #8).
//
// The raw geo files cover all of Ottawa and Gatineau and carry attributes we
// don't use. This loader:
// - keeps only features that fall within (a padded version of) the area where
//   FLEX cars were observed, which is the area the maps zoom to
// - drops every property except the ones the maps use
// - rounds coordinates to five decimal places (about one metre)
// and bundles every layer into one file.
//
// Framework caches loader output. After updating the raw data, run
// `npm run clean` so this runs again.

import {readFileSync} from "node:fs"
import {tsvParse} from "d3-dsv"
import {geoBounds} from "d3-geo"
import * as shapefile from "shapefile"

import {RAW_OBSERVATIONS_PATH} from "../lib/constants.js"

// Share of the observed extent to add on each side, so features near the
// edges of each map (which has an inset around the observations) stay in.
const PADDING = 0.25

const layers = {
  wards: {path: "src/data/ottawa.ca/wards_2022_to_2026-optim.geojson"},
  ons_neighbourhoods: {path: "src/data/ottawa.ca/ons_boundaries.shp"},
  roads: {path: "src/data/ottawa.ca/Road_Centrelines_simplify_25.shp"},
  voie_publique: {path: "src/data/gatineau.ca/VOIE_PUBLIQUE.shp"},
  residential_parking_zones: {path: "src/data/ottawa.ca/residential_parking_zones.geojson"},
  residential_parking_roads: {path: "src/data/ottawa.ca/residential_parking_roads.geojson", properties: ["Parking_Regulations"]}
}

// Extent of the observed parking locations.
const observations = tsvParse(readFileSync(RAW_OBSERVATIONS_PATH, "utf-8"))
let [west, south, east, north] = [Infinity, Infinity, -Infinity, -Infinity]
for (const d of observations) {
  const lon = +d.Longitude
  const lat = +d.Latitude
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || lon === 0 || lat === 0) continue
  if (lon < west) west = lon
  if (lon > east) east = lon
  if (lat < south) south = lat
  if (lat > north) north = lat
}
const padLon = (east - west) * PADDING
const padLat = (north - south) * PADDING
const bbox = [west - padLon, south - padLat, east + padLon, north + padLat]

const intersectsBbox = (feature) => {
  if (!feature.geometry) return false
  const [[w, s], [e, n]] = geoBounds(feature)
  return e >= bbox[0] && w <= bbox[2] && n >= bbox[1] && s <= bbox[3]
}

const round = (coordinates) => typeof coordinates[0] === "number"
  ? coordinates.map(c => Math.round(c * 1e5) / 1e5)
  : coordinates.map(round)

const readLayer = async (path) => path.endsWith(".shp")
  ? shapefile.read(path)
  : JSON.parse(readFileSync(path, "utf-8"))

const basemap = {}

for (const [name, {path, properties = []}] of Object.entries(layers)) {
  const collection = await readLayer(path)
  basemap[name] = {
    type: "FeatureCollection",
    features: collection.features
      .filter(intersectsBbox)
      .map(feature => ({
        type: "Feature",
        properties: Object.fromEntries(properties.map(key => [key, feature.properties?.[key] ?? null])),
        geometry: feature.geometry.coordinates
          ? {...feature.geometry, coordinates: round(feature.geometry.coordinates)}
          : feature.geometry
      }))
  }
}

process.stdout.write(JSON.stringify(basemap))
