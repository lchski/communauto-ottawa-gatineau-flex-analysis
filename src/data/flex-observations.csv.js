// Data loader: the cleaned, foundational FLEX observations dataset (issue #3).
//
// Reads the raw scraped observations and:
// - drops unused fields (CityId, CarId, LastBooking, and anything else not listed below)
// - drops erroneous entries (no `LastUseDate`, or one from before service started)
// - normalizes both timestamps to ISO 8601 UTC, so the browser parses them
//   unambiguously (issue #5: `LastUseDate` is Eastern time in the raw data,
//   `timestamp` is UTC)
//
// Framework caches loader output. After updating the raw data, run
// `npm run clean` so this runs again.

import {readFileSync} from "node:fs"
import {tsvParse, csvFormat} from "d3-dsv"

import {parseLocalTime} from "../lib/time.js"
import {SERVICE_START_DATE, RAW_OBSERVATIONS_PATH} from "../lib/constants.js"

const serviceStart = parseLocalTime(SERVICE_START_DATE)

const raw = tsvParse(readFileSync(RAW_OBSERVATIONS_PATH, "utf-8"))

let unparseable = 0

// ISO 8601 UTC, without milliseconds (the source data has none), to keep the file small.
const toISOSeconds = (date) => date.toISOString().replace(/\.\d{3}Z$/, "Z")

// Nearly every car carries the standing type 1 promotion, so only keep other
// types (which seem to correspond to snow events, see issue #2). Empty
// when there are none.
const specialPromotions = (value) => {
  if (!value || value === "null") return ""
  try {
    const special = JSON.parse(value).filter(p => p.VehiclePromotionType !== 1)
    return special.length > 0 ? JSON.stringify(special) : ""
  } catch {
    return ""
  }
}

const cleaned = []

for (const d of raw) {
  if (!d.LastUseDate) continue

  const lastUseDate = parseLocalTime(d.LastUseDate)
  const timestamp = parseLocalTime(d.timestamp) // has a `Z` suffix, so stays UTC

  if (lastUseDate === null || timestamp === null) {
    unparseable++
    continue
  }

  if (lastUseDate < serviceStart) continue

  cleaned.push({
    CarNo: d.CarNo,
    Latitude: d.Latitude,
    Longitude: d.Longitude,
    LastUse: d.LastUse,
    LastUseDate: toISOSeconds(lastUseDate),
    timestamp: toISOSeconds(timestamp),
    // kept for snow event analysis (issue #2)
    VehiclePromotions: specialPromotions(d.VehiclePromotions)
  })
}

if (unparseable > 0) console.warn(`flex-observations: skipped ${unparseable} rows with unparseable dates`)

process.stdout.write(csvFormat(cleaned))
