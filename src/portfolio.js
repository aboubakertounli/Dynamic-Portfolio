import { projects, experience } from './content.js'

// Stable keys keep publications attached to their projects as the gallery grows.
export const originals = [
  ...projects.map(({ image, title, year, field, summary, body, stack, website, repository }) => ({
    id: 'project-' + image, kind: 'project', title, year, field, summary, body,
    stack: stack?.join(', '), website, repository,
  })),
  ...projects.filter(p => p.paper).map(p => ({
    id: 'paper-' + p.image, kind: 'publication', title: p.paper, year: p.year,
    projectId: 'project-' + p.image,
  })),
  ...experience.map(([title, company, year, body]) => ({
    id: 'role-' + title.toLowerCase().replace(/[^a-z]+/g, '-'),
    kind: 'experience', title, company, year, body,
  })),
]
const baseProjects = new Map(projects.map(p => ['project-' + p.image, p]))
const baseRoles = new Map(originals.filter(r => r.kind === 'experience').map((r, i) => [r.id, experience[i]]))

export function records(changes) {
  const edits = new Map(changes.map(item => [item.id, item]))
  const additions = changes.filter(item => !originals.some(base => base.id === item.id))
  return [...additions, ...originals.map(item => edits.get(item.id) || item)]
}

export function portfolio(changes) {
  const items = records(changes)
  const papers = items.filter(item => item.kind === 'publication').map(item => ({
    ...item,
    href: item.asset || item.url || baseProjects.get(item.projectId)?.paperUrl,
  }))
  const gallery = items.filter(item => item.kind === 'project').map(item => {
    const base = baseProjects.get(item.id)
    return {
      color: '#c4ff32', ...base, ...item,
      cover: item.asset || base?.cover || (base && './' + base.image + '.webp') || './mark.svg',
      body: item.body || item.summary,
      stack: [...new Set(item.stack?.split(',').map(t => t.trim()).filter(Boolean))],
      papers: papers.filter(p => p.projectId === item.id),
    }
  })
  // Keep the existing featured project first, followed by the newest work.
  const featured = gallery.findIndex(item => item.id === originals[0]?.id)
  if (featured > 0) gallery.unshift(...gallery.splice(featured, 1))

  const roles = items.filter(item => item.kind === 'experience').map(item => {
    const certificates = [...(baseRoles.get(item.id)?.[4] || [])]
    if (item.asset) certificates.push([item.certificate || item.title + ' certificate', item.asset])
    return [item.title, item.company, item.year, item.body, certificates.length ? certificates : null]
  })
  return { gallery, papers, roles }
}

export function paperLabel(href) {
  if (/^https?:/i.test(href)) return 'Read paper'
  return href.endsWith('.pdf') ? 'Download paper (PDF)' : 'Download paper (Word)'
}
