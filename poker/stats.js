// Calculs du classement : tout part de resultats.json, rien n'est saisi à la main.
// Partagé par la page (app.js) et par la vérification au build (scripts/build.mjs).
//
// Une « mise » = une cave, une recave ou un add-on. On compte des mises et pas des
// euros : le prix d'une cave a pu changer d'une édition à l'autre.

export const slug = (nom) => nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export const ILLISIBLE = '?' // ligne de la feuille comptée dans les totaux, sans joueur associé

// Lève une erreur claire si le fichier est mal rempli (le site en ligne reste alors inchangé)
export function verifier({ bareme, alias = {}, editions }) {
  if (!Array.isArray(bareme) || !bareme.length || bareme.some((p) => typeof p !== 'number')) throw new Error('« bareme » doit être une liste de nombres')
  if (!Array.isArray(editions) || !editions.length) throw new Error('« editions » est vide')
  const annees = new Set()
  const noms = new Map()
  const controler = (annee, liste, ou) => {
    const vus = new Set()
    for (const brut of liste) {
      if (typeof brut !== 'string' || !slug(brut)) throw new Error(`${annee} : nom invalide (${JSON.stringify(brut)}) dans ${ou}`)
      const nom = alias[brut] ?? brut
      const id = slug(nom)
      if (vus.has(id)) throw new Error(`${annee} : ${nom} apparaît deux fois dans ${ou}`)
      vus.add(id)
      if (noms.has(id) && noms.get(id) !== nom) throw new Error(`« ${noms.get(id)} » et « ${nom} » : même joueur écrit de deux façons`)
      noms.set(id, nom)
    }
  }
  for (const { annee, payes, classement, feuille = {} } of editions) {
    if (!Number.isInteger(annee)) throw new Error(`année invalide : ${annee}`)
    if (annees.has(annee)) throw new Error(`${annee} apparaît deux fois`)
    annees.add(annee)
    if (!Array.isArray(classement) || !classement.length) throw new Error(`${annee} : classement vide`)
    if (!Number.isInteger(payes) || payes < 1) throw new Error(`${annee} : « payes » (nombre de places payées) manquant`)
    controler(annee, classement.filter((n) => n !== null), 'le classement')
    controler(annee, Object.keys(feuille).filter((n) => n !== ILLISIBLE), 'la feuille')
    for (const [nom, m] of Object.entries(feuille)) {
      if (!Array.isArray(m) || m.length !== 2 || m.some((v) => !Number.isInteger(v) || v < 0)) throw new Error(`${annee} : ${nom} doit valoir [recaves, add-on]`)
    }
  }
}

function joueurs({ bareme }, editions) {
  const parId = new Map()
  const fiche = (nom) => {
    const id = slug(nom)
    if (!parId.has(id)) {
      parId.set(id, { id, nom, places: {}, engagements: {}, points: 0, titres: 0, podiums: 0, payees: 0, top: 0, presences: 0,
        meilleure: Infinity, somme: 0, caves: 0, recaves: 0, addons: 0, mises: 0, pointsMises: 0, maxRecaves: 0, anneeMax: null })
    }
    return parId.get(id)
  }
  for (const { annee, payes, classement, feuille } of editions) {
    const presents = new Set()
    classement.forEach((nom, k) => {
      if (nom === null) return
      const j = fiche(nom)
      const place = k + 1
      j.places[annee] = place
      j.points += bareme[k] ?? 0
      j.titres += place === 1
      j.podiums += place <= 3
      j.payees += place <= payes
      j.top++
      j.somme += place
      j.meilleure = Math.min(j.meilleure, place)
      presents.add(j)
    })
    for (const [nom, [recaves, addons]] of Object.entries(feuille)) {
      if (nom === ILLISIBLE) continue
      const j = fiche(nom)
      j.engagements[annee] = { recaves, addons, mises: 1 + recaves + addons }
      j.caves++
      j.recaves += recaves
      j.addons += addons
      j.mises += 1 + recaves + addons
      j.pointsMises += bareme[j.places[annee] - 1] ?? 0
      if (recaves > j.maxRecaves) { j.maxRecaves = recaves; j.anneeMax = annee }
      presents.add(j)
    }
    for (const j of presents) j.presences++
  }
  return [...parId.values()].map((j) => ({ ...j,
    moyenne: j.top ? j.somme / j.top : null,
    rendement: j.mises ? j.pointsMises / j.mises : null, // points des seules éditions dont on a la feuille
  }))
}

// Rang partagé uniquement en cas d'égalité parfaite sur tous les critères
const DEPARTAGE = ['points', 'titres', 'podiums', 'meilleure']
export function classer(liste, critere = 'points') {
  const cles = [critere, ...DEPARTAGE.filter((c) => c !== critere)]
  const cmp = (a, b) => {
    for (const c of cles) if (a[c] !== b[c]) return c === 'meilleure' ? a[c] - b[c] : b[c] - a[c]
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
  const editions = [...data.editions].sort((a, b) => a.annee - b.annee).map((e) => {
    const feuille = Object.fromEntries(Object.entries(e.feuille ?? {}).map(([n, m]) => [nommer(n), m]))
    const lignes = Object.values(feuille)
    const somme = (i) => lignes.reduce((t, m) => t + m[i], 0)
    const totaux = lignes.length ? { joueurs: lignes.length, recaves: somme(0), addons: somme(1), mises: lignes.length + somme(0) + somme(1) } : null
    return { ...e, classement: e.classement.map(nommer), feuille, totaux }
  })
  const avant = new Map(classer(joueurs(data, editions.slice(0, -1))).filter((j) => j.top).map((j) => [j.id, j.rang]))
  // evolution : places gagnées depuis l'édition précédente, null pour une première entrée au classement
  const classement = classer(joueurs(data, editions)).map((j) => ({ ...j, evolution: avant.has(j.id) ? avant.get(j.id) - j.rang : null }))
  return { bareme: data.bareme, editions, annees: editions.map((e) => e.annee), classement }
}
