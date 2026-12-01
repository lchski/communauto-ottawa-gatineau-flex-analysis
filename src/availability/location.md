---
title: "Availability: How easily could you get a car?"
---

```js
import {formatDate, formatPercent, sparkbar} from '../lib/helpers.js'
import {flex_observations} from '../data/communauto.js'
```

# Availability: How easily could you get a car?

Curious about cars near you, or another location of interest? Enter its latitude and longitude below (right-click on Google Maps to get those values), and decide how big your radius of interest around that location is. (By default, it’s centred on everyone’s favourite, the Museum of Nature.)

<small>Your chosen location of interest doesn’t get transmitted anywhere—all the calculations are done locally, on your device.</small>

```js
import {flex_observations_stopovers_geo} from '../data/communauto.js'
import {basemap_components, plot_parking_observations} from '../lib/maps.js'
import {poi_summary, poi_availability_chart, poi_circles} from '../lib/charts.js'
import {debounce} from '../lib/inputs.js'
```

```js
const position_of_interest = Inputs.form({ // uses Museum of Nature as default location
  latitude: Inputs.number({label: "Latitude", placeholder: 45.41283, value: 45.41283}),
  longitude: Inputs.number({label: "Longitude", placeholder: -75.68865, value: -75.68865}),
  radius: Inputs.number({label: "Radius (metres)", placeholder: 500, value: 500, min: 1}),
})

display(position_of_interest)
```

```js
const poi = debounce(position_of_interest)
```

```js
const poi_stats = poi_summary(flex_observations, poi)
```

```js
poi_availability_chart(poi_stats, {width})
```

Of the ${poi_stats.n_observations.toLocaleString()} parked FLEX car observations, ${poi_stats.n_observations_near.toLocaleString()} have been within ${poi.radius.toLocaleString()} metres of your point of interest.

Of the ${poi_stats.hours_total.length.toLocaleString()} hours when parked FLEX cars have been observed, you could find a car within ${poi.radius.toLocaleString()} metres of your point of interest **${poi_stats.pct_hours_near}% of the time**. If you went a bit wider, you could find a car within ${(poi.radius * 2).toLocaleString()} metres **${poi_stats.pct_hours_near_doubled}% of the time**.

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
    ...poi_circles(poi)
  ]
})
```
