const base = {
  width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none',
  stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'square', strokeLinejoin: 'miter',
  'aria-hidden': true,
}
const I = (children) => (props) => <svg {...base} {...props}>{children}</svg>

export const X = I(<path d="M18 6 6 18M6 6l12 12" />)

// A form checkbox with a pen check through it.
export function Logo({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect x="3" y="7" width="20" height="20" stroke="var(--red)" strokeWidth="2.5" />
      <path d="M8 16.5l5 5L29 4" stroke="var(--ink)" strokeWidth="3.5" strokeLinecap="square" />
    </svg>
  )
}
