// Geo helpers that don't need any map data loaded.

import * as d3 from "npm:d3"

const EARTH_RADIUS = 6371000 // metres

export const observations_to_geojson = (observations_to_convert) => ({
	type: "FeatureCollection",
	features: observations_to_convert.map(observation => ({
		type: "Feature",
		geometry: {
			type: "Point",
			coordinates: [observation.Longitude, observation.Latitude]
		},
		properties: {
			...observation
		}
	}))
})

// Observations within `radius` metres of a {latitude, longitude} position.
export function observations_within_radius(observations, position, radius) {
	const centre = [position.longitude, position.latitude]
	return observations.filter(obs =>
		d3.geoDistance(centre, [obs.Longitude, obs.Latitude]) * EARTH_RADIUS <= radius
	)
}

// GeoJSON circle of `radius` metres around a {latitude, longitude} position.
export const geojson_circle = (position, radius) => d3.geoCircle()
	.center([position.longitude, position.latitude])
	.radius(radius / EARTH_RADIUS * (180 / Math.PI))() // metres to degrees
