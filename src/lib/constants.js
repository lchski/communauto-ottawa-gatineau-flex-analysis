// Project-wide constants, shared by data loaders and pages.

// Day FLEX service launched in Ottawa/Gatineau (Eastern time). Observations
// with a `LastUseDate` before this are erroneous and get filtered out.
export const SERVICE_START_DATE = "2025-10-16"

// Number of cars promised in the pilot project announcement.
export const PROMISED_FLEET_SIZE = 30

// Where the raw data lives (relative to the project root, where Framework
// runs data loaders). These files aren't committed; see the README.
export const RAW_OBSERVATIONS_PATH = "src/data/communauto/flex-location-observations.tsv"
