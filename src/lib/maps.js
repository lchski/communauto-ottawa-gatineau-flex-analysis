import {FileAttachment} from "observablehq:stdlib"
import * as Plot from "npm:@observablehq/plot";

import {formatDatetime} from './helpers.js';

export {observations_to_geojson} from './geo.js'

// All basemap layers, trimmed to the area we map by the data loader in
// ../data/basemap.json.js (issue #8).
const basemap = await FileAttachment("../data/basemap.json").json()

const {
	wards,
	ons_neighbourhoods,
	roads,
	voie_publique,
	residential_parking_zones: ottawa_residential_parking_zones,
	residential_parking_roads: ottawa_residential_parking_roads
} = basemap

export const basemap_components = [
    Plot.geo(wards, {strokeWidth: 0.3}),
    Plot.geo(ons_neighbourhoods, {strokeWidth: 0.2}),
    Plot.geo(roads, {strokeWidth: 0.15}),
    Plot.geo(voie_publique, {strokeWidth: 0.15}),
]

export const parkingmap_components = [
	Plot.geo(ottawa_residential_parking_zones, {strokeDasharray: "3,5", strokeOpacity: 0.5}),
	Plot.geo(
		ottawa_residential_parking_roads.features.filter(d => d.properties.Parking_Regulations !== 3), // 3 seems to be "no parking for permit holders", 1 and 2 both "parking permit okay"
		{
			strokeOpacity: 0.2,
			stroke: "green"
		}
	)
]

// Set `show_current` to add a "Current location" line to the tooltip, for
// data where `isCurrent` is meaningful (the explorer page, issue #9).
export const plot_parking_observations = (observations_to_plot, options = {}) => {
	const {fill = "isCurrent", fillOpacity = 1, show_current = false} = options

	return Plot.geo(observations_to_plot, {
		fill,
		fillOpacity,
		channels: {
			car: {
				label: "Car #",
				value: d => `${d.properties.CarNo}`,
			},
			parked_at: {
				label: "Parked at",
				value: d => formatDatetime(d.properties.LastUseDate),
			},
			last_seen: {
				label: "Last seen",
				value: d => formatDatetime(d.properties.timestamp),
			},
			...(show_current ? {
				is_current: {
					label: "Current location (approx)",
					value: d => d.properties.isCurrent ? `✅` : `❌`,
				}
			} : {}),
			hours_parked: {
				label: "Hours parked (approx)",
				value: d => d.properties.LastUse
			}
		},
		tip: {
			format: {
				fill: false,
				x: false,
				y: false,
				symbol: false
			}
		}
	})
}
