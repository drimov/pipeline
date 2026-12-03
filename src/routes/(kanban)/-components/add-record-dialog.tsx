import { PlusIcon } from "lucide-react"
import { useState, type ComponentProps } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog"
import { RecordForm } from "@/routes/(kanban)/-components/record-form"

export function AddRecordDialog({
  onSubmit,
  onCreated
}: ComponentProps<typeof RecordForm>) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <PlusIcon aria-hidden />
        Nouvelle fiche
      </DialogTrigger>
      <DialogContent className="gap-6">
        <DialogHeader>
          <DialogTitle className="font-serif text-3xl font-normal italic">
            Nouvelle fiche
          </DialogTitle>
          <DialogDescription>
            Elle sera placée dans la colonne Prospect.
          </DialogDescription>
        </DialogHeader>
        <RecordForm
          onSubmit={onSubmit}
          onCreated={async () => {
            setOpen(false)
            await onCreated()
          }}
          onCancel={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
