import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

// Taken from the validated prototype: a state (stage) is a thin square frame in its status colour, a type is a filled pill, a list state is a soft pill.
const stamp =
  "rounded-none border-current bg-transparent px-[7px] py-[3px] font-mono text-[0.6875rem] leading-none tracking-[0.06em] uppercase"
const pill = "rounded-full px-2 py-[3px] text-[0.6875rem] font-normal"
const softPill = "rounded-full px-2 py-[3px] text-xs font-normal"
const shadcn = "rounded-full px-2 py-0.5 text-xs font-medium"

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden border border-transparent whitespace-nowrap transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        prospect: `${stamp} text-status-prospect`,
        contact: `${stamp} text-status-contact`,
        negotiation: `${stamp} text-status-negotiation`,
        won: `${stamp} text-status-won`,
        refused: `${stamp} text-status-refused`,
        muted: `${stamp} text-muted-foreground`,
        client: `${pill} bg-status-won text-background`,
        lead: `${pill} bg-status-prospect text-background`,
        "lead-soft": `${softPill} bg-status-prospect/10 text-status-prospect`,
        "refused-soft": `${softPill} bg-destructive/10 text-destructive`,
        default: `${shadcn} bg-primary text-primary-foreground [a&]:hover:bg-primary/90`,
        secondary: `${shadcn} bg-secondary text-secondary-foreground [a&]:hover:bg-secondary/90`,
        destructive: `${shadcn} bg-destructive text-white focus-visible:ring-destructive/20 dark:bg-destructive/60 dark:focus-visible:ring-destructive/40 [a&]:hover:bg-destructive/90`,
        outline: `${shadcn} border-border text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground`,
        ghost: `${shadcn} [a&]:hover:bg-accent [a&]:hover:text-accent-foreground`,
        link: `${shadcn} text-primary underline-offset-4 [a&]:hover:underline`
      }
    },
    defaultVariants: {
      variant: "default"
    }
  }
)

function Badge({
  className,
  variant = "default",
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      { className: cn(badgeVariants({ variant }), className) },
      props
    ),
    render,
    state: { slot: "badge", variant }
  })
}

export { Badge, badgeVariants }
