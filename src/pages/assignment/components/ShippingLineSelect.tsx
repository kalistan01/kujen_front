import { useMemo, useState } from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { ShippingLine } from "@/hooks/useShippingLines";

function ShippingLineSelect({
  shippingLines,
  value,
  onChange,
  id,
  placeholder = "Select shipping line",
  allLabel,
}: {
  shippingLines: ShippingLine[];
  value: string;
  onChange: (id: string) => void;
  id?: string;
  placeholder?: string;
  /** When set, shows an extra first option with an empty value (e.g. "All"). */
  allLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const selected = shippingLines.find((line) => line._id === value);
  const q = search.trim().toLowerCase();

  const filtered = useMemo(
    () =>
      shippingLines.filter((line) =>
        [line.name, line.phone]
          .filter(Boolean)
          .some((text) => String(text).toLowerCase().includes(q))
      ),
    [shippingLines, q]
  );

  const pick = (next: string) => {
    onChange(next);
    setOpen(false);
    setSearch("");
  };

  return (
    <Popover open={open} onOpenChange={setOpen} modal={false}>
      <div className="relative">
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="h-10 w-full justify-between font-normal"
          >
            <span className={cn("truncate", !selected && "text-muted-foreground")}>
              {selected ? selected.name : allLabel || placeholder}
            </span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        {selected && !allLabel ? (
          <button
            type="button"
            aria-label="Clear shipping line"
            className="absolute right-8 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
            onClick={() => onChange("")}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
      <PopoverContent
        className="w-[var(--radix-popover-trigger-width)] min-w-[220px] p-0"
        align="start"
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search shipping line"
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            <CommandEmpty>
              {shippingLines.length
                ? "No shipping line found."
                : "No shipping lines yet. Add them from Shipping Lines."}
            </CommandEmpty>
            <CommandGroup>
              {allLabel && !q ? (
                <CommandItem value="__all" onSelect={() => pick("")}>
                  <Check
                    className={cn("mr-2 h-4 w-4", !value ? "opacity-100" : "opacity-0")}
                  />
                  {allLabel}
                </CommandItem>
              ) : null}
              {filtered.map((line) => (
                <CommandItem
                  key={line._id}
                  value={line._id}
                  onSelect={() => pick(line._id)}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === line._id ? "opacity-100" : "opacity-0"
                    )}
                  />
                  <span className="truncate">{line.name}</span>
                  {line.phone ? (
                    <span className="ml-auto pl-2 text-xs text-muted-foreground">
                      {line.phone}
                    </span>
                  ) : null}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export default ShippingLineSelect;
