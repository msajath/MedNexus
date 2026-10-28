import { useEffect, useRef, useState } from 'react'
import Sidebar from '../components/Sidebar'
import { useAuth } from '../context/AuthContext'
import { API_BASE, apiFetch } from '../config'

const statuses = ['new', 'in-progress', 'resolved']
const normalize = (message, admin) => admin ? {
  ...message, senderName: `${message.name} (${message.email})`, body: message.message, read: message.status !== 'new',
} : message

export default function Messages() {
  const { user } = useAuth()
  const admin = user?.role === 'admin'
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [reload, setReload] = useState(0)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sort, setSort] = useState('newest')
  const [selectedId, setSelectedId] = useState(null)
  const [editStatus, setEditStatus] = useState('new')
  const [busy, setBusy] = useState(null)
  const dialog = useRef(null)
  const selected = messages.find(message => message._id === selectedId)

  useEffect(() => {
    let cancelled = false
    const loadMessages = async () => {
      setLoading(true)
      setError('')
      try {
        const endpoint = admin ? '/api/admin/contact-messages' : '/api/messages'
        const response = await apiFetch(`${API_BASE}${endpoint}`)
        const data = await response.json()
        if (!response.ok) throw new Error(data.message || 'Unable to load messages')
        if (!cancelled) setMessages((data.messages || []).map(message => normalize(message, admin)))
      } catch (requestError) {
        if (!cancelled) setError(requestError.message || 'Unable to load messages')
      } finally { if (!cancelled) setLoading(false) }
    }
    loadMessages()
    return () => { cancelled = true }
  }, [admin, reload])

  useEffect(() => { if (selectedId) dialog.current?.focus() }, [selectedId])

  const updateStatus = async (message, status) => {
    setBusy(message._id)
    setError('')
    setNotice('')
    try {
      const endpoint = admin ? `/api/admin/contact-messages/${message._id}/status` : `/api/messages/${message._id}/read`
      const response = await apiFetch(`${API_BASE}${endpoint}`, {
        method: 'PUT', ...(admin && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Unable to update message')
      setMessages(current => current.map(item => item._id === message._id
        ? admin ? normalize(data.message || { ...item, status }, true) : { ...item, read: true } : item))
      setNotice(admin ? 'Enquiry status saved.' : 'Message marked as read.')
    } catch (requestError) { setError(requestError.message || 'Unable to update message') }
    finally { setBusy(null) }
  }

  const removeEnquiry = async message => {
    if (!window.confirm('Delete this support enquiry permanently? Its original message will be removed. Patient, appointment and financial records will remain unchanged.')) return
    setBusy(message._id)
    setError('')
    setNotice('')
    try {
      const response = await apiFetch(`${API_BASE}/api/admin/contact-messages/${message._id}`, { method: 'DELETE' })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Unable to delete enquiry')
      setMessages(current => current.filter(item => item._id !== message._id))
      if (selectedId === message._id) setSelectedId(null)
      setNotice('Enquiry deleted.')
    } catch (requestError) { setError(requestError.message || 'Unable to delete enquiry') }
    finally { setBusy(null) }
  }

  const visible = admin ? messages.filter(message => (statusFilter === 'all' || message.status === statusFilter)
    && [message.name, message.email, message.subject, message.body].some(value => String(value || '').toLowerCase().includes(search.trim().toLowerCase())))
    .sort((a, b) => sort === 'subject' ? a.subject.localeCompare(b.subject) || a._id.localeCompare(b._id)
      : (sort === 'oldest' ? 1 : -1) * (new Date(a.createdAt) - new Date(b.createdAt)) || a._id.localeCompare(b._id)) : messages

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-surface">
      <Sidebar />
      <main className="flex-1 min-w-0 flex flex-col p-6 md:p-8 ml-0 lg:ml-64 transition-all duration-300" id="messages-page">
        <div className="mb-8"><h1 className="text-3xl font-semibold text-navy mb-2">Messages</h1><p className="text-sm text-navy-muted">You have {messages.filter(message => !message.read).length} unread messages</p></div>
        {admin && <div className="grid gap-3 sm:grid-cols-3 mb-5">
          <label className="text-sm text-navy">Search enquiries<input type="search" value={search} onChange={event => setSearch(event.target.value)} className="block w-full mt-1 p-3 rounded-lg border border-slate-300" /></label>
          <label className="text-sm text-navy">Status filter<select value={statusFilter} onChange={event => setStatusFilter(event.target.value)} className="block w-full mt-1 p-3 rounded-lg border border-slate-300"><option value="all">All statuses</option>{statuses.map(status => <option key={status} value={status}>{status}</option>)}</select></label>
          <label className="text-sm text-navy">Sort enquiries<select value={sort} onChange={event => setSort(event.target.value)} className="block w-full mt-1 p-3 rounded-lg border border-slate-300"><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="subject">Subject A–Z</option></select></label>
        </div>}
        {loading && <p role="status" className="text-navy-muted">Loading messages...</p>}
        {error && <div role="alert" className="p-4 mb-5 bg-red-50 rounded-xl text-red-700 text-sm">{error} <button type="button" onClick={() => setReload(value => value + 1)} className="ml-2 underline">Try again</button></div>}
        {notice && <p role="status" className="mb-4 text-primary">{notice}</p>}
        {!loading && <div className="flex flex-col gap-4">
          {visible.map(message => <article key={message._id} data-contact-id={admin ? message._id : undefined} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <button type="button" disabled={busy === message._id} onClick={() => { if (!message.read) updateStatus(message, 'in-progress') }} className={`w-full text-left flex flex-col md:flex-row justify-between items-start p-6 hover:bg-surface/50 ${!message.read ? 'bg-blue-50' : ''}`}>
              <div className="flex-1 min-w-0 break-words"><h2 className="text-base font-semibold text-navy mb-1">{message.senderName}</h2><p className="font-medium text-navy mb-2">{message.subject}</p><p className="text-sm text-navy-muted whitespace-pre-wrap">{message.body}</p></div>
              <div className="shrink-0 md:ml-4 mt-2 md:mt-0 text-sm text-slate-500"><time dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleString()}</time>{!message.read && <span className="block text-primary font-semibold">New</span>}</div>
            </button>
            {admin && <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 p-4"><span className="text-sm text-navy-muted">Status: {message.status}</span><button type="button" onClick={() => { setEditStatus(message.status); setSelectedId(message._id) }} className="px-4 py-2 rounded-lg border border-primary text-primary">View enquiry</button><button type="button" disabled={busy === message._id} onClick={() => removeEnquiry(message)} className="px-4 py-2 rounded-lg border border-red-300 text-red-700">Delete enquiry</button></div>}
          </article>)}
          {visible.length === 0 && !error && <p className="p-8 text-center text-navy-muted bg-white rounded-xl">{messages.length ? 'No enquiries match your search or status filter.' : admin ? 'No enquiries yet.' : 'No messages yet'}</p>}
        </div>}
        {admin && selected && <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <section ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="enquiry-title" onKeyDown={event => { if (event.key === 'Escape' && !busy) setSelectedId(null) }} className="bg-white rounded-xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 shadow-xl">
            <h2 id="enquiry-title" className="text-xl font-semibold text-navy mb-4">Enquiry details</h2>
            <dl className="space-y-3 break-words"><div><dt className="font-semibold">From</dt><dd>{selected.name} ({selected.email})</dd></div><div><dt className="font-semibold">Subject</dt><dd>{selected.subject}</dd></div><div><dt className="font-semibold">Original message</dt><dd className="whitespace-pre-wrap">{selected.body}</dd></div></dl>
            <form onSubmit={event => { event.preventDefault(); updateStatus(selected, editStatus) }} className="mt-5 space-y-3">
              <label className="block text-sm font-semibold">Enquiry status<select value={editStatus} onChange={event => setEditStatus(event.target.value)} className="block w-full mt-1 border border-slate-300 rounded-lg p-3">{statuses.map(status => <option key={status} value={status}>{status}</option>)}</select></label>
              <p className="text-xs text-navy-muted">Visitor identity and the original message are retained when the status changes.</p>
              <div className="flex flex-wrap gap-3"><button type="submit" disabled={busy === selected._id} className="px-4 py-2 bg-primary text-white rounded-lg">{busy === selected._id ? 'Saving...' : 'Save status'}</button><button type="button" disabled={busy === selected._id} onClick={() => setSelectedId(null)} className="px-4 py-2 border border-slate-300 rounded-lg">Close enquiry</button></div>
            </form>
          </section>
        </div>}
      </main>
    </div>
  )
}
