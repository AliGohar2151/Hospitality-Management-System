"use client"

import * as React from "react"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  SelectGroup,
  SelectLabel,
} from "@workspace/ui/components/select"
import { cn } from "@workspace/ui/lib/utils"

export interface SelectOption {
  value: string
  label: string
  icon?: React.ReactNode
  description?: string
  disabled?: boolean
}

export interface AppSelectProps {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  placeholder?: string
  options: SelectOption[]
  label?: string
  disabled?: boolean
  className?: string
  triggerClassName?: string
  size?: "default" | "sm"
  id?: string
}

export function AppSelect({
  value,
  defaultValue,
  onValueChange,
  placeholder = "Select an option...",
  options,
  label,
  disabled,
  className,
  triggerClassName,
  size = "default",
  id,
}: AppSelectProps) {
  // Find selected option to display label properly in base-ui select
  const selectedOption = options.find((opt) => opt.value === value)

  const selectNode = (
    <Select
      value={value}
      defaultValue={defaultValue}
      onValueChange={(val) => {
        if (val !== null && onValueChange) {
          onValueChange(val)
        }
      }}
      disabled={disabled}
    >
      <SelectTrigger
        id={id}
        size={size}
        className={cn(
          "w-full min-w-[140px] h-9 bg-background border border-input rounded-xl text-xs font-medium hover:border-primary/50 transition-colors shadow-2xs justify-between gap-2 px-3 flex items-center",
          triggerClassName
        )}
      >
        <SelectValue placeholder={placeholder}>
          {selectedOption ? (
            <span className="flex items-center gap-2 truncate">
              {selectedOption.icon}
              <span className="truncate">{selectedOption.label}</span>
            </span>
          ) : (
            placeholder
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent
        side="bottom"
        align="start"
        className="max-h-72 w-full min-w-[180px] p-1.5 rounded-2xl border bg-popover shadow-xl text-xs"
      >
        <SelectGroup>
          {options.map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
              disabled={option.disabled}
              className="rounded-xl px-2.5 py-1.5 text-xs font-medium cursor-pointer flex items-center justify-between data-highlighted:bg-accent data-highlighted:text-accent-foreground"
            >
              <div className="flex items-center gap-2 truncate">
                {option.icon}
                <div className="flex flex-col text-left truncate">
                  <span className="truncate">{option.label}</span>
                  {option.description && (
                    <span className="text-[10px] text-muted-foreground font-normal truncate">
                      {option.description}
                    </span>
                  )}
                </div>
              </div>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )

  if (!label) {
    return <div className={cn("w-full flex items-center", className)}>{selectNode}</div>
  }

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label
        htmlFor={id}
        className="text-xs font-semibold text-foreground/80 block"
      >
        {label}
      </label>
      {selectNode}
    </div>
  )
}
