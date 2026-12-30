import { calculer, classer, slug } from './stats.js'

const $ = (id) => document.getElementById(id)
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const ord = (n) => (n === 1 ? '1er' : `${n}e`)
const pl = (n, mot) => `${n} ${mot}${n > 1 && !mot.endsWith('s') ? 's' : ''}`
const liste = new Intl.ListFormat('fr', { type: 'conjunction' })
const virgule = (n) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })
const decimale = (n) => n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const couleur = (p) => (!p ? 'p0' : p === 1 ? 'p1' : p <= 3 ? 'p3' : '')
const COLONNES = { points: 'Points', ratio: 'Pts/éd.', titres: 'Titres', podiums: 'Podiums', presences: 'Présences', moyenne: 'Place moy.', meilleure: 'Meilleure' }

function demarrer(S) {
  const { classement, editions, annees, bareme } = S
  const n = annees.length
  document.documentElement.style.setProperty('--n', n)

  $('accroche').textContent = `${n} éditions de ${annees[0]} à ${annees[n - 1]}, ${classement.length} joueurs classés`

  /* Tableau : sur téléphone, seules les 6 dernières éditions sont affichées (classe « vieux ») */
  const vieux = (i) => (i < n - 6 ? ' vieux' : '')
  const mouvement = ({ evolution: e }) => {
    if (e === null) return '<span class="new">Nouveau</span>'
    if (!e) return '<span aria-label="stable">=</span>'
    return `<span class="${e > 0 ? 'plus' : ''}">${e > 0 ? '+' : '−'}${Math.abs(e)}</span>`
  }
  let critere = 'points'
  const dessiner = () => {
    const q = slug($('recherche').value)
    const lignes = classer(classement, critere).filter((j) => j.id.includes(q))
    const actif = (c) => (c === critere ? ' actif' : '')
    $('tableau').innerHTML = `<thead><tr><th scope="col" class="rang"><span class="sr">Rang</span></th><th scope="col" class="joueur">Joueur</th>
      ${n > 1 ? `<th scope="col" class="evol" title="Places gagnées ou perdues au général depuis ${annees[n - 2]}">Évol.</th>` : ''}
      ${annees.map((a, i) => `<th scope="col" class="annee${vieux(i)}"><span class="siecle">${String(a).slice(0, 2)}</span>${String(a).slice(2)}</th>`).join('')}
      ${Object.entries(COLONNES).map(([c, l]) => `<th scope="col" class="val${actif(c)}"${c === critere ? ` aria-sort="${c === 'moyenne' || c === 'meilleure' ? 'ascending' : 'descending'}"` : ''}><button type="button" data-tri="${c}">${l}</button></th>`).join('')}</tr></thead><tbody>
      ${lignes.map((j) => `<tr><td class="rang">${j.rang}</td>
        <td class="joueur"><button type="button" data-j="${j.id}">${esc(j.nom)}</button></td>
        ${n > 1 ? `<td class="evol">${critere === 'points' ? mouvement(j) : ''}</td>` : ''}
        ${annees.map((a, i) => `<td class="annee${vieux(i)}"><i class="${couleur(j.places[a])}">${j.places[a] ?? '<span aria-hidden="true">·</span><span class="sr">non classé</span>'}</i></td>`).join('')}
        ${Object.keys(COLONNES).map((c) => `<td class="val${actif(c)}">${c === 'moyenne' || c === 'ratio' ? decimale(j[c]) : j[c]}</td>`).join('')}</tr>`).join('')}</tbody>`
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
  dessiner()

  /* Éditions, la plus récente d'abord */
  const bouton = (nom) => (nom ? `<button type="button" data-j="${slug(nom)}">${esc(nom)}</button>` : '<span class="inconnu">Inconnu</span>')
  const recentes = [...editions].reverse()
  $('grille').innerHTML = `<thead><tr><th scope="col">Place</th>${recentes.map((e) => `<th scope="col">${e.annee}</th>`).join('')}</tr></thead><tbody>
    ${Array.from({ length: Math.max(...editions.map((e) => e.classement.length)) }, (_, i) => `<tr><th scope="row">${i + 1}</th>${recentes.map(({ classement: c }) => `<td>${i < c.length ? bouton(c[i]) : ''}</td>`).join('')}</tr>`).join('')}</tbody>`

  /* Records */
  const record = (titre, cle, dire, vivier = classement, sens = Math.max) => {
    if (!vivier.length) return ''
    const max = sens(...vivier.map((j) => j[cle]))
    const qui = vivier.filter((j) => j[cle] === max).map((j) => j.nom)
    const noms = qui.length > 3 ? `${qui.length} joueurs` : liste.format(qui)
    return `<div><dt>${titre}</dt><dd>${esc(noms)}</dd><dd>${dire(max)}</dd></div>`
  }
  $('liste-records').innerHTML = [
    record('Meilleur total', 'points', (v) => pl(v, 'point')),
    record('Le plus de titres', 'titres', (v) => `${pl(v, 'titre')}${v === 1 ? ' chacun' : ''}`),
    record('Le plus de podiums', 'podiums', (v) => pl(v, 'podium')),
    record('Le plus fidèle', 'presences', (v) => `${v} éditions sur ${n}`),
    record('Meilleure moyenne', 'moyenne', (v) => `place ${virgule(v)}, dès 2 éditions`, classement.filter((j) => j.presences > 1), Math.min),
    record('Plus belle remontée', 'evolution', (v) => `+${pl(v, 'place')} en ${annees[n - 1]}`, classement.filter((j) => j.evolution > 0)),
  ].join('')
  $('bareme').innerHTML = bareme.map((p, i) => `<li><span>${ord(i + 1)}</span><b>${p}<span class="sr"> points</span></b></li>`).join('')
  $('maj').textContent = `Mis à jour après l'édition ${annees[n - 1]}`

  /* Fiche joueur, adressable par lien (#joueur-thib) */
  const fiche = $('fiche')
  const ouvrir = (id) => {
    const j = classement.find((x) => x.id === id)
    if (!j) return
    const max = Math.max(...editions.map((e) => e.classement.length))
    fiche.innerHTML = `<button type="button" id="fermer" aria-label="Fermer"><svg viewBox="0 0 20 20"><path d="m3 3 14 14M17 3 3 17"/></svg></button>
      <h2 id="fiche-nom">${esc(j.nom)}</h2><p>${ord(j.rang)} au classement général, ${pl(j.points, 'point')}</p>
      <ol class="parcours" aria-label="Place par édition">${annees.map((a) => {
        const p = j.places[a]
        return `<li class="${couleur(p)}"><b>${p ? ord(p) : '–'}</b><i style="--h:${p ? ((max + 1 - p) / max) * 100 : 0}px"></i>${a}</li>`
      }).join('')}</ol>
      <dl>${[['Titres', j.titres], ['Podiums', j.podiums], ['Présences', j.presences], ['Meilleure place', ord(j.meilleure)], ['Place moyenne', virgule(j.moyenne)], ['Points par édition', virgule(j.points / j.presences)]]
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
  fiche.addEventListener('close', () => { if (location.hash.startsWith('#joueur-')) history.replaceState(null, '', '#classement') })
  addEventListener('hashchange', suivreLien)
  suivreLien()
}

try {
  const r = await fetch('resultats.json', { cache: 'no-cache' })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  demarrer(calculer(await r.json()))
} catch (e) {
  console.error(e)
  $('vide').textContent = "Le classement n'a pas pu être chargé. Rechargez la page dans un instant."
}
