import { METALS } from '../config.js'

export default function MetalSwitch({ value, options, onChange, name }) {
  return (
    <div className="metals" role="radiogroup" aria-label="اللون">
      {options.map((metal) => (
        <label key={metal} className={`metal ${metal}`}>
          <input type="radio" name={name} checked={value === metal} onChange={() => onChange(metal)} />
          <span>{METALS[metal]}</span>
        </label>
      ))}
    </div>
  )
}
