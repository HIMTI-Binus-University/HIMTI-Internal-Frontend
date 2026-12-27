import * as React from "react"
import * as PopoverPrimitive from "@radix-ui/react-popover"

import { cn } from "@/lib/utils"

const Popover = PopoverPrimitive.Root

const PopoverTrigger = PopoverPrimitive.Trigger

const PopoverContent = React.forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>
>(({ className, align = "center", sideOffset = 4, collisionPadding = 8, onInteractOutside, onEscapeKeyDown, ...props }, ref) => {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        ref={ref}
        align={align}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        onInteractOutside={(event) => {
          // A select inside the popover opens its list outside of it.
          if ((event.target as Element).closest?.("[role='listbox'], [data-base-ui-inert]")) {
            event.preventDefault()
          }
          onInteractOutside?.(event)
        }}
        onEscapeKeyDown={(event) => {
          // Escape closes that list first, then the popover.
          if (document.querySelector("[role='listbox']")) event.preventDefault()
          onEscapeKeyDown?.(event)
        }}
        className={cn(
          "motion-popover z-50 max-h-[var(--radix-popover-content-available-height)] w-72 overflow-y-auto overscroll-contain origin-[--radix-popover-content-transform-origin] rounded-lg border border-border bg-popover p-4 text-popover-foreground shadow-md outline-none",
          className
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  )
})
PopoverContent.displayName = PopoverPrimitive.Content.displayName

export { Popover, PopoverTrigger, PopoverContent }
