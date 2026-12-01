---
title: "Explore the latest data"
---

```js
import {formatDatetime} from './lib/helpers.js'
import {flex_observations as all_observations, observations_last_timestamp, days_in_data} from './data/communauto.js'
import {stopovers, unique_cars, observations_between} from './lib/observations.js'
import {observations_to_geojson} from './lib/geo.js'
import {basemap_components, plot_parking_observations} from './lib/maps.js'
import {hourly_availability_chart, parking_duration_chart, poi_summary, poi_availability_chart, poi_circles} from './lib/charts.js'
import {debounce} from './lib/inputs.js'
```

# Explore the latest data

This page visualizes usage of the FLEX service, using data on where FLEX cars are parked within the region. Unlike the rest of the site, it highlights where cars are parked _right now_ (as of the latest data), and lets you narrow everything to the dates you’re interested in.

The data was collected once an hour, starting at 11 AM on Saturday, October 18th. **Data was last updated at: ${formatDatetime(observations_last_timestamp)}.**

```js
const dates_input = Inputs.form({
  start: Inputs.date({label: "From", value: days_in_data[0], min: days_in_data[0], max: days_in_data.at(-1)}),
  end: Inputs.date({label: "To", value: days_in_data.at(-1), min: days_in_data[0], max: days_in_data.at(-1)})
})

display(dates_input)
```

```js
const dates_to_display = debounce(dates_input)
```

```js
// Inputs.date gives UTC midnight of the chosen day, so its ISO date is the day itself.
const toKey = (date, fallback) => date instanceof Date && !Number.isNaN(+date) ? date.toISOString().slice(0, 10) : fallback
const [date_start, date_end] = [toKey(dates_to_display.start, days_in_data[0]), toKey(dates_to_display.end, days_in_data.at(-1))].sort()

const flex_observations = observations_between(all_observations, date_start, date_end)
const flex_observations_filtered = stopovers(flex_observations, observations_last_timestamp)
const flex_observations_geo = observations_to_geojson(flex_observations_filtered)
const n_days = days_in_data.filter(d => d >= date_start && d <= date_end).length
```

Showing ${n_days.toLocaleString()} days of data: ${flex_observations.length.toLocaleString()} hourly observations of ${flex_observations_filtered.length.toLocaleString()} parking events.

```js
Plot.plot({
  title: "Current / historic: Parking locations of Communauto FLEX cars in Ottawa/Gatineau",
  subtitle: `Data last pulled at: ${formatDatetime(observations_last_timestamp)}`,
  projection: {
    type: "mercator",
    domain: flex_observations_geo,
    inset: 50
  },
  color: {
    legend: true,
    tickFormat: d => d ? "Current location" : "Past location"
  },
  marks: [
    ...basemap_components,
    plot_parking_observations(flex_observations_geo, {show_current: true}),
  ]
})
```

```js
hourly_availability_chart(flex_observations, {width})
```

```js
parking_duration_chart(flex_observations_filtered, {width})
```

## Car frequency by location

Curious about cars near you, or another location of interest? Enter its latitude and longitude below (right-click on Google Maps to get those values), and decide how big your radius of interest around that location is. (By default, it’s centred on everyone’s favourite, the Museum of Nature.)

<small>Your chosen location of interest doesn’t get transmitted anywhere—all the calculations are done locally, on your device.</small>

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
  title: "Current / historic: Parking locations of Communauto FLEX cars near your point of interest",
  subtitle: `Data last pulled at: ${formatDatetime(observations_last_timestamp)}`,
  projection: {
    type: "mercator",
    domain: flex_observations_geo,
    inset: 50
  },
  marks: [
    ...basemap_components,
    plot_parking_observations(flex_observations_geo, {show_current: true}),
    ...poi_circles(poi)
  ]
})
```

## Heatmaps: Where are cars parked, and for how long?

The first heatmap plots the parking locations of Communauto FLEX cars. It shades an area darker when cars are more commonly parked there—regardless of how long they’re parked.

```js
Plot.plot({
  title: "Heatmap: Parking locations of Communauto FLEX cars in Ottawa/Gatineau (frequency of cars parked)",
  subtitle: `Data last pulled at: ${formatDatetime(observations_last_timestamp)}`,
  projection: {
    type: "mercator",
    domain: flex_observations_geo,
    inset: 50
  },
  color: {
    scheme: "Greens"
  },
  marks: [
    ...basemap_components,
    Plot.density(flex_observations_filtered, {
      x: "Longitude",
      y: "Latitude",
      fill: "density",
      fillOpacity: 0.5,
      bandwidth: 20,
    }),
    plot_parking_observations(flex_observations_geo, {fill: "currentColor", fillOpacity: 0.2})
  ]
})
```

The second heatmap plots the same locations, but instead of just shading based on how _often_ cars are parked, it shades areas darker based on how _long_ they’re parked there: darker areas have had cars parked for longer periods of time, even if there may have been fewer cars parked there overall.

```js
Plot.plot({
  title: "Heatmap: Parking locations of Communauto FLEX cars in Ottawa/Gatineau (length of time parked)",
  subtitle: `Data last pulled at: ${formatDatetime(observations_last_timestamp)}`,
  projection: {
    type: "mercator",
    domain: flex_observations_geo,
    inset: 50
  },
  color: {
    scheme: "Greens"
  },
  marks: [
    ...basemap_components,
    Plot.density(flex_observations, {
      x: "Longitude",
      y: "Latitude",
      fill: "density",
      fillOpacity: 0.5,
      bandwidth: 20,
    }),
    plot_parking_observations(flex_observations_geo, {fill: "currentColor", fillOpacity: 0.2})
  ]
})
```

## Details by car

```js
const cars = unique_cars(flex_observations)
```

There have been ${cars.length} unique cars in service during the days you selected.

```js
const car_oi = view(Inputs.select(cars, {label: "Car number", format: d => d.toString()}))
```

```js
Plot.plot({
  title: `Current / historic: Parking locations of Communauto FLEX car ${car_oi} in Ottawa/Gatineau`,
  subtitle: `Data last pulled at: ${formatDatetime(observations_last_timestamp)}`,
  projection: {
    type: "mercator",
    domain: flex_observations_geo,
    inset: 50
  },
  marks: [
    ...basemap_components,
    plot_parking_observations(observations_to_geojson(flex_observations_filtered.filter(d => d.CarNo == car_oi)), {show_current: true}),
  ]
})
```
