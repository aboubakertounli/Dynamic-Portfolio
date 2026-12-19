import { useEffect, useRef, useState } from 'react'
import { FileText, ImagePlus, RotateCcw, Trash2, X } from 'lucide-react'
import { originals } from './portfolio'

function uploadFile(file) {
  if (file.size > 8 * 1024 * 1024) throw new Error('Choose a file under 8 MB.')
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Unable to read the selected file.'))
    reader.onload = () => resolve(reader.result)
    reader.readAsDataURL(file)
  })
}

export default function Editor({ item, projects, close, finish, expire, request }) {
  const dialog = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [remove, setRemove] = useState(false)
  const [file, setFile] = useState(null)
  const [confirm, setConfirm] = useState(false)
  const { kind, id } = item
  const original = originals.some(r => r.id === id)
  const paper = kind === 'publication'
  const role = kind === 'experience'
  useEffect(() => { dialog.current.showModal() }, [])
  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      const body = confirm ? undefined : {
        ...Object.fromEntries(form), kind, removeAsset: remove,
        file: file ? await uploadFile(file) : undefined,
      }
      const entries = await request('entries' + (id ? '/' + id : ''), confirm ? 'DELETE' : id ? 'PUT' : 'POST', body)
      finish(entries, confirm ? (original ? 'Original restored.' : 'Entry deleted.') : 'Changes published.')
    } catch (err) {
      if (err.status === 401) expire()
      else setError(err.message)
    } finally { setBusy(false) }
  }
  function field(name, label, maxLength, options = {}) {
    const { wide, multi, ...props } = options
    const Tag = multi ? 'textarea' : 'input'
    return <label className={wide || multi ? 'db-wide' : ''}>{label}
      <Tag name={name} defaultValue={item[name] || ''} maxLength={maxLength} {...props} />
    </label>
  }
  return (
    <dialog ref={dialog} aria-labelledby="editor-title" onCancel={e => { e.preventDefault(); if (!busy) close() }}>
      <form onSubmit={submit}>
        <div className="db-form-head">
          <h2 id="editor-title">{confirm ? (original ? 'Restore original?' : 'Delete entry?') : (id ? 'Edit ' : 'Add ') + kind}</h2>
          <button type="button" aria-label="Close editor" onClick={close} disabled={busy}><X /></button>
        </div>
        {confirm && <p className="db-warning">{original ? 'Discard your changes to' : 'Remove'} “{item.title}”{original ? ' and restore its original content?' : ' from the portfolio? This cannot be undone.'}</p>}
        <div className="db-fields" hidden={confirm}>
          {field('title', role ? 'Role *' : 'Title *', paper ? 350 : 80, { required: true, wide: true })}
          {role && field('company', 'Company *', 120, { required: true })}
          {kind === 'project' && field('field', 'Category *', 48, { required: true, placeholder: 'Cloud · DevOps · Kubernetes' })}
          {field('year', (role ? 'Dates' : 'Year') + (original ? '' : ' *'), 48, { required: !original, placeholder: role ? 'Jul 2026 – Aug 2026' : '2026' })}
          {paper && <label>Related project
            <select name="projectId" defaultValue={item.projectId || ''} disabled={original}>
              <option value="">None</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          </label>}
          {kind === 'project' && field('summary', 'Card summary *', 220, { multi: true, required: true, rows: 2 })}
          {!paper && field('body', role ? 'Description *' : 'Project details', 4000, { multi: true, required: role, rows: 4 })}
          {kind === 'project' && <>
            {field('stack', 'Technologies', 350, { wide: true, placeholder: 'Kubernetes, Terraform, Docker, AWS' })}
            {field('website', 'Website', 2048, { type: 'url', placeholder: 'https://' })}
            {field('repository', 'GitHub repository', 2048, { type: 'url', placeholder: 'https://github.com/' })}
          </>}
          {paper && field('url', 'Publication link or upload a paper below', 2048, { wide: true, type: 'url', placeholder: 'https://' })}
          <div className="db-wide db-upload">
            <label>
              <span>{paper ? <FileText size={18} /> : <ImagePlus size={18} />}
                {paper ? 'Paper' : role ? 'Certificate image' : 'Cover image'}
                <em>{paper ? 'PDF, DOCX' : 'PNG, JPG, WebP'} · 8 MB max</em>
              </span>
              <input type="file" accept={paper ? '.pdf,.docx' : 'image/jpeg,image/png,image/webp'}
                onChange={e => setFile(e.target.files[0])} />
            </label>
            {item.asset && !file && <label className="db-check">
              <input type="checkbox" checked={remove} onChange={e => setRemove(e.target.checked)} />
              Remove current upload
            </label>}
            {original && <p>Original files stay available when you remove a replacement.</p>}
          </div>
          {role && field('certificate', 'Certificate name', 100, { wide: true })}
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="db-buttons">
          {id && (!original || item.edited) && !confirm &&
            <button className="db-remove" type="button" disabled={busy} onClick={() => {setConfirm(true);setError('')}}>
              {original ? <><RotateCcw size={16}/> Restore original</> : <><Trash2 size={16}/> Delete</>}
            </button>}
          <button type="button" disabled={busy} onClick={() => confirm ? setConfirm(false) : close()}>Cancel</button>
          <button className="db-primary" disabled={busy} type="submit" formNoValidate={confirm}>
            {busy ? 'Saving…' : confirm ? (original ? 'Restore' : 'Delete permanently') : id ? 'Save changes' : 'Publish'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
