// Charts shared between pages (ported from the original notebook).

import * as Plot from "npm:@observablehq/plot"
import * as aq from "npm:arquero"

import {availability_by_hour} from "./observations.js"
import {observations_within_radius, geojson_circle} from "./geo.js"
import {wallClock, withWallClock, formatWallClockHour} from "./time.js"

// Time axes show Eastern time for every viewer; see wallClock() in time.js.
const easternTimeAxis = {label: "Date", type: "utc"}
const easternHourTip = {format: {x: formatWallClockHour}}

// Number of parked (available) cars at each hourly scrape.
export const hourly_availability_chart = (observations, {width} = {}) => Plot.plot({
  width,
  title: "Parked Communauto FLEX cars in Ottawa/Gatineau",
  y: {
    label: "Number of parked (available) cars",
    grid: true
  },
  x: easternTimeAxis,
  marks: [
    Plot.ruleY([0]),
    Plot.line(withWallClock(availability_by_hour(observations), "timestamp_normalized"), {
      x: "timestamp_normalized",
      y: "count",
      tip: easternHourTip
    })
  ]
})

// Distribution of how long cars stayed parked, from one row per parking event.
export const parking_duration_chart = (stopovers, {width} = {}) => Plot.plot({
  title: "How long Communauto FLEX cars are parked in Ottawa/Gatineau",
  subtitle: "Cut off at four days (96 hours)",
  caption:
    "Cars parked for longer than 36 hours are eligible for a 30-minute relocation credit.",
  width,
  x: {
    label: "Hours parked"
  },
  y: {
    percent: true
  },
  marks: [
    Plot.ruleY([0]),
    Plot.rectY(
      stopovers.filter(d => d.LastUse <= 96),
      Plot.binX({ y: "proportion", interval: 3 }, { x: "LastUse", tip: true })
    ),
    Plot.ruleX([36], {
      stroke: "blue",
      strokeDasharray: "1, 2",
      strokeDashoffset: 1
    }),
    Plot.textX(["Relocation credit (36+ hours)"], {
      x: 35.5, // slight offset from the rule at 36
      rotate: 90,
      fontSize: 12,
      textAnchor: "start",
      frameAnchor: "top"
    }),
    ...[[24, "One day"], [48, "Two days"], [72, "Three days"]].flatMap(([hours, label]) => [
      Plot.ruleX([hours], {
        stroke: "red",
        strokeDasharray: "1, 2",
        strokeDashoffset: 1
      }),
      Plot.textX([`${label} (${hours} hours)`], {
        x: hours - 0.5, // slight offset from the rule
        rotate: 90,
        fontSize: 12,
        textAnchor: "start",
        frameAnchor: "top"
      })
    ])
  ]
})

// Everything the point-of-interest charts and text need, for a
// {latitude, longitude, radius} position.
export function poi_summary(observations, poi) {
  const hours_total = availability_by_hour(observations)
  const near = observations_within_radius(observations, poi, poi.radius)
  const near_doubled = observations_within_radius(observations, poi, poi.radius * 2)
  const hours_near = availability_by_hour(near)
  const hours_near_doubled = availability_by_hour(near_doubled)

  return {
    poi,
    n_observations: observations.length,
    n_observations_near: near.length,
    hours_total,
    hours_near,
    pct_hours_near: hours_total.length === 0 ? 0 : Math.round(hours_near.length / hours_total.length * 100),
    pct_hours_near_doubled: hours_total.length === 0 ? 0 : Math.round(hours_near_doubled.length / hours_total.length * 100)
  }
}

export const poi_availability_chart = ({poi, hours_total, hours_near}, {width} = {}) => {
  const near_label = `Within ${poi.radius.toLocaleString()} metres of your point of interest`

  return Plot.plot({
    width,
    title: "Parked Communauto FLEX cars near your point of interest",
    y: {
      label: "Number of parked (available) cars",
      grid: true
    },
    x: easternTimeAxis,
    color: {
      legend: true
    },
    marks: [
      Plot.ruleY([0]),
      Plot.line(
        aq.from(hours_total)
          .join_left(
            hours_near.length === 0 ? aq.table({timestamp_normalized: [], count_near_poi: []}) : aq.from(hours_near).rename({count: 'count_near_poi'}),
            'timestamp_normalized'
          )
          .impute({ count_near_poi: () => 0 })
          .rename({count: 'Total available', count_near_poi: near_label})
          .fold(['Total available', near_label], {as: ['type', 'count']})
          .orderby('timestamp_normalized')
          .objects()
          .map(d => ({...d, timestamp_normalized: wallClock(d.timestamp_normalized)})),
        {
          x: "timestamp_normalized",
          y: "count",
          stroke: "type",
          tip: easternHourTip
        }
      )
    ]
  })
}

// Circles at the point of interest’s radius, and double that radius, for maps.
export const poi_circles = (poi) => [
  Plot.geo(geojson_circle(poi, poi.radius), {
    fill: "red",
    fillOpacity: 0.2,
    stroke: "currentColor",
    strokeOpacity: 0.1
  }),
  Plot.geo(geojson_circle(poi, poi.radius * 2), {
    fill: "red",
    fillOpacity: 0.1,
    stroke: "currentColor",
    strokeOpacity: 0.1
  })
]
