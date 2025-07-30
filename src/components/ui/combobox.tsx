
"use client"

import * as React from "react"
import { Check, ChevronsUpDown } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

type ComboboxProps = {
    options: { value: string; label: string; [key: string]: any }[];
    value?: string;
    onSelect: (value: string) => void;
    placeholder?: string;
    searchPlaceholder?: string;
}

export function Combobox({ options, value, onSelect, placeholder, searchPlaceholder }: ComboboxProps) {
  const [open, setOpen] = React.useState(false)

  const getLabelFromValue = (val: string | undefined) => {
    // This logic now supports both student name (for search term state)
    // and student ID (for student selection state).
    const foundOptionByName = options.find((option) => option.name?.toLowerCase() === val?.toLowerCase());
    if (foundOptionByName) return foundOptionByName.label;
    
    const foundOptionById = options.find((option) => option.value === val);
    if (foundOptionById) return foundOptionById.label;

    return placeholder || "Select option...";
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between font-normal"
        >
          {getLabelFromValue(value)}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <Command>
          <CommandInput placeholder={searchPlaceholder || "Search..."} />
          <CommandList>
            <CommandEmpty>No results found.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.value} // Use the unique ID for the key
                  value={option.label}
                  onSelect={() => {
                    onSelect(option.value === value ? "" : option.value);
                    setOpen(false)
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === option.value ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {option.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
