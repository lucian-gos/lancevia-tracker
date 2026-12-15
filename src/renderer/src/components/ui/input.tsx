import * as React from "react";
import { Input as InputPrimitive } from "@base-ui/react/input";
import { cn } from "cn";

export interface InputProps extends React.ComponentProps<"input"> {
  startIcon?: React.ReactNode;
  endIcon?: React.ReactNode;
}

function Input({ className, type, startIcon, endIcon, ...props }: InputProps) {
  if (!startIcon && !endIcon) {
    return (
      <InputPrimitive
        type={type}
        data-slot="input"
        className={cn(
          "border-input bg-card text-foreground placeholder:text-muted-foreground/60 focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 disabled:bg-secondary/70 disabled:border-border/60 h-11 w-full min-w-0 rounded-md border px-3.5 py-2 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:ring-3 md:text-sm",
          className
        )}
        {...props}
      />
    );
  }

  return (
    <div
      data-slot="input-wrapper"
      className={cn(
        "border-input bg-card text-foreground focus-within:border-ring focus-within:ring-ring/50 has-aria-invalid:border-destructive has-aria-invalid:ring-destructive/20 relative flex h-11 w-full min-w-0 items-center rounded-md border transition-colors focus-within:ring-3 has-aria-invalid:ring-3",
        className
      )}
    >
      {startIcon && (
        <span className="pointer-events-none flex shrink-0 items-center pl-3.5 [&>svg]:size-4">
          {startIcon}
        </span>
      )}
      <InputPrimitive
        type={type}
        data-slot="input"
        className={cn(
          "placeholder:text-muted-foreground/60 min-w-0 flex-1 bg-transparent px-3.5 py-2 text-base outline-none disabled:cursor-not-allowed disabled:opacity-60 md:text-sm",
          startIcon && "pl-2",
          endIcon && "pr-2"
        )}
        {...props}
      />
      {endIcon && (
        <span className="flex shrink-0 items-center pr-3.5 [&>svg]:size-4">{endIcon}</span>
      )}
    </div>
  );
}

export { Input };
