
import { useState } from 'react'
import './App.css'

const variables = [
  { key: 'P', name: 'Pressure', symbol: 'P' },
  { key: 'V', name: 'Volume', symbol: 'V' },
  { key: 'n', name: 'Amount of gas', symbol: 'n' },
  { key: 'T', name: 'Temperature', symbol: 'T' },
]

const unitOptions = {
  P: ['atm', 'mmHg', 'torr', 'Pa', 'kPa', 'bar'],
  V: ['L', 'mL', 'm³', 'cm³'],
  n: ['mol', 'mmol', 'μmol'],
  T: ['K', '°C', '°F'],
}

// Convert all values to SI units
const toSI = (key, value, unit) => {
  if (key === 'P') {
    const factors = {
      atm: 101325,
      mmHg: 133.322368,
      torr: 133.322368,
      Pa: 1,
      kPa: 1000,
      bar: 100000,
    }
    return value * factors[unit]
  }

  if (key === 'V') {
    const factors = {
      L: 0.001,
      mL: 0.000001,
      'm³': 1,
      'cm³': 0.000001,
    }
    return value * factors[unit]
  }

  if (key === 'n') {
    const factors = {
      mol: 1,
      mmol: 0.001,
      'μmol': 0.000001,
    }
    return value * factors[unit]
  }

  if (key === 'T') {
    if (unit === 'K') return value
    if (unit === '°C') return value + 273.15
    if (unit === '°F') return (value - 32) * 5 / 9 + 273.15
  }

  return value
}

// Convert SI values back to selected units
const fromSI = (key, value, unit) => {
  if (key === 'P') {
    const factors = {
      atm: 101325,
      mmHg: 133.322368,
      torr: 133.322368,
      Pa: 1,
      kPa: 1000,
      bar: 100000,
    }
    return value / factors[unit]
  }

  if (key === 'V') {
    const factors = {
      L: 0.001,
      mL: 0.000001,
      'm³': 1,
      'cm³': 0.000001,
    }
    return value / factors[unit]
  }

  if (key === 'n') {
    const factors = {
      mol: 1,
      mmol: 0.001,
      'μmol': 0.000001,
    }
    return value / factors[unit]
  }

  if (key === 'T') {
    if (unit === 'K') return value
    if (unit === '°C') return value - 273.15
    if (unit === '°F') return (value - 273.15) * 9 / 5 + 32
  }

  return value
}

// Calculate R based on selected units
const getGasConstant = (pressureUnit, volumeUnit) => {
  const pressureFactors = {
    atm: 101325,
    mmHg: 133.322368,
    torr: 133.322368,
    Pa: 1,
    kPa: 1000,
    bar: 100000,
  }

  const volumeFactors = {
    L: 0.001,
    mL: 0.000001,
    'm³': 1,
    'cm³': 0.000001,
  }

  return (
    8.314462618 /
    (pressureFactors[pressureUnit] * volumeFactors[volumeUnit])
  )
}

