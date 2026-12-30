// Calculs du classement : tout part de resultats.json, rien n'est saisi à la main.
// Partagé par la page (app.js) et par la vérification au build (scripts/build.mjs).

export const slug = (nom) => nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

// Lève une erreur claire si le fichier est mal rempli (le site en ligne reste alors inchangé)
export function verifier({ bareme, alias = {}, editions }) {
  if (!Array.isArray(bareme) || !bareme.length || bareme.some((p) => typeof p !== 'number')) throw new Error('« bareme » doit être une liste de nombres')
  if (!Array.isArray(editions) || !editions.length) throw new Error('« editions » est vide')
  const annees = new Set()
  const noms = new Map()
  for (const { annee, classement } of editions) {
    if (!Number.isInteger(annee)) throw new Error(`année invalide : ${annee}`)
    if (annees.has(annee)) throw new Error(`${annee} apparaît deux fois`)
    annees.add(annee)
    if (!Array.isArray(classement) || !classement.length) throw new Error(`${annee} : classement vide`)
    const vus = new Set()
    for (const brut of classement) {
      if (brut === null) continue
      if (typeof brut !== 'string' || !slug(brut)) throw new Error(`${annee} : nom invalide (${JSON.stringify(brut)}), mettre null si la place est inconnue`)
      const nom = alias[brut] ?? brut
      const id = slug(nom)
      if (vus.has(id)) throw new Error(`${annee} : ${nom} est classé deux fois`)
      vus.add(id)
      if (noms.has(id) && noms.get(id) !== nom) throw new Error(`« ${noms.get(id)} » et « ${nom} » : même joueur écrit de deux façons`)
      noms.set(id, nom)
    }
  }
}

function joueurs({ bareme, alias = {} }, editions) {
  const parId = new Map()
  editions.forEach(({ annee, classement }, i) => classement.forEach((brut, k) => {
    if (brut === null) return
    const nom = alias[brut] ?? brut
    const id = slug(nom)
    if (!parId.has(id)) parId.set(id, { id, nom, places: {}, points: 0, titres: 0, podiums: 0, presences: 0, meilleure: Infinity, somme: 0, serie: 0, enCours: 0, derniere: -2 })
    const j = parId.get(id)
    const place = k + 1
    j.places[annee] = place
    j.points += bareme[k] ?? 0
    j.titres += place === 1
    j.podiums += place <= 3
    j.presences++
    j.somme += place
    j.meilleure = Math.min(j.meilleure, place)
    j.enCours = j.derniere === i - 1 ? j.enCours + 1 : 1
    j.serie = Math.max(j.serie, j.enCours)
    j.derniere = i
  }))
  return [...parId.values()].map((j) => ({ ...j, moyenne: j.somme / j.presences, ratio: j.points / j.presences }))
}

// Rang partagé uniquement en cas d'égalité parfaite sur tous les critères
const CROISSANT = ['meilleure', 'moyenne'] // plus petit = mieux
const DEPARTAGE = ['points', 'titres', 'podiums', 'meilleure']
export function classer(liste, critere = 'points') {
  const cles = [critere, ...DEPARTAGE.filter((c) => c !== critere)]
  const cmp = (a, b) => {
    for (const c of cles) if (a[c] !== b[c]) return CROISSANT.includes(c) ? a[c] - b[c] : b[c] - a[c]
    return 0
  }
  const tri = [...liste].sort((a, b) => cmp(a, b) || a.nom.localeCompare(b.nom, 'fr'))
  let rang = 0
  return tri.map((j, i) => {
    if (!i || cmp(tri[i - 1], j)) rang = i + 1
    return { ...j, rang }
  })
}

export function calculer(data) {
  verifier(data)
  const nommer = (n) => (n === null ? null : data.alias?.[n] ?? n)
  const editions = [...data.editions].sort((a, b) => a.annee - b.annee).map((e) => ({ ...e, classement: e.classement.map(nommer) }))
  const avant = new Map(classer(joueurs(data, editions.slice(0, -1))).map((j) => [j.id, j.rang]))
  // evolution : places gagnées depuis l'édition précédente, null pour un nouveau venu
  const classement = classer(joueurs(data, editions)).map((j) => ({ ...j, evolution: avant.has(j.id) ? avant.get(j.id) - j.rang : null }))
  return { bareme: data.bareme, editions, annees: editions.map((e) => e.annee), classement }
}
