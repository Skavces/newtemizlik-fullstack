import { useEffect, useId, useRef, useState } from 'react'

export default function RowMenu({ onDelete, disabled, label = 'Sil', danger = true }: {
  onDelete: () => void
  disabled: boolean
  label?: string
  danger?: boolean
}) {
  const menuId = useId()
  const triggerId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const itemRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    function dismiss() {
      const menu = menuRef.current
      if (menu?.matches(':popover-open')) menu.hidePopover()
    }
    window.addEventListener('scroll', dismiss, { capture: true })
    window.addEventListener('resize', dismiss)
    return () => {
      window.removeEventListener('scroll', dismiss, { capture: true })
      window.removeEventListener('resize', dismiss)
    }
  }, [open])

  function toggleMenu() {
    const trigger = triggerRef.current
    const menu = menuRef.current
    if (!trigger || !menu) return
    if (menu.matches(':popover-open')) {
      menu.hidePopover()
      return
    }

    trigger.focus({ preventScroll: true })
    menu.showPopover()
    const anchor = trigger.getBoundingClientRect()
    const { width, height } = menu.getBoundingClientRect()
    const below = anchor.bottom + 4
    menu.style.left = `${Math.max(8, anchor.right - width)}px`
    menu.style.top = `${below + height <= window.innerHeight - 8 ? below : anchor.top - height - 4}px`
    itemRef.current?.focus({ preventScroll: true })
  }

  function closeMenu() {
    menuRef.current?.hidePopover()
    triggerRef.current?.focus({ preventScroll: true })
  }

  return (
    <>
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        className="p-row-action"
        aria-label="Diğer işlemler"
        aria-haspopup="menu"
        aria-controls={menuId}
        aria-expanded={open}
        disabled={disabled}
        onClick={toggleMenu}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            toggleMenu()
          }
        }}
      >
        <span className="p-icon p-more-icon" aria-hidden="true" />
      </button>
      <div
        ref={menuRef}
        id={menuId}
        popover="auto"
        role="menu"
        aria-labelledby={triggerId}
        className="p-row-menu"
        data-neutral={!danger || undefined}
        onToggle={(event) => setOpen(event.newState === 'open')}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            closeMenu()
          }
          if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) event.preventDefault()
          if (event.key === 'Tab') closeMenu()
        }}
      >
        <button
          ref={itemRef}
          type="button"
          role="menuitem"
          tabIndex={-1}
          disabled={disabled}
          onClick={() => { closeMenu(); onDelete() }}
        >
          {label}
        </button>
      </div>
    </>
  )
}
