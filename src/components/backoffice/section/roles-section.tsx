import { useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { useAuthStore } from "@/store/useAuthStore"
import { AccesSection } from "@/components/backoffice/settings/settings-dialog"
import { fetchUsers } from "@/api/users"
import { fetchAccess } from "@/api/access"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export function RolesSection() {
  const user = useAuthStore((s) => s.user)
  const [tab, setTab] = useState<"roles" | "individuals">("roles")
  const [target, setTarget] = useState("")
  const { data: users = [] } = useQuery({queryKey:["users"], queryFn:fetchUsers, enabled:user?.role === "expert_v2"})
  const { data: access } = useQuery({queryKey:["access"], queryFn:fetchAccess, enabled:user?.role === "expert_v2"})
  const chosen = useMemo(() => users.find(u => String(u.id) === target),[users,target])
  const granted = Object.entries(access?.matrix ?? {}).filter(([,roles]) => chosen && roles.includes(chosen.role as "normal" | "admin" | "expert"))
  if (user?.role !== "expert_v2") return <main className="p-8 text-center">403 — Réservé à Expert V2.</main>
  return <div className="flex h-full flex-col gap-6 bg-background p-6 sm:p-8">
    <div><h1 className="text-xl font-semibold">Gestion des rôles et permissions</h1>
      <p className="text-sm text-muted-foreground">Seul Expert V2 peut définir les accès des rôles ordinaires.</p></div>
    <div className="flex gap-2">
      <Button variant={tab === "roles" ? "default" : "outline"} onClick={() => setTab("roles")}>Permissions par rôle</Button>
      <Button variant={tab === "individuals" ? "default" : "outline"} onClick={() => setTab("individuals")}>Permissions individuelles</Button>
    </div>
    {tab === "roles" ? <AccesSection /> : <section className="space-y-4 rounded-lg border p-4">
      <h2 className="font-semibold">Permissions effectives d'un utilisateur</h2>
      <p className="text-sm text-muted-foreground">Lecture seule : les permissions sont héritées du rôle, sans exceptions individuelles.</p>
      <Select value={target} onValueChange={setTarget}><SelectTrigger className="max-w-sm"><SelectValue placeholder="Sélectionner un utilisateur" /></SelectTrigger>
        <SelectContent>{users.map(u => <SelectItem key={u.id} value={String(u.id)}>{u.username || u.numero} — {u.role}</SelectItem>)}</SelectContent>
      </Select>
      {chosen && <div className="space-y-2"><p className="text-sm font-medium">Rôle : {chosen.role} · {granted.length} accès</p>
        {granted.length ? <ul className="list-disc space-y-1 pl-5 text-sm">{granted.map(([key]) => <li key={key}>{key}</li>)}</ul> : <p className="text-sm text-muted-foreground">Aucune permission accordée.</p>}</div>}
    </section>}
  </div>
}
