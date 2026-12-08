export default function ActionArrow({ direction = 'right', size = 12 }: { direction?: 'right' | 'up-right'; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      className="p-action-arrow"
      width={size}
      height={size}
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={direction === 'up-right' ? 'M3 9l6-6M4 3h5v5' : 'M1.5 6h9M7 2.5 10.5 6 7 9.5'} />
    </svg>
  )
}

