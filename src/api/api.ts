// Point d'entrée historique : conserve tous les imports existants
// (`import api, { fetchTextes, ... } from "@/.../api"`) inchangés.
// Le code est désormais découpé dans le dossier ./api/ — voir ./api/index.ts.
export { default, SERVER_URL } from "@/api/index"
export * from "@/api/index"