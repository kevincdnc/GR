import { calculer, classer, slug } from './stats.js'

const $ = (id) => document.getElementById(id)
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const ord = (n) => (n === 1 ? '1er' : `${n}e`)
const pl = (n, mot) => `${n} ${mot}${n > 1 && !mot.endsWith('s') ? 's' : ''}`
const liste = new Intl.ListFormat('fr', { type: 'conjunction' })
const virgule = (n) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })
const couleur = (p) => (!p ? 'p0' : p === 1 ? 'p1' : p <= 3 ? 'p3' : '')
const LIBELLES = { points: 'Points', titres: 'Titres', podiums: 'Podiums', presences: 'Présences' }

function demarrer(S) {
  const { classement, editions, annees, bareme } = S
  const n = annees.length
  document.documentElement.style.setProperty('--n', n)

  /* Podium */
  $('accroche').textContent = `${n} éditions de ${annees[0]} à ${annees[n - 1]}, ${classement.length} joueurs classés`
  $('podium').innerHTML = classement.slice(0, 3).map((j) => `<li><button type="button" data-j="${j.id}">
    <span class="place">${ord(j.rang)}</span><span class="nom">${esc(j.nom)}</span>
    <span class="pts"><b>${j.points}</b> pts</span>
    <span class="detail">${pl(j.titres, 'titre')}, ${pl(j.podiums, 'podium')}, ${pl(j.presences, 'présence')}</span></button></li>`).join('')

  /* Tableau : sur téléphone, seules les 6 dernières éditions sont affichées (classe « vieux ») */
  const vieux = (i) => (i < n - 6 ? ' vieux' : '')
  const mouvement = ({ evolution: e }) => {
    if (e === null) return '<span class="new">Nouveau</span>'
    if (!e) return '<span aria-label="stable">=</span>'
    return `<span class="${e > 0 ? 'plus' : ''}">${e > 0 ? '+' : '−'}${Math.abs(e)}</span>`
  }
  const dessiner = () => {
    const critere = document.querySelector('[name=tri]:checked').value
    const q = slug($('recherche').value)
    const lignes = classer(classement, critere).filter((j) => j.id.includes(q))
    const actif = (c) => (c === critere ? ' actif' : '')
    $('tableau').innerHTML = `<thead><tr><th scope="col" class="rang"><span class="sr">Rang</span></th><th scope="col" class="joueur">Joueur</th>
      ${n > 1 ? `<th scope="col" class="evol" title="Places gagnées ou perdues au général depuis ${annees[n - 2]}">Évol.</th>` : ''}
      ${annees.map((a, i) => `<th scope="col" class="annee${vieux(i)}"><span class="siecle">${String(a).slice(0, 2)}</span>${String(a).slice(2)}</th>`).join('')}
      ${Object.entries(LIBELLES).map(([c, l]) => `<th scope="col" class="val${actif(c)}">${l}</th>`).join('')}</tr></thead><tbody>
      ${lignes.map((j) => `<tr><td class="rang">${j.rang}</td>
        <td class="joueur"><button type="button" data-j="${j.id}">${esc(j.nom)}</button></td>
        ${n > 1 ? `<td class="evol">${critere === 'points' ? mouvement(j) : ''}</td>` : ''}
        ${annees.map((a, i) => `<td class="annee${vieux(i)}"><i class="${couleur(j.places[a])}">${j.places[a] ?? '<span aria-hidden="true">·</span><span class="sr">non classé</span>'}</i></td>`).join('')}
        ${Object.keys(LIBELLES).map((c) => `<td class="val${actif(c)}">${j[c]}</td>`).join('')}</tr>`).join('')}</tbody>`
    $('tableau').hidden = !lignes.length
    $('vide').textContent = lignes.length ? '' : 'Aucun joueur à ce nom dans les classements.'
  }
  $('tri').addEventListener('change', dessiner)
  $('recherche').addEventListener('input', dessiner)
  dessiner()

  /* Éditions, la plus récente d'abord */
  const bouton = (nom) => (nom ? `<button type="button" data-j="${slug(nom)}">${esc(nom)}</button>` : '<span>Inconnu</span>')
  $('grille').innerHTML = [...editions].reverse().map(({ annee, classement: c }) => `<article><h3>${annee}</h3>
    <ol>${c.map((nom, i) => `<li${nom ? '' : ' class="inconnu"'}><span>${i + 1}</span>${bouton(nom)}</li>`).join('')}</ol></article>`).join('')

  /* Records */
  const record = (titre, cle, dire, vivier = classement, sens = Math.max) => {
    if (!vivier.length) return ''
    const max = sens(...vivier.map((j) => j[cle]))
    const qui = vivier.filter((j) => j[cle] === max).map((j) => j.nom)
    const noms = qui.length > 3 ? `${qui.length} joueurs` : liste.format(qui)
    return `<div><dt>${titre}</dt><dd>${esc(noms)}</dd><dd>${dire(max)}</dd></div>`
  }
  $('liste-records').innerHTML = [
    record('Le plus de titres', 'titres', (v) => `${pl(v, 'titre')}${v === 1 ? ' chacun' : ''}`),
    record('Le plus de podiums', 'podiums', (v) => `${pl(v, 'podium')} en ${n} éditions`),
    record('Le plus fidèle', 'presences', (v) => `classé dans ${v} éditions sur ${n}`),
    record('La plus longue série', 'serie', (v) => `${v} éditions de suite au classement`),
    record('La meilleure place moyenne', 'moyenne', (v) => `${virgule(v)} de moyenne, sur 2 éditions ou plus`, classement.filter((j) => j.presences > 1), Math.min),
    record('La plus belle remontée', 'evolution', (v) => `${pl(v, 'place')} de mieux au général en ${annees[n - 1]}`, classement.filter((j) => j.evolution > 0)),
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
