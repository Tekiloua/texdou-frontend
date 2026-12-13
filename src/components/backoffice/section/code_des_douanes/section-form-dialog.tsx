import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { BTN_OUTLINE, BTN_PRIMARY } from "./form-styles"
import { sectionSchema, type SectionDouane, type SectionFormValues, type Titre } from "./types/code-douane-types"

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  titres: Titre[]
  section?: SectionDouane
  chapitreId?: number
  onSubmit: (v: SectionFormValues) => void
}
export const SectionFormDialog = ({open,onOpenChange,titres,section,chapitreId,onSubmit}:Props) => {
  const form = useForm<SectionFormValues>({resolver:zodResolver(sectionSchema),defaultValues:{chapitre_id:chapitreId, numero:"",titre:"",description:""}})
  useEffect(()=>{if(open) form.reset({chapitre_id:section?.chapitre_id ?? chapitreId ?? titres.flatMap(t=>t.chapitres)[0]?.id,numero:section?.numero??"",titre:section?.titre??"",description:section?.description??""})},[open,section,chapitreId,titres,form])
  const e=form.formState.errors
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="sm:max-w-lg">
      <DialogHeader><DialogTitle>{section?"Modifier la section":"Ajouter une section"}</DialogTitle><DialogDescription>Une section est facultative dans un chapitre et peut contenir plusieurs articles.</DialogDescription></DialogHeader>
      <form id="section-form" className="space-y-4" onSubmit={form.handleSubmit(v=>{onSubmit(v);onOpenChange(false)})}>
        <div className="space-y-2"><Label>Chapitre parent</Label><Select value={form.watch("chapitre_id")?String(form.watch("chapitre_id")):""} onValueChange={v=>form.setValue("chapitre_id",Number(v))}><SelectTrigger><SelectValue placeholder="Choisir un chapitre"/></SelectTrigger><SelectContent>{titres.flatMap(t=>t.chapitres.map(c=><SelectItem key={c.id} value={String(c.id)}>Titre {t.numero} / Chapitre {c.numero} — {c.titre}</SelectItem>))}</SelectContent></Select>{e.chapitre_id&&<p className="text-xs text-destructive">{e.chapitre_id.message}</p>}</div>
        <div className="space-y-2"><Label>Numéro</Label><Input {...form.register("numero")} placeholder="Ex. 1"/>{e.numero&&<p className="text-xs text-destructive">{e.numero.message}</p>}</div>
        <div className="space-y-2"><Label>Intitulé</Label><Input {...form.register("titre")} placeholder="Ex. Déclaration en douane"/>{e.titre&&<p className="text-xs text-destructive">{e.titre.message}</p>}</div>
        <div className="space-y-2"><Label>Description (facultative)</Label><Textarea rows={3} {...form.register("description")}/></div>
      </form>
      <DialogFooter><Button variant="outline" className={BTN_OUTLINE} onClick={()=>onOpenChange(false)}>Annuler</Button><Button form="section-form" type="submit" className={BTN_PRIMARY}>{section?"Enregistrer":"Ajouter"}</Button></DialogFooter>
    </DialogContent>
  </Dialog>
}