function App() {
  const [values, setValues] = useState({
    P: '',
    V: '',
    n: '',
    T: '',
  })

  const [units, setUnits] = useState({
    P: 'atm',
    V: 'L',
    n: 'mol',
    T: 'K',
  })

  const [solution, setSolution] = useState(null)
  const [error, setError] = useState('')

  const R = getGasConstant(units.P, units.V)

  const handleValueChange = (key, value) => {
    setValues(previous => ({
      ...previous,
      [key]: value,
    }))
    setSolution(null)
    setError('')
  }

  const handleUnitChange = (key, unit) => {
    setUnits(previous => ({
      ...previous,
      [key]: unit,
    }))
    setSolution(null)
    setError('')
  }

  const solve = () => {
    setError('')
    setSolution(null)

    const missing = variables.filter(
      item => values[item.key].trim() === ''
    )

    if (missing.length !== 1) {
      setError('Please enter exactly THREE known values and leave ONE variable empty.')
      return
    }

    const unknown = missing[0].key
    const known = variables.filter(item => item.key !== unknown)
    const converted = {}

    for (const item of known) {
      const key = item.key
      const number = Number(values[key])

      if (!Number.isFinite(number) || values[key].trim() === '') {
        setError(`Please enter a valid number for ${item.name}.`)
        return
      }

      const siValue = toSI(key, number, units[key])

      if (
        !Number.isFinite(siValue) ||
        (key === 'T' ? siValue <= 0 : siValue <= 0)
      ) {
        setError(`${item.name} must be greater than zero. Temperature must be above absolute zero.`)
        return
      }

      converted[key] = siValue
    }

    const { P, V, n, T } = converted

    let answer
    let formula
    let substitution

    if (unknown === 'P') {
      answer = (n * 8.314462618 * T) / V
      formula = 'P = nRT / V'
      substitution = `P = (${n} × 8.314462618 × ${T}) / ${V}`
    } else if (unknown === 'V') {
      answer = (n * 8.314462618 * T) / P
      formula = 'V = nRT / P'
      substitution = `V = (${n} × 8.314462618 × ${T}) / ${P}`
    } else if (unknown === 'n') {
      answer = (P * V) / (8.314462618 * T)
      formula = 'n = PV / RT'
      substitution = `n = (${P} × ${V}) / (8.314462618 × ${T})`
    } else {
      answer = (P * V) / (n * 8.314462618)
      formula = 'T = PV / nR'
      substitution = `T = (${P} × ${V}) / (${n} × 8.314462618)`
    }

    if (!Number.isFinite(answer) || answer <= 0) {
      setError('The calculation produced an invalid result. Please check your inputs.')
      return
    }

    const finalAnswer = fromSI(unknown, answer, units[unknown])

    if (!Number.isFinite(finalAnswer)) {
      setError('Unable to convert the calculated answer.')
      return
    }

    const formattedAnswer = Number(finalAnswer.toPrecision(8))

    setValues(previous => ({
      ...previous,
      [unknown]: String(formattedAnswer),
    }))

    setSolution({
      unknown,
      formula,
      substitution,
      answer: formattedAnswer,
      unit: units[unknown],
      siAnswer: answer,
    })
  }

  const reset = () => {
    setValues({ P: '', V: '', n: '', T: '' })
    setUnits({ P: 'atm', V: 'L', n: 'mol', T: 'K' })
    setSolution(null)
    setError('')
  }

  return (
    <main className="app-container">
      <header className="app-header">
        <div className="brand">
          <div className="brand-icon">PV</div>
          <div>
            <h1>Gas Laws Solver</h1>
            <p>Ideal Gas Law Calculator</p>
          </div>
        </div>
        <span className="header-tag">CHEMISTRY TOOL</span>
      </header>

      <section className="hero">
        <span className="eyebrow">IDEAL GAS LAW</span>
        <h2>Calculate with confidence.</h2>
        <p>
          Enter any three known variables. We'll calculate
          the missing value using the ideal gas equation.
        </p>

        <div className="equation">
          <span>P</span> <span>V</span> = <span>n</span>
          <span>R</span> <span>T</span>
        </div>

        <p className="equation-caption">
          Pressure × Volume = Moles × Gas constant × Temperature
        </p>
      </section>

      <section className="calculator-card">
        <div className="section-heading">
          <div>
            <h3>Enter your known values</h3>
            <p>Leave exactly one field empty to solve for it.</p>
          </div>
          <span className="step-label">STEP 01</span>
        </div>

        <div className="input-grid">
          {variables.map(item => (
            <div className="input-group" key={item.key}>
              <label htmlFor={`input-${item.key}`}>
                <span className="variable-symbol">
                  {item.symbol}
                </span>
                <span>{item.name}</span>
              </label>

              <input
                id={`input-${item.key}`}
                type="number"
                step="any"
                placeholder="Enter value"
                value={values[item.key]}
                onChange={event =>
                  handleValueChange(item.key, event.target.value)
                }
              />

              <select
                aria-label={`${item.name} unit`}
                value={units[item.key]}
                onChange={event =>
                  handleUnitChange(item.key, event.target.value)
                }
              >
                {unitOptions[item.key].map(unit => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>

        <div className="constant-note">
          <span>ⓘ</span>
          Gas constant used: R = {R.toPrecision(9)} {units.P}·{units.V}/(mol·K)
        </div>

        {error && (
          <div className="error-message" role="alert">
            {error}
          </div>
        )}

        <div className="action-buttons">
          <button className="solve-button" onClick={solve}>
            Calculate missing variable →
          </button>
          <button className="reset-button" onClick={reset}>
            Reset
          </button>
        </div>
      </section>

      {solution && (
        <section className="result-card">
          <div className="section-heading">
            <div>
              <span className="eyebrow">CALCULATION COMPLETE</span>
              <h3>Solution</h3>
            </div>
            <span className="success-label">✓ Solved</span>
          </div>

          <div className="answer-panel">
            <p>
              Calculated {variables.find(v => v.key === solution.unknown).name}
            </p>
            <div className="answer-value">
              {solution.answer} <span>{solution.unit}</span>
            </div>
          </div>

          <h4>Step-by-step solution</h4>

          <div className="solution-step">
            <span>01</span>
            <div>
              <strong>Start with the formula</strong>
              <p>PV = nRT</p>
            </div>
          </div>

          <div className="solution-step">
            <span>02</span>
            <div>
              <strong>Rearrange for the missing variable</strong>
              <p>{solution.formula}</p>
            </div>
          </div>

          <div className="solution-step">
            <span>03</span>
            <div>
              <strong>Substitute SI values</strong>
              <p>{solution.substitution}</p>
            </div>
          </div>

          <div className="solution-step">
            <span>04</span>
            <div>
              <strong>Final answer</strong>
              <p>{solution.answer} {solution.unit}</p>
            </div>
          </div>

          <p className="si-note">
            Internal SI result: {solution.siAnswer.toPrecision(8)}
            {solution.unknown === 'P' ? ' Pa' :
              solution.unknown === 'V' ? ' m³' :
              solution.unknown === 'n' ? ' mol' : ' K'}
          </p>
        </section>
      )}

      <footer className="app-footer">
        <p>Gas Laws Solver · Built for chemistry learning</p>
        <p>Based on the Ideal Gas Law: PV = nRT</p>
      </footer>
    </main>
  )
}

export default App
