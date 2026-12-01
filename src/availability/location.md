---
title: "Availability: How easily could you get a car?"
---

```js
import {formatDate, formatPercent, sparkbar} from '../lib/helpers.js'
import {flex_observations} from '../data/communauto.js'
```

```js
const poi_debounced = position_of_interest

function getObservationsWithinRadius(observations, positionOfInterest, radiusAroundPosition) {
  // d3.geoDistance returns distance in radians, convert to meters
  const earthRadius = 6371000 // Earth's radius in meters
  
  return observations.filter(obs => {
    // d3.geoDistance expects [longitude, latitude] format
    const distance = d3.geoDistance(
      [positionOfInterest.longitude, positionOfInterest.latitude],
      [obs.Longitude, obs.Latitude]
    ) * earthRadius
    
    return distance <= radiusAroundPosition
  })
}

function createGeoJSONCircle(positionOfInterest, radiusAroundPosition) {
  // Create a circle generator
  const circle = d3.geoCircle()
    .center([positionOfInterest.longitude, positionOfInterest.latitude])
    .radius(radiusAroundPosition / 6371000 * (180 / Math.PI)) // Convert meters to degrees
  
  // Generate the circle as GeoJSON
  return circle()
}
```

```js
const flex_observations_near_poi = getObservationsWithinRadius(flex_observations, poi_debounced, poi_debounced.radius)

const flex_observations_near_poi_summary = flex_observations_near_poi.length === 0 ? [] : aq.from(flex_observations_near_poi)
  .groupby('timestamp')
  .count({as: 'count_near_poi'})
//   .objects()
//   .map(d => ({
//     ...d,
//     timestamp_normalized: new Date(`${d.timestamp.slice(0, 13)}:00`)
//   }))

const flex_observations_near_poi_doubled_radius = getObservationsWithinRadius(flex_observations, poi_debounced, poi_debounced.radius * 2)

const flex_observations_near_poi_doubled_radius_summary = flex_observations_near_poi_doubled_radius.length === 0 ? [] : aq.from(flex_observations_near_poi_doubled_radius)
  .groupby('timestamp')
  .count({as: 'count_near_poi'})
  .objects()
//   .map(d => ({
//     ...d,
//     timestamp_normalized: new Date(`${d.timestamp.slice(0, 13)}:00`)
//   }))
```

# Availability: How easily could you get a car?

Curious about cars near you, or another location of interest? Enter its latitude and longitude below (right-click on Google Maps to get those values), and decide how big your radius of interest around that location is. (By default, it’s centred on everyone’s favourite, the Museum of Nature.)

<small>Your chosen location of interest doesn’t get transmitted anywhere—all the calculations are done locally, on your device.</small>

```js
const position_of_interest = view(Inputs.form({ // uses Museum of Nature as default location
  latitude: Inputs.number({label: "Latitude", placeholder: 45.41283, value: 45.41283}),
  longitude: Inputs.number({label: "Longitude", placeholder: -75.68865, value: -75.68865}),
  radius: Inputs.number({label: "Radius (metres)", placeholder: 500, value: 500}),
}))
```

```js
import {flex_observations_stopovers_geo} from '../data/communauto.js'
import {basemap_components, plot_parking_observations} from '../lib/maps.js'
import {poi_summary, poi_availability_chart, poi_circles} from '../lib/charts.js'
```

```js
const poi_stats = poi_summary(flex_observations, poi_debounced)
```

```js
poi_availability_chart(poi_stats, {width})
```

Of the ${poi_stats.n_observations.toLocaleString()} parked FLEX car observations, ${poi_stats.n_observations_near.toLocaleString()} have been within ${poi_debounced.radius.toLocaleString()} metres of your point of interest.

Of the ${poi_stats.hours_total.length.toLocaleString()} hours when parked FLEX cars have been observed, you could find a car within ${poi_debounced.radius.toLocaleString()} metres of your point of interest **${poi_stats.pct_hours_near}% of the time**. If you went a bit wider, you could find a car within ${(poi_debounced.radius * 2).toLocaleString()} metres **${poi_stats.pct_hours_near_doubled}% of the time**.

```js
Plot.plot({
  title: "Parking locations of Communauto FLEX cars near your point of interest",
  projection: {
    type: "mercator",
    domain: flex_observations_stopovers_geo,
    inset: 50
  },
  marks: [
    ...basemap_components,
    plot_parking_observations(flex_observations_stopovers_geo, {fill: "currentColor", fillOpacity: 0.25}),
    ...poi_circles(poi_debounced)
  ]
})
```
