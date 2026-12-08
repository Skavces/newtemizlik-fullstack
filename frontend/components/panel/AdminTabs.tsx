interface AdminTabsProps<T extends string | number> {
  items: { id: T; label: string }[]
  value: T
  onChange: (id: T) => void
  label: string
}

export default function AdminTabs<T extends string | number>({ items, value, onChange, label }: AdminTabsProps<T>) {
  return (
    <div className="p-admin-tabs" role="group" aria-label={label}>
      {items.map((item) => {
        const active = item.id === value
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            aria-pressed={active}
            className={active ? 'p-button p-button-primary' : 'p-button'}
          >
            {item.label}
          </button>
        )
      })}
    </div>
  )
}
