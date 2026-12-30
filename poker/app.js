import { calculer, classer, slug } from './stats.js'

const $ = (id) => document.getElementById(id)
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const suit = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#${n}"/></svg>`
const ord = (n) => (n === 1 ? '1er' : `${n}e`)
const pl = (n, mot) => `${n} ${mot}${n > 1 && !mot.endsWith('s') ? 's' : ''}`
const liste = new Intl.ListFormat('fr', { type: 'conjunction' })
const virgule = (n) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })
const couleur = (p) => (!p ? 'p0' : p === 1 ? 'p1' : p <= 3 ? 'p3' : '')
const UNITES = { points: 'point', titres: 'titre', podiums: 'podium', presences: 'présence' }
const LIBELLES = { points: 'Points', titres: 'Titres', podiums: 'Podiums', presences: 'Présences' }

function demarrer(S) {
  const { classement, editions, annees, bareme } = S
  const n = annees.length
  const tete = classement.filter((j) => j.rang === 1)
  document.documentElement.style.setProperty('--n', n)

  /* En-tête */
  $('accroche').textContent = `Le classement de tous les temps, de ${annees[0]} à ${annees[n - 1]}`
  const suits = ['pique', 'coeur', 'trefle']
  $('podium').innerHTML = classement.slice(0, 3).map((j, i) => {
    const coin = `<span class="coin" aria-hidden="true">${j.rang}${suit(suits[i])}</span>`
    const mot = Math.max(...j.nom.split(' ').map((m) => m.length))
    return `<li><button type="button" data-j="${j.id}" aria-label="${esc(j.nom)}, ${ord(j.rang)}, ${pl(j.points, 'point')}">${coin}${coin}
      <span class="nom" style="--t:${Math.min(28, 120 / mot)}cqi">${esc(j.nom)}</span><span class="pts">${pl(j.points, 'point')}</span></button></li>`
  }).join('')

  /* Tableau */
  const premier = tete[0]
  $('fait').textContent = tete.length > 1 ? `${liste.format(tete.map((j) => j.nom))} se partagent la tête`
    : premier.titres ? `${premier.nom} mène avec ${pl(premier.titres, 'titre')}`
    : `${premier.nom} mène sans avoir encore gagné`

  const mouvement = (j) => {
    if (n < 2) return ''
    if (j.evolution === null) return '<small>Nouveau</small>'
    if (!j.evolution) return ''
    return `<small>${j.evolution > 0 ? '▲' : '▼'} ${Math.abs(j.evolution)}<span class="sr"> ${Math.abs(j.evolution) > 1 ? 'places' : 'place'} depuis ${annees[n - 2]}</span></small>`
  }
  const dessiner = () => {
    const critere = document.querySelector('[name=tri]:checked').value
    const q = slug($('recherche').value)
    const lignes = classer(classement, critere).filter((j) => j.id.includes(q))
    $('tableau').innerHTML = `<thead><tr><th scope="col">Rang</th><th scope="col">Joueur</th>${annees.map((a) => `<th scope="col">${a}</th>`).join('')}
      ${Object.entries(LIBELLES).map(([c, l]) => `<th scope="col" class="val${c === critere ? ' actif-t' : ''}">${l}</th>`).join('')}</tr></thead><tbody>
      ${lignes.map((j) => `<tr class="${j.rang === 1 ? 'tete' : ''}"><td class="rang">${j.rang}${critere === 'points' ? mouvement(j) : ''}</td>
        <td class="joueur"><button type="button" data-j="${j.id}">${esc(j.nom)}</button></td>
        ${annees.map((a) => `<td class="annee" data-a="${String(a).slice(2)}"><i class="${couleur(j.places[a])}">${j.places[a] ?? '<span aria-hidden="true">–</span><span class="sr">non classé</span>'}</i></td>`).join('')}
        ${Object.keys(LIBELLES).map((c) => `<td class="val${c === critere ? ' actif' : ''}" data-u="${UNITES[c]}${j[c] > 1 ? 's' : ''}">${j[c]}</td>`).join('')}</tr>`).join('')}</tbody>`
    $('tableau').hidden = !lignes.length
    $('vide').textContent = lignes.length ? '' : 'Aucun joueur à ce nom dans les classements.'
  }
  $('tri').addEventListener('change', dessiner)
  $('recherche').addEventListener('input', dessiner)
  dessiner()

  /* Éditions, la plus récente d'abord */
  const champions = new Set(editions.map((e) => e.classement[0]).filter(Boolean))
  const connus = editions.filter((e) => e.classement[0]).length
  $('editions-titre').textContent = champions.size === connus && connus > 1 ? `${connus} éditions, ${connus}\u00a0champions différents` : `${n} éditions, ${champions.size} champions`
  const bouton = (nom, style = '') => (nom ? `<button type="button" data-j="${slug(nom)}"${style}>${esc(nom)}</button>` : '<span>Inconnu</span>')
  $('grille').innerHTML = [...editions].reverse().map(({ annee, classement: c }) => `<article><h3>${annee}</h3>
    <p class="champion">${suit('pique')}Champion</p>${bouton(c[0], ` style="--t:${(c[0] ?? '').length > 8 ? 28 : 34}px"`)}
    <ol>${c.slice(1).map((nom, i) => `<li class="${i < 2 ? 'pod' : ''}"><span>${ord(i + 2)}</span>${bouton(nom)}</li>`).join('')}</ol></article>`).join('')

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
  $('bareme').style.setProperty('--n', bareme.length)
  $('bareme').innerHTML = bareme.map((p, i) => `<li style="--h:${p / bareme[0]}"><b><span>${p}<span class="sr"> points</span></span></b>${ord(i + 1)}</li>`).join('')
  $('maj').textContent = `${classement.length} joueurs classés en ${n} éditions`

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
        return `<li><b class="${couleur(p)}" style="--h:${p ? ((max + 1 - p) / max) * 100 : 0}%">${p ? ord(p) : '–'}</b>${a}</li>`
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
