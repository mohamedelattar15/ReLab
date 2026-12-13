type EquipmentFields = {
  name: string
  category: string
  description: string
  pricePerDayCents: number
  accessories: string[]
  publishedAt: Date | string | null
}

export function EquipmentForm({ action, equipment }: { action: string; equipment?: EquipmentFields }) {
  return (
    <form className="auth-form equipment-form" method="post" action={action}>
      {equipment && <input type="hidden" name="action" value="update" />}
      <label>
        Nom de l’équipement
        <input name="name" defaultValue={equipment?.name} maxLength={120} required />
      </label>
      <label>
        Catégorie
        <input name="category" defaultValue={equipment?.category} maxLength={80} required />
      </label>
      <label>
        Description
        <textarea name="description" defaultValue={equipment?.description} maxLength={2000} rows={4} required />
      </label>
      <label>
        Tarif journalier en DH
        <input name="price" inputMode="decimal" aria-describedby="equipment-price-help"
          defaultValue={equipment ? (equipment.pricePerDayCents / 100).toFixed(2) : '0'} maxLength={11} required />
      </label>
      <span id="equipment-price-help">Saisissez 0 pour un prêt gratuit.</span>
      <label>
        Accessoires (un par ligne)
        <textarea name="accessories" defaultValue={equipment?.accessories.join('\n')} maxLength={2500} rows={3} />
      </label>
      <label className="equipment-publication">
        <input type="checkbox" name="published" defaultChecked={Boolean(equipment?.publishedAt)} />
        Publier dans le catalogue
      </label>
      <button type="submit">{equipment ? 'Enregistrer les modifications' : 'Créer la fiche'}</button>
    </form>
  )
}
