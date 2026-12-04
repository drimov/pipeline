import { createFileRoute, useRouter } from "@tanstack/react-router"
import { toast } from "sonner"

import { stageLabels } from "@/routes/-components/labels"
import { PipelineBoard } from "@/routes/pipeline/-components/pipeline-board"
import { getPipeline, moveStage } from "@/services/person.functions"
import type { Stage } from "@/services/person.service"
import { pipelineSearchValidator } from "@/services/search.validator"

export const Route = createFileRoute("/pipeline/")({
  validateSearch: pipelineSearchValidator,
  loaderDeps: ({ search }) => ({ filter: search.filtre, sort: search.tri }),
  loader: ({ deps }) => getPipeline({ data: deps }),
  component: PipelinePage
})

function PipelinePage() {
  const pipeline = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const router = useRouter()

  async function move(id: string, stage: Stage) {
    try {
      await moveStage({ data: { id, stage } })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error))
      return
    }
    const card = pipeline.columns
      .flatMap((column) => column.cards)
      .find((item) => item.id === id)
    toast.success(`${card?.name ?? "Projet"} → ${stageLabels[stage]}`)
    await router.invalidate()
  }

  return (
    <PipelineBoard
      pipeline={pipeline}
      filter={search.filtre ?? "all"}
      sort={search.tri ?? "newest"}
      stage={search.etape ?? "in-discussion"}
      onFilter={(filtre) =>
        void navigate({ search: (previous) => ({ ...previous, filtre }) })
      }
      onSort={(tri) =>
        void navigate({ search: (previous) => ({ ...previous, tri }) })
      }
      onStage={(etape) =>
        void navigate({ search: (previous) => ({ ...previous, etape }) })
      }
      onMove={move}
      onOpen={(personne, type) =>
        void navigate({
          to: type === "client" ? "/clients" : "/prospects",
          search: { personne }
        })
      }
    />
  )
}
