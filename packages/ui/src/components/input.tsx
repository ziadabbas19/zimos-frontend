import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "cn"

/** Arabic and Persian digits as the Latin ones, with their decimal point; the thousands mark goes. */
const latinNumber = (text: string) =>
  text
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x6f0))
    .replace(/\u066B/g, ".")
    .replace(/\u066C/g, "")

function Input({ className, type, onChange, ...props }: React.ComponentProps<"input">) {
  // A box for a number (its inputMode says so) takes one typed on an Arabic keyboard: whoever reads it finds Latin digits.
  const number = props.inputMode === "decimal" || props.inputMode === "numeric"
  const change =
    onChange && number
      ? (event: React.ChangeEvent<HTMLInputElement>) => {
          const box = event.currentTarget
          const text = latinNumber(box.value)
          if (text !== box.value) {
            const caret = box.selectionStart
            box.value = text
            if (caret !== null) box.setSelectionRange(caret, caret)
          }
          onChange(event)
        }
      : onChange
  return (
    <InputPrimitive
      type={type}
      onChange={change}
      data-slot="input"
      className={cn(
        "h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-2.5 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

export { Input }
