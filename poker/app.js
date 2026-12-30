import { calculer, classer, slug } from './stats.js'

const $ = (id) => document.getElementById(id)
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const ord = (n) => (n === 1 ? '1er' : `${n}e`)
const pl = (n, mot) => `${n} ${mot}${n > 1 && !mot.endsWith('s') ? 's' : ''}`
const liste = new Intl.ListFormat('fr', { type: 'conjunction' })
const virgule = (n) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })
const couleur = (p) => (!p ? 'p0' : p === 1 ? 'p1' : p <= 3 ? 'p3' : '')
const COLONNES = { points: 'Points', titres: 'Titres', payees: 'Payées', podiums: 'Podiums', presences: 'Particip.', mises: 'Mises', recaves: 'Recaves' }

function demarrer(S) {
  const { classement, editions, annees, bareme } = S
  const n = annees.length
  document.documentElement.style.setProperty('--n', n)

  const classes = classement.filter((j) => j.top)
  $('accroche').textContent = `${n} éditions de ${annees[0]} à ${annees[n - 1]}, ${classement.length} joueurs, ${classes.length} classés`

  /* Tableau : sur téléphone, seules les 6 dernières éditions sont affichées (classe « vieux ») */
  const vieux = (i) => (i < n - 6 ? ' vieux' : '')

  // Page Classement : rang (écrit une seule fois pour les ex æquo), nom, points, places qui ont rapporté, participations
  const medailles = ['🥇', '🥈', '🥉']
  const marques = classement.filter((j) => j.points)
  $('annees').textContent = annees.join(' / ')
  $('general').innerHTML = `<thead><tr><th scope="col">Classement</th><th scope="col">Nom</th><th scope="col">Points</th><th scope="col">Détails</th><th scope="col">Participations</th></tr></thead><tbody>
    ${marques.map((j, i) => {
      const exaequo = i && marques[i - 1].rang === j.rang
      const details = annees.filter((a) => bareme[j.places[a] - 1]).map((a) => `<span>${a} : <b>${ord(j.places[a])}</b></span>`).join(', ')
      return `<tr><td><span class="medaille" aria-hidden="true">${exaequo ? '' : medailles[j.rang - 1] ?? ''}</span><span class="${exaequo ? 'sr' : ''}">${ord(j.rang)}</span></td>
        <td><button type="button" data-j="${j.id}">${esc(j.nom)}</button></td><td><b>${j.points}</b><small> ${j.points > 1 ? 'pts' : 'pt'}</small></td><td>${details}</td><td>${j.presences}<small> particip.</small></td></tr>`
    }).join('')}</tbody>`

  const trophee = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H4v1.500A3.500 3.500 0 0 0 7.500 11M17 6h3v1.500a3.500 3.500 0 0 1-3.500 3.500M12 15v3M8.500 21v-1.500A1.500 1.500 0 0 1 10 18h4a1.500 1.500 0 0 1 1.500 1.500V21z"/></svg>'
  const vainqueurs = editions.map((e) => ({ annee: e.annee, j: classement.find((j) => e.classement[0] && j.id === slug(e.classement[0])) })).filter((v) => v.j)
  $('champions').innerHTML = vainqueurs.map(({ annee, j }) => `<li><span>${annee}</span>${trophee}<button type="button" data-j="${j.id}">${esc(j.nom)}</button><small>${pl(j.titres, 'titre')}</small></li>`).join('')
  // Points identifiés : ceux des places dont on connaît le joueur, sur tous ceux mis en jeu
  const identifies = classement.reduce((t, j) => t + j.points, 0)
  const enJeu = n * bareme.reduce((t, p) => t + p, 0)
  $('historique').innerHTML = [['Éditions disputées', n], ['Joueurs recensés', classement.length], ['Champions différents', new Set(vainqueurs.map((v) => v.j.id)).size], ['Points attribués identifiés', `${identifies} / ${enJeu}`]]
    .map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('')

  // Case d'une année : place, simple participation, ou rien
  const caseAnnee = (j, a) => {
    if (j.places[a]) return `<i class="${couleur(j.places[a])}">${j.places[a]}</i>`
    return j.present[a] ? '<i class="pr"><span aria-hidden="true">•</span><span class="sr">a joué, hors classement</span></i>' : '<i></i>'
  }
  let critere = 'points'
  let tous = false
  const dessiner = () => {
    const q = slug($('recherche').value)
    // La recherche porte sur tout le monde ; sinon les joueurs jamais classés sont repliés
    const lignes = classer(classement, critere).filter((j) => (q ? j.id.includes(q) : tous || j.top))
    $('tous').hidden = !!q || classes.length === classement.length
    $('tous').textContent = tous ? 'Masquer les joueurs jamais classés' : `Afficher les ${classement.length - classes.length} joueurs jamais classés`
    $('tous').setAttribute('aria-expanded', tous)
    const actif = (c) => (c === critere ? ' actif' : '')
    $('tableau').innerHTML = `<thead><tr><th scope="col" class="rang"><span class="sr">Rang</span></th><th scope="col" class="joueur">Joueur</th>
      ${annees.map((a, i) => `<th scope="col" class="annee${vieux(i)}"><span class="siecle">${String(a).slice(0, 2)}</span>${String(a).slice(2)}</th>`).join('')}
      ${Object.entries(COLONNES).map(([c, l]) => `<th scope="col" class="val${actif(c)}"${c === critere ? ' aria-sort="descending"' : ''}><button type="button" data-tri="${c}">${l}</button></th>`).join('')}</tr></thead><tbody>
      ${lignes.map((j) => `<tr><td class="rang">${j.rang}</td>
        <td class="joueur"><button type="button" data-j="${j.id}">${esc(j.nom)}</button></td>
        ${annees.map((a, i) => `<td class="annee${vieux(i)}">${caseAnnee(j, a)}</td>`).join('')}
        ${Object.keys(COLONNES).map((c) => `<td class="val${actif(c)}">${j[c]}</td>`).join('')}</tr>`).join('')}</tbody>`
    $('tableau').hidden = !lignes.length
    $('vide').textContent = lignes.length ? '' : 'Aucun joueur à ce nom dans les classements.'
  }
  // Tri : en-têtes de colonnes, ou onglets sur petit écran (les deux restent d'accord)
  const trier = (c) => { critere = c; document.querySelectorAll('[name=tri]').forEach((r) => { r.checked = r.value === c }); dessiner() }
  $('tri').addEventListener('change', (e) => trier(e.target.value))
  $('tableau').addEventListener('click', (e) => {
    const c = e.target.closest('[data-tri]')?.dataset.tri
    if (c) { trier(c); document.querySelector(`[data-tri=${c}]`).focus() }
  })
  $('recherche').addEventListener('input', dessiner)
  $('tous').addEventListener('click', () => { tous = !tous; dessiner() })
  dessiner()

  /* Éditions, la plus récente d'abord */
  const bouton = (nom) => (nom ? `<button type="button" data-j="${slug(nom)}">${esc(nom)}</button>` : '<span class="inconnu">Inconnu</span>')
  const recentes = [...editions].reverse()
  $('grille').innerHTML = `<thead><tr><th scope="col">Place</th>${recentes.map((e) => `<th scope="col">${e.annee}</th>`).join('')}</tr></thead><tbody>
    ${Array.from({ length: Math.max(...editions.map((e) => e.classement.length)) }, (_, i) => `<tr><th scope="row">${i + 1}</th>${recentes.map(({ classement: c, payes }) => `<td class="${i < payes ? 'paye' : ''}">${i < c.length ? bouton(c[i]) : ''}</td>`).join('')}</tr>`).join('')}</tbody>
    <tfoot>${[['Joueurs', (e) => e.totaux?.joueurs ?? `${e.auMoins}+`], ['Recaves', (e) => e.totaux?.recaves], ['Add-ons', (e) => e.totaux?.addons], ['Mises', (e) => e.totaux?.mises], ['Payées', (e) => e.payes]]
      .map(([t, f]) => `<tr><th scope="row">${t}</th>${recentes.map((e) => `<td>${f(e) ?? '<span class="inconnu">n.c.</span>'}</td>`).join('')}</tr>`).join('')}</tfoot>`

  /* Mises */
  const manquantes = editions.filter((e) => !e.totaux).map((e) => e.annee)
  if (manquantes.length) $('sans-feuille').textContent = ` Mises de ${liste.format(manquantes.map(String))} inconnues, non comptées.`
  const palmares = (titre, note, vivier, cle, valeur, detail) => `<article><h3>${titre}</h3><p class="note">${note}</p><ol>${
    vivier.filter((j) => j[cle] > 0).sort((a, b) => b[cle] - a[cle] || b.presences - a.presences || a.nom.localeCompare(b.nom, 'fr')).slice(0, 8)
      .map((j) => `<li><button type="button" data-j="${j.id}"><span>${esc(j.nom)}</span><small>${detail(j)}</small><b>${valeur(j)}</b></button></li>`).join('')}</ol></article>`
  $('palmares').innerHTML = [
    palmares('Les plus gros fishs 🐟', 'Le plus de mises, jamais une place payée', classement.filter((j) => !j.payees), 'mises', (j) => j.mises, (j) => `${pl(j.caves, 'cave')}, ${pl(j.recaves, 'recave')}, ${pl(j.addons, 'add-on')}`),
    palmares('Plus gros miseurs', 'Total des mises, toutes éditions', classement, 'mises', (j) => j.mises, (j) => (j.payees ? `${j.payees} place${j.payees > 1 ? 's' : ''} payée${j.payees > 1 ? 's' : ''}` : 'jamais payé')),
    palmares('Rois de la recave', 'Total des recaves, toutes éditions', classement, 'recaves', (j) => j.recaves, (j) => `jusqu'à ${j.maxRecaves} en ${j.anneeMax}`),
    palmares('Meilleur rendement', 'Points par mise, dès 2 participations', classement.filter((j) => j.caves > 1), 'rendement', (j) => virgule(j.rendement), (j) => `${pl(j.pointsMises, 'point')} pour ${pl(j.mises, 'mise')}`),
  ].join('')

  /* Records */
  const record = (titre, cle, dire, vivier = classement, sens = Math.max) => {
    if (!vivier.length) return ''
    const max = sens(...vivier.map((j) => j[cle]))
    const qui = vivier.filter((j) => j[cle] === max).map((j) => j.nom)
    const noms = qui.length > 3 ? `${qui.length} joueurs` : liste.format(qui)
    return `<div><dt>${titre}</dt><dd>${esc(noms)}</dd><dd>${dire(max)}</dd></div>`
  }
  const pleine = editions.filter((e) => e.totaux).sort((a, b) => b.totaux.joueurs - a.totaux.joueurs)[0]
  $('liste-records').innerHTML = [
    record('Meilleur total', 'points', (v) => pl(v, 'point')),
    record('Le plus de titres', 'titres', (v) => `${pl(v, 'titre')}${v === 1 ? ' chacun' : ''}`),
    record('Le plus souvent payé', 'payees', (v) => `${v} fois en ${n} éditions`),
    record('Le plus fidèle', 'presences', (v) => `${v} éditions sur ${n}`),
    record('Le plus généreux', 'mises', (v) => `${v} mises, jamais payé`, classement.filter((j) => !j.payees)),
    pleine ? `<div><dt>Plus grosse édition</dt><dd>${pleine.annee}</dd><dd>${pleine.totaux.joueurs} joueurs, ${pleine.totaux.mises} mises</dd></div>` : '',
  ].join('')
  $('bareme').innerHTML = bareme.map((p, i) => `<li><span>${ord(i + 1)}</span> <b>${p}</b></li>`).join('') + `<li><span>${ord(bareme.length + 1)} et +</span> <b>0</b></li>`
  $('maj').textContent = `Mis à jour après l'édition ${annees[n - 1]}`

  /* Pages : #classement, #statistiques, #editions. Fiche joueur, adressable par lien (#joueur-thib) */
  const fiche = $('fiche')
  const ouvrir = (id) => {
    const j = classement.find((x) => x.id === id)
    if (!j) return
    const max = Math.max(...editions.map((e) => e.classement.length))
    fiche.innerHTML = `<button type="button" id="fermer" aria-label="Fermer"><svg viewBox="0 0 20 20"><path d="m3 3 14 14M17 3 3 17"/></svg></button>
      <h2 id="fiche-nom">${esc(j.nom)}</h2><p>${j.top ? `${ord(j.rang)} au classement général, ${pl(j.points, 'point')}` : 'Pas encore entré au classement'}</p>
      <ol class="parcours${j.top ? '' : ' plat'}" aria-label="Place par édition">${annees.map((a) => {
        const p = j.places[a]
        return `<li class="${couleur(p)}"><b>${p ? ord(p) : j.present[a] ? '•' : ''}</b><i style="--h:${p ? ((max + 1 - p) / max) * 100 : 0}px"></i>${a}<small>${j.engagements[a] ? `${j.engagements[a].mises}<span class="sr"> mises</span>` : '–'}</small></li>`
      }).join('')}</ol>
      <p class="cle">Sous chaque année : nombre de mises, soit ${j.mises} au total</p>
      <dl>${[['Titres', j.titres], ['Podiums', j.podiums], ['Places payées', j.payees], ['Participations', j.presences], ['Meilleure place', j.top ? ord(j.meilleure) : '–'], ['Place moyenne', j.top ? virgule(j.moyenne) : '–'], ['Caves', j.caves], ['Recaves', j.recaves], ['Add-ons', j.addons]]
        .map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('')}</dl>`
    if (!fiche.open) fiche.showModal()
  }
  const VUES = ['classement', 'statistiques', 'editions']
  const montrer = (vue) => {
    for (const v of VUES) {
      $(`vue-${v}`).hidden = v !== vue
      const lien = document.querySelector(`nav [href="#${v}"]`)
      if (v === vue) lien.setAttribute('aria-current', 'page')
      else lien.removeAttribute('aria-current')
    }
  }
  let vue = 'classement'
  const suivreLien = () => {
    const h = location.hash.slice(1)
    // #mises et #records : anciens liens
    const cible = VUES.includes(h) ? h : ['mises', 'records'].includes(h) ? 'statistiques' : h.startsWith('joueur-') ? vue : 'classement'
    if (cible !== vue) scrollTo(0, 0)
    montrer(vue = cible)
    const id = location.hash.match(/^#joueur-(.+)/)?.[1]
    if (id) ouvrir(id)
    else if (fiche.open) fiche.close()
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-j]')
    if (b) { history.replaceState(null, '', `#joueur-${b.dataset.j}`); ouvrir(b.dataset.j) }
    else if (e.target === fiche || e.target.closest('#fermer')) fiche.close()
  })
  fiche.addEventListener('close', () => { if (location.hash.startsWith('#joueur-')) history.replaceState(null, '', `#${vue}`) })
  addEventListener('hashchange', suivreLien)
  suivreLien()
}

try {
  const r = await fetch('resultats.json', { cache: 'no-cache' })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  demarrer(calculer(await r.json()))
} catch (e) {
  console.error(e)
  $('erreur').textContent = "Le classement n'a pas pu être chargé. Rechargez la page dans un instant."
}
