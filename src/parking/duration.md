---
title: "Parking: How long were cars parked?"
---

```js
import {flex_observations, flex_observations_stopovers, flex_observations_stopovers_geo} from '../data/communauto.js'
import {basemap_components, plot_parking_observations} from '../lib/maps.js'
import {parking_duration_chart} from '../lib/charts.js'
```

# Parking: How long were cars parked?

<div class="note">This page is a placeholder for charts ported from the original notebook. The write-up is still to come.</div>

```js
parking_duration_chart(flex_observations_stopovers, {width})
```

This heatmap plots parking locations, but instead of just shading based on how _often_ cars are parked, it shades areas darker based on how _long_ they’re parked there: darker areas have had cars parked for longer periods of time, even if there may have been fewer cars parked there overall.

```js
Plot.plot({
  title: "Heatmap: Parking locations of Communauto FLEX cars in Ottawa/Gatineau (length of time parked)",
  projection: {
    type: "mercator",
    domain: flex_observations_stopovers_geo,
    inset: 50
  },
  color: {
    scheme: "Greens"
  },
  marks: [
    ...basemap_components,
    Plot.density(flex_observations, { // every hourly observation, so longer stays weigh more
      x: "Longitude",
      y: "Latitude",
      fill: "density",
      fillOpacity: 0.5,
      bandwidth: 20,
    }),
    plot_parking_observations(flex_observations_stopovers_geo, {fill: "currentColor", fillOpacity: 0.05})
  ]
})
```
