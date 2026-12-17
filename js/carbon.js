// Carbon metrics shared by the /about overview and the /sobriety weekly & monthly charts:
// icons, color categories, display units, translations and the hoverable donut chart
const Carbon = {
    // Icon & color category for each metric id, matching the static sobriety section's scheme
    meta: {
        'energy':               { icon: 'fa-bolt',   category: 'consumption' },
        'wifi':                 { icon: 'fa-wifi',   category: 'data' },
        '5g':                   { icon: 'fa-signal', category: 'data' },
        'cold-water':           { icon: 'fa-glass',  category: 'water' },
        'hot-water':            { icon: 'fa-glass',  category: 'water' },
        'gasoline':             { icon: 'fa-car',    category: 'transport-gasoline' },
        'kerosene':             { icon: 'fa-plane',  category: 'transport-kerosene' },
        'train-travels':        { icon: 'fa-train',  category: 'transport-train' },
        'ai-engine-prompts':    { icon: 'fa-cube',   category: 'ai' },
        'ai-copilot-prompts':   { icon: 'fa-cube',   category: 'ai' },
        'ai-copilot-credits':   { icon: 'fa-cube',   category: 'ai' },
        'ai-gemini-prompts':    { icon: 'fa-cube',   category: 'ai' },
        'ai-claude-input-tokens':  { icon: 'fa-cube', category: 'ai' },
        'ai-claude-output-tokens': { icon: 'fa-cube', category: 'ai' },
        'produced-software':    { icon: 'fa-github', category: 'data' },
        'cloud-data':           { icon: 'fa-cloud',  category: 'data' },
        'local-data':           { icon: 'fa-database', category: 'data' }
    },
    metaOf: function (id) {
        return this.meta[id] || { icon: 'fa-circle', category: 'data' }
    },
    // Some metrics are stored in a smaller unit than what makes sense to display
    unitOverride: {
        'energy':      { divideBy: 1000, unit: 'kWh' },
        'local-data':  { divideBy: 1000, unit: 'TB' },
        'ai-claude-input-tokens':  { divideBy: 1000000, unit: 'M tokens' },
        'ai-claude-output-tokens': { divideBy: 1000, unit: 'k tokens' }
    },
    // Names and sources come from the JSON data files (in English). These literals only declare their translations
    labels: function () {
        return {
            names: {
                'energy': I18n.t('metric.energy', 'Energy'),
                'cold-water': I18n.t('metric.cold-water', 'Cold water'),
                'hot-water': I18n.t('metric.hot-water', 'Hot water'),
                'gasoline': I18n.t('metric.gasoline', 'Gasoline'),
                'kerosene': I18n.t('metric.kerosene', 'Kerosene'),
                'train-travels': I18n.t('metric.train-travels', 'Train travels'),
                'ai-engine-prompts': I18n.t('metric.ai-engine-prompts', 'AI engine prompts'),
                'ai-copilot-prompts': I18n.t('metric.ai-copilot-prompts', 'AI Copilot prompts'),
                'ai-copilot-credits': I18n.t('metric.ai-copilot-credits', 'AI Copilot credits'),
                'ai-gemini-prompts': I18n.t('metric.ai-gemini-prompts', 'AI Gemini prompts'),
                'ai-claude-input-tokens': I18n.t('metric.ai-claude-input-tokens', 'AI Claude input tokens'),
                'ai-claude-output-tokens': I18n.t('metric.ai-claude-output-tokens', 'AI Claude output tokens'),
                'produced-software': I18n.t('metric.produced-software', 'Produced software'),
                'cloud-data': I18n.t('metric.cloud-data', 'Cloud data'),
                'local-data': I18n.t('metric.local-data', 'Local data')
            },
            sources: {
                'International Energy Agency': I18n.t('metric-source.iea', 'International Energy Agency'),
                'Data Transmission': I18n.t('metric-source.data-transmission', 'Data Transmission'),
                'Mobile Communication Union': I18n.t('metric-source.mobile-communication-union', 'Mobile Communication Union'),
                'Well-to-wheel': I18n.t('metric-source.well-to-wheel', 'Well-to-wheel'),
                'Atmospheric Science Ratio / Non-CO2 factored': I18n.t('metric-source.atmospheric-science-ratio', 'Atmospheric Science Ratio / Non-CO2 factored'),
                'kgCO2eq for AI usage': I18n.t('metric-source.kgco2eq-for-ai-usage', 'kgCO2eq for AI usage')
            },
            units: {
                'units': I18n.t('metric-unit.units', 'units'),
                'kg eqCO2': I18n.t('about.kg-eqco2', 'kg eqCO2')
            }
        }
    },
    metricName: function (metric) {
        if (I18n.locale === I18n.defaultLocale) return metric.name
        return this.labels().names[metric.id] || metric.name
    },
    metricSource: function (metric) {
        if (I18n.locale === I18n.defaultLocale) return metric.factor_info
        return this.labels().sources[metric.factor_info] || metric.factor_info
    },
    metricUnit: function (unit) {
        if (I18n.locale === I18n.defaultLocale) return unit
        return this.labels().units[unit] || unit
    },
    // "2.42 kWh" from a value in the metric's stored unit (Wh)
    formatValue: function (metric, value) {
        let unit = metric.unit

        let override = this.unitOverride[metric.id]
        if (override) {
            value = value / override.divideBy
            unit = override.unit
        }

        return `${this.toSignificantFigures(value)} ${this.metricUnit(unit)}`
    },
    // Keep 3 significant digits, trailing zeros included (e.g. "1.40", "35.0")
    toSignificantFigures: function (value) {
        return I18n.number(Number(value).toPrecision(3))
    },
    kgEqCo2: function () {
        return I18n.t('about.kg-eqco2', 'kg eqCO2')
    },
    fetchJson: function (url) {
        return fetch(url).then(response => {
            if (!response.ok) {
                throw new Error("Network configuration issue or file missing: " + url)
            }
            return response.json()
        })
    },

    /**
     * Donut chart in `svg` (viewBox 0 0 42 42) with one slice per metric.
     * slices: [{ metric, carbonKg, value }] where value is the consumption in the metric's unit
     * details: element showing the hovered slice, `percentLabel(percent)` gives its "% of ..." line
     * Classic SVG donut-chart trick: circumference is 100, so dasharray/dashoffset are plain percentages
     */
    renderPieChart: function (svg, details, slices, totalCarbonKg, percentLabel) {
        if (!svg) return

        svg.innerHTML = ""
        const reset = () => this.resetPieDetails(details)
        reset()

        if (!totalCarbonKg) return

        const svgNs = "http://www.w3.org/2000/svg"
        // Floor visual share so tiny slices stay hoverable, real percent is kept for the details panel
        const minVisualPercent = 0.5
        let cumulativePercent = 0

        let totalWithMinVisual = slices.reduce((sum, slice) => {
            let percent = slice.carbonKg / totalCarbonKg * 100
            if (percent > 0 && percent < minVisualPercent) {
                return sum + minVisualPercent
            }
            return sum + Math.max(percent, 0)
        }, 0)

        slices.forEach(slice => {
            let percent = slice.carbonKg / totalCarbonKg * 100
            if (!(percent > 0)) return

            let visualPercent = Math.max(percent, minVisualPercent) * 100 / totalWithMinVisual

            let circle = document.createElementNS(svgNs, "circle")
            circle.setAttribute("cx", "21")
            circle.setAttribute("cy", "21")
            circle.setAttribute("r", "15.91549430918954")
            circle.setAttribute("class", "carbon-pie-slice category-" + this.metaOf(slice.metric.id).category)
            circle.setAttribute("stroke-dasharray", `${visualPercent} ${100 - visualPercent}`)
            circle.setAttribute("stroke-dashoffset", 25 - cumulativePercent)

            const show = () => this.showPieDetails(details, slice, percent, percentLabel)
            circle.addEventListener("mouseenter", show)
            circle.addEventListener("click", show)
            circle.addEventListener("mouseleave", reset)

            svg.appendChild(circle)

            cumulativePercent += visualPercent
        })
    },
    showPieDetails: function (details, slice, percent, percentLabel) {
        if (!details) return

        details.innerHTML = `
            <p class="metric-name">${this.metricName(slice.metric)}</p>
            <p class="metric-percent">${percentLabel(I18n.number(percent.toFixed(1)))}</p>
            <p class="metric-carbon">${this.formatValue(slice.metric, slice.value)} &middot; ${this.toSignificantFigures(slice.carbonKg)} ${this.kgEqCo2()}</p>
        `
    },
    resetPieDetails: function (details) {
        if (!details) return

        details.innerHTML = "<p class=\"placeholder\">" + I18n.t('about.hover-a-slice-to-see-details', 'Hover a slice to see details') + "</p>"
    }
}
