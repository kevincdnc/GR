import { calculer, classer, slug } from './stats.js'

const $ = (id) => document.getElementById(id)
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const ord = (n) => (n === 1 ? '1er' : `${n}e`)
const pl = (n, mot) => `${n} ${mot}${n > 1 && !mot.endsWith('s') ? 's' : ''}`
const liste = new Intl.ListFormat('fr', { type: 'conjunction' })
const virgule = (n) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })
const caves = (v) => `${v} ${v > 1 ? 'caves/add-ons' : 'cave/add-on'}`
const TOP = 20 // lignes du classement avant « Afficher plus »
const couleur = (p) => (!p ? 'p0' : p === 1 ? 'p1' : p <= 3 ? 'p3' : '')


function demarrer(S) {
  const { classement, editions, annees, bareme } = S
  const n = annees.length
  document.documentElement.style.setProperty('--n', n)

  // Classement : rang (écrit une seule fois pour les ex æquo), nom, participations, places qui ont rapporté, points
  const medailles = ['🥇', '🥈', '🥉']
  const marques = classement.filter((j) => j.points)
  $('annees').textContent = annees.join(' / ')
  $('general').innerHTML = `<thead><tr><th scope="col">Classement</th><th scope="col">Nom</th><th scope="col">Participations</th><th scope="col">Détails</th><th scope="col">Points</th></tr></thead><tbody>
    ${marques.map((j, i) => {
      const exaequo = i && marques[i - 1].rang === j.rang
      const details = annees.filter((a) => bareme[j.places[a] - 1]).map((a) => `<span>${a} : <b>${ord(j.places[a])}</b></span>`).join(', ')
      return `<tr${i < TOP ? '' : ' hidden'}><td><span class="medaille" aria-hidden="true">${exaequo ? '' : medailles[j.rang - 1] ?? ''}</span><span class="${exaequo ? 'sr' : ''}">${ord(j.rang)}</span></td>
        <td><button type="button" data-j="${j.id}">${esc(j.nom)}</button></td><td>${j.presences}<small> particip.</small></td><td>${details}</td><td><b>${j.points}</b><small> ${j.points > 1 ? 'pts' : 'pt'}</small></td></tr>`
    }).join('')}</tbody>`

  const suite = [...$('general').tBodies[0].rows].slice(TOP)
  $('plus').hidden = !suite.length
  $('plus').textContent = 'Afficher plus'
  $('plus').addEventListener('click', () => {
    const ouvrir = suite[0].hidden
    for (const tr of suite) tr.hidden = !ouvrir
    $('plus').textContent = ouvrir ? 'Afficher moins' : 'Afficher plus'
    $('plus').setAttribute('aria-expanded', ouvrir)
  })

  const trophee = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H4v1.500A3.500 3.500 0 0 0 7.500 11M17 6h3v1.500a3.500 3.500 0 0 1-3.500 3.500M12 15v3M8.500 21v-1.500A1.500 1.500 0 0 1 10 18h4a1.500 1.500 0 0 1 1.500 1.500V21z"/></svg>'
  const vainqueurs = editions.map((e) => ({ annee: e.annee, j: classement.find((j) => e.classement[0] && j.id === slug(e.classement[0])) })).filter((v) => v.j)
  $('champions').innerHTML = vainqueurs.map(({ annee, j }) => `<li><span>${annee}</span>${trophee}<button type="button" data-j="${j.id}">${esc(j.nom)}</button><small>${pl(j.titres, 'titre')}</small></li>`).join('')
  const pleine = editions.filter((e) => e.totaux).sort((a, b) => b.totaux.joueurs - a.totaux.joueurs)[0]
  $('historique').innerHTML = [
    ['Éditions disputées', n],
    ['Joueurs différents', classement.length],
    ['Champions différents', new Set(vainqueurs.map((v) => v.j.id)).size],
    ['Total cave/add-on', editions.reduce((t, e) => t + (e.totaux?.mises ?? 0), 0)],
    ['Présents à chaque édition', pl(classement.filter((j) => j.presences === n).length, 'joueur')],
    pleine && ['Plus grosse édition', `${pleine.annee}<small>${pleine.totaux.joueurs} joueurs</small>`],
  ].filter(Boolean).map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('')

  /* Éditions, la plus récente d'abord */
  const bouton = (nom) => (nom ? `<button type="button" data-j="${slug(nom)}">${esc(nom)}</button>` : '<span class="inconnu">Inconnu</span>')
  const recentes = [...editions].reverse()
  $('grille').innerHTML = `<thead><tr><th scope="col">Place</th>${recentes.map((e) => `<th scope="col">${e.annee}</th>`).join('')}</tr></thead><tbody>
    ${Array.from({ length: Math.max(...editions.map((e) => e.classement.length)) }, (_, i) => `<tr><th scope="row">${i + 1}</th>${recentes.map(({ classement: c, payes }) => `<td class="${i < payes ? 'paye' : ''}">${i < c.length ? bouton(c[i]) : ''}</td>`).join('')}</tr>`).join('')}</tbody>
    <tfoot>${[['Joueurs', (e) => e.totaux?.joueurs ?? `${e.auMoins}+`], ['Cave/add-on', (e) => e.totaux?.mises], ['Payées', (e) => e.payes]]
      .map(([t, f]) => `<tr><th scope="row">${t}</th>${recentes.map((e) => `<td>${f(e) ?? '<span class="inconnu">n.c.</span>'}</td>`).join('')}</tr>`).join('')}</tfoot>`

  /* Petits classements, top 5 */
  const manquantes = editions.filter((e) => !e.totaux).map((e) => e.annee)
  if (manquantes.length) $('sans-feuille').textContent = ` ${liste.format(manquantes.map(String))} non compté, feuille d'inscription manquante.`
  const palmares = (titre, note, vivier, cle, valeur, detail, departage = 'presences') => `<article><h3>${titre}</h3><p class="note">${note}</p><ol>${
    vivier.filter((j) => j[cle] > 0).sort((a, b) => b[cle] - a[cle] || b[departage] - a[departage] || a.nom.localeCompare(b.nom, 'fr')).slice(0, 5)
      .map((j) => `<li><button type="button" data-j="${j.id}"><span>${esc(j.nom)}</span><small>${detail(j)}</small><b>${valeur(j)}</b></button></li>`).join('')}</ol></article>`
  $('palmares').innerHTML = [
    palmares('Les meilleurs joueurs 🏆', 'Le plus de places payées', classement, 'payees', (j) => j.payees, (j) => [pl(j.points, 'point'), j.podiums && pl(j.podiums, 'podium')].filter(Boolean).join(', '), 'points'),
    palmares('Les plus gros fishs 🐟', 'Le plus de caves/add-ons, jamais une place payée', classement.filter((j) => !j.payees), 'mises', (j) => j.mises, (j) => pl(j.presences, 'participation')),
    palmares('Les habitués de la table finale 🃏', 'Le plus de fois dans les 9 premiers', classement, 'top', (j) => j.top, (j) => `meilleure place : ${ord(j.meilleure)}`, 'points'),
    palmares('Les plus rentables 🎯', 'Points par cave/add-on, dès 2 participations', classement.filter((j) => j.caves > 1), 'rendement', (j) => virgule(j.rendement), (j) => `${pl(j.pointsMises, 'point')} pour ${caves(j.mises)}`),
    palmares('Toujours là, jamais un point 💪', 'Le plus de participations sans marquer un seul point', classement.filter((j) => !j.points), 'presences', (j) => j.presences, (j) => (j.presences === n ? 'toutes les éditions' : `${j.presences} éditions sur ${n}`), 'mises'),
  ].join('')
  $('bareme').innerHTML = bareme.map((p, i) => `<li><span>${ord(i + 1)}</span> <b>${p}</b></li>`).join('') + `<li><span>${ord(bareme.length + 1)} et +</span> <b>0</b></li>`
  $('maj').textContent = `Mis à jour après l'édition ${annees[n - 1]}`

  /* Fiche joueur, adressable par lien (#joueur-thib) */
  const fiche = $('fiche')
  const ouvrir = (id) => {
    const j = classement.find((x) => x.id === id)
    if (!j) return
    const max = Math.max(...editions.map((e) => e.classement.length))
    fiche.innerHTML = `<button type="button" id="fermer" aria-label="Fermer"><svg viewBox="0 0 20 20"><path d="m3 3 14 14M17 3 3 17"/></svg></button>
      <h2 id="fiche-nom">${esc(j.nom)}</h2><p>${j.top ? `${ord(j.rang)} au classement général, ${pl(j.points, 'point')}` : 'Pas encore entré au classement'}</p>
      <ol class="parcours${j.top ? '' : ' plat'}" aria-label="Place par édition">${annees.map((a) => {
        const p = j.places[a]
        return `<li class="${couleur(p)}"><b>${p ? ord(p) : j.present[a] ? '•' : ''}</b><i style="--h:${p ? ((max + 1 - p) / max) * 100 : 0}px"></i>${a}<small>${j.engagements[a] ? `${j.engagements[a].mises}<span class="sr"> caves/add-ons</span>` : '–'}</small></li>`
      }).join('')}</ol>
      <p class="cle">Sous chaque année : nombre de caves/add-ons, soit ${j.mises} au total</p>
      <dl>${[['Titres', j.titres], ['Podiums', j.podiums], ['Places payées', j.payees], ['Participations', j.presences], ['Meilleure place', j.top ? ord(j.meilleure) : '–'], ['Place moyenne', j.top ? virgule(j.moyenne) : '–']]
        .map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('')}</dl>`
    if (!fiche.open) fiche.showModal()
  }
  const suivreLien = () => {
    const id = location.hash.match(/^#joueur-(.+)/)?.[1]
    if (id) ouvrir(id)
    else if (fiche.open) fiche.close()
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-j]')
    if (b) { history.replaceState(null, '', `#joueur-${b.dataset.j}`); ouvrir(b.dataset.j) }
    else if (e.target === fiche || e.target.closest('#fermer')) fiche.close()
  })
  fiche.addEventListener('close', () => { if (location.hash.startsWith('#joueur-')) history.replaceState(null, '', location.pathname + location.search) })
  addEventListener('hashchange', suivreLien)
  suivreLien()
  // Le contenu vient d'arriver : se replacer sur la section demandée par le lien
  if (['#statistiques', '#editions'].includes(location.hash)) $(location.hash.slice(1)).scrollIntoView()
}

try {
  const r = await fetch('resultats.json', { cache: 'no-cache' })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  demarrer(calculer(await r.json()))
} catch (e) {
  console.error(e)
  $('erreur').textContent = "Le classement n'a pas pu être chargé. Rechargez la page dans un instant."
}
