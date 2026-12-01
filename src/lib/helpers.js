import {html} from "npm:htl"

// Dates and times are formatted in Eastern time, wherever the viewer is (issue #5).
export {formatDate, formatDatetime, formatMonthYear} from "./time.js"

// rounds, no decimal
export const formatPercent = (frac) => Number.isNaN(frac) ? 0 : Math.round(frac * 100) / 1

// Sparkbar cell formatter for Inputs.table, adapted from the Observable
// Framework docs: https://observablehq.com/framework/inputs/table
// Uses a tint of the theme’s focus colour with the theme’s text colour, so
// the label stays readable in light and dark themes (issue #6).
export function sparkbar(max) {
    return (x) => html`<div style="
        background: color-mix(in srgb, var(--theme-foreground-focus) 25%, transparent);
        color: var(--theme-foreground);
        font: 10px/1.6 var(--sans-serif);
        width: ${100 * x / max}%;
        float: right;
        padding-right: 3px;
        box-sizing: border-box;
        overflow: visible;
        display: flex;
        justify-content: end;">${x.toLocaleString("en-US")}`
}
