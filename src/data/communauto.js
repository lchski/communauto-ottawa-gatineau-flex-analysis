import {FileAttachment} from "observablehq:stdlib"
import * as d3 from "npm:d3"

import {easternDateKey, easternDay, formatMonthYear} from "../lib/time.js"
import {stopovers} from "../lib/observations.js"
import {observations_to_geojson} from "../lib/geo.js"

// Cleaned by the data loader in flex-observations.csv.js (issue #3). Both
// timestamps are ISO 8601 UTC there, so typed parsing gets them right (issue #5).
const flex_observations_clean = await FileAttachment("./flex-observations.csv").csv({typed: true})

// Eastern day boundaries are the same for every observation in a given hour,
// so compute them once per hour instead of once per row.
const days_by_hour = new Map()
const dayOf = (hour) => {
    let day = days_by_hour.get(+hour)
    if (!day) days_by_hour.set(+hour, day = {datestamp: easternDay(hour), datekey: easternDateKey(hour)})
    return day
}

export const flex_observations = flex_observations_clean
    .map(d => {
        const timestamp_normalized = d3.utcHour.floor(d.timestamp)
        return {
            ...d,
            ...dayOf(timestamp_normalized),
            timestamp_normalized
        }
    })

export const observations_first_timestamp = d3.min(flex_observations, d => d.timestamp)

export const observations_last_timestamp = d3.max(flex_observations, d => d.timestamp)

// e.g., "October 2025–April 2026", for chart subtitles
export const report_period = `${formatMonthYear(observations_first_timestamp)}–${formatMonthYear(observations_last_timestamp)}`

// Distinct Eastern calendar days with observations, as "YYYY-MM-DD" strings.
export const days_in_data = [...new Set(flex_observations.map(d => d.datekey))].sort()

export const flex_observations_stopovers = stopovers(flex_observations)

export const flex_observations_stopovers_geo = observations_to_geojson(flex_observations_stopovers)
