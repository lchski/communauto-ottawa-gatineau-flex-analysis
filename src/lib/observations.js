// Reusable derivations of the FLEX observations dataset (issue #7).

import * as d3 from "npm:d3"
import * as aq from "npm:arquero"

import {easternWeek} from "./time.js"

// One row per parking event ("stopover"): the last observation of each car
// at each `LastUseDate`. Pass the latest timestamp in the data to flag the
// stopovers that are still current (for the explorer page, issue #9).
export const stopovers = (observations, last_timestamp = null) => aq.from(observations)
    .orderby('timestamp')
    .groupby('CarNo', 'LastUseDate')
    .slice(-1)
    .objects()
    .map(d => ({
        ...d,
        isCurrent: last_timestamp !== null && +d.timestamp === +last_timestamp
    }))

// Number of distinct cars observed per day.
export const availability_by_day = (observations) => aq.from(observations)
    .groupby('datestamp', 'CarNo')
    .count()
    .groupby('datestamp')
    .count()
    .objects()

// Number of distinct cars observed per week (weeks start Sunday, Eastern).
export const availability_by_week = (observations) => {
    const weeks = new Map() // one week lookup per day, not per row
    const weekOf = (day) => weeks.get(+day) ?? weeks.set(+day, easternWeek(day)).get(+day)
    return aq.from(observations.map(d => ({
            CarNo: d.CarNo,
            weekstamp: weekOf(d.datestamp)
        })))
        .groupby('weekstamp', 'CarNo')
        .count()
        .groupby('weekstamp')
        .count()
        .objects()
}

// Number of parked (available) cars observed at each scrape. Groups by the
// exact scrape timestamp, not by hour: some hours have two scrapes, and
// grouping by hour would add them together.
export const availability_by_scrape = (observations) => aq.from(observations)
    .groupby('timestamp')
    .count()
    .orderby('timestamp')
    .objects()

// Sorted list of distinct car numbers.
export const unique_cars = (observations) => [...new Set(observations.map(d => +d.CarNo))].sort(d3.ascending)

// Observations within the date range [start, end] ("YYYY-MM-DD" strings, Eastern).
export const observations_between = (observations, start, end) => observations
    .filter(d => d.datekey >= start && d.datekey <= end)
