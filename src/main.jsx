import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const VIEWS = { shop: 'AI Shopping Assistant', copilot: 'E-commerce Copilot' }
const btn = 'rounded-xl bg-[#22C55E] px-4 py-2 font-medium text-[#171717] hover:bg-[#16A34A]'
const field = 'rounded-xl border border-[#E5E7EB] bg-white px-3 py-2'

function Card({ p, add }) {
  return <article className="rounded-2xl bg-white p-4 shadow-sm flex flex-col gap-2">
    <div className="rounded-xl bg-[#F3F4F6] py-6 text-center text-5xl">{p.image}</div>
    <h3 className="font-semibold">{p.name}</h3>
    <p className="text-sm text-[#737373] grow">{p.description}</p>
    <p className="flex justify-between"><b>${p.price}</b><span>★ {p.rating}</span></p>
    <button className={btn} onClick={() => add(p)}>Add to cart</button>
  </article>
}

function Chat({ mode, add }) {
  const [log, setLog] = useState([]), [text, setText] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const prompts = mode === 'shop' ? ['Running shoes under $150', 'Headphones for travelling'] : ['Highest rated headphones', 'Compare laptops']
  async function send(content) {
    if (!content.trim() || busy) return
    const next = [...log, { role: 'user', content }]
    setLog(next); setText(''); setBusy(true); setError('')
    try {
      const r = await fetch(`${API}/api/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: mode === 'shop' ? 'shopping assistant' : 'catalogue copilot',
          messages: next.slice(-19).map(m => ({ role: m.role, content: m.content.slice(0, 4000) })) }) })
      const d = await r.json()
      if (!r.ok) throw new Error(d.detail)
      setLog([...next, { role: 'assistant', content: d.reply, products: d.products }])
    } catch (e) { setError(typeof e.message === 'string' ? e.message : 'Request failed.'); setLog(log); setText(content) }
    setBusy(false)
  }
  return <section className="rounded-2xl border border-[#E5E7EB] bg-white p-4 flex flex-col gap-3">
    {!log.length && <div className="flex flex-wrap gap-2">{prompts.map(q => <button key={q} onClick={() => send(q)} className="rounded-full bg-[#DCFCE7] px-3 py-1 text-sm">{q}</button>)}</div>}
    {log.map((m, i) => <div key={i}>
      <p className={`whitespace-pre-wrap rounded-2xl p-3 ${m.role === 'user' ? 'bg-[#DCFCE7] ml-8' : 'bg-[#F3F4F6]'}`}>{m.content}</p>
      {mode === 'shop' && <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 mt-3">{m.products?.map(p => <Card key={p.id} p={p} add={add} />)}</div>}
    </div>)}
    {busy && <p role="status">Searching the catalogue…</p>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    <form className="flex gap-2" onSubmit={e => { e.preventDefault(); send(text) }}>
      <input aria-label="Message" className={field + ' grow min-w-0'} value={text} onChange={e => setText(e.target.value)} placeholder="Ask about products or a budget" />
      <button className={btn}>Send</button>
    </form>
  </section>
}

const WORDS = { sneaker: 'shoe', phone: 'smartphone', mobile: 'smartphone', earphone: 'headphone', earbud: 'headphone', notebook: 'laptop', bag: 'backpack' }
const match = (p, q) => {
  const text = `${p.name} ${p.brand} ${p.category} ${p.description}`.toLowerCase()
  return q.toLowerCase().split(/\s+/).filter(Boolean).every(w => { const k = w.replace(/s$/, ''); return text.includes(WORDS[k] || k) })
}

function Copilot({ items, add }) {
  const [q, setQ] = useState(''), [cat, setCat] = useState('All'), [max, setMax] = useState(''), [sort, setSort] = useState('rating'), [picked, setPicked] = useState([])
  const shown = items.filter(p => match(p, q) && (cat === 'All' || p.category === cat) && (!max || p.price <= Number(max)))
    .sort((a, b) => sort === 'rating' ? b.rating - a.rating : sort === 'low' ? a.price - b.price : b.price - a.price)
  const chosen = items.filter(p => picked.includes(p.id))
  const toggle = id => setPicked(x => x.includes(id) ? x.filter(i => i !== id) : x.length < 3 ? [...x, id] : x)
  const chip = on => `rounded-full px-3 py-1 text-sm ${on ? 'bg-[#17152F] text-white' : 'bg-white border border-[#E5E7EB]'}`
  return <div className="grid gap-5 lg:grid-cols-[1fr_360px] items-start">
    <section className="space-y-4 min-w-0">
      <input aria-label="Search products" className={field + ' w-full text-lg py-3 shadow-sm'} placeholder="Search by name, brand or use: phone, travel, kitchen" value={q} onChange={e => setQ(e.target.value)} />
      <div className="flex flex-wrap gap-2">{['All', ...new Set(items.map(p => p.category))].map(c => <button key={c} aria-pressed={cat === c} className={chip(cat === c)} onClick={() => setCat(c)}>{c}</button>)}</div>
      <div className="flex flex-wrap gap-2 items-center">
        <input type="number" min="0" aria-label="Maximum price" placeholder="Max price $" className={field + ' w-36'} value={max} onChange={e => setMax(e.target.value)} />
        <select aria-label="Sort" className={field} value={sort} onChange={e => setSort(e.target.value)}><option value="rating">Top rated</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select>
        <span className="text-sm text-[#737373]">{shown.length} products</span>
      </div>
      {chosen.length > 0 && <div className="overflow-x-auto rounded-2xl bg-white p-4 shadow-sm">
        <table className="w-full text-sm text-left"><tbody>
          {[['Product', 'name'], ['Price ($)', 'price'], ['Rating', 'rating'], ['Brand', 'brand'], ['Details', 'description']].map(([label, key]) =>
            <tr key={key} className="border-b border-[#E5E7EB]"><th className="py-2 pr-3">{label}</th>{chosen.map(p => <td key={p.id} className="py-2 pr-3">{p[key]}</td>)}</tr>)}
        </tbody></table>
        <button className="mt-2 text-sm underline" onClick={() => setPicked([])}>Clear comparison</button>
      </div>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{shown.map(p => <div key={p.id} className="flex flex-col gap-1">
        <Card p={p} add={add} />
        <label className="text-sm px-2"><input type="checkbox" checked={picked.includes(p.id)} disabled={!picked.includes(p.id) && picked.length >= 3} onChange={() => toggle(p.id)} /> Compare</label>
      </div>)}</div>
      {!shown.length && <p>No products match. Clear the search or raise the max price.</p>}
    </section>
    <aside className="lg:sticky lg:top-4 lg:max-h-[90vh] overflow-y-auto"><h2 className="font-semibold mb-2">Ask the Copilot</h2><Chat mode="copilot" add={add} /></aside>
  </div>
}

function App() {
  const [view, setView] = useState('shop'), [items, setItems] = useState([]), [cart, setCart] = useState([])
  const [down, setDown] = useState(false)
  useEffect(() => { fetch(`${API}/api/products`).then(r => r.json()).then(setItems).catch(() => setDown(true)) }, [])
  const add = p => setCart(c => [...c, p])
  return <div className="min-h-screen bg-[#F7F8F7] text-[#171717] md:flex">
    <nav className="bg-[#17152F] text-white p-4 flex flex-wrap gap-2 md:w-60 md:flex-col md:flex-nowrap">
      <b className="w-full text-lg mb-2">QuickCommerce AI</b>
      {Object.entries(VIEWS).map(([k, v]) => <button key={k} onClick={() => setView(k)} className={`rounded-xl px-3 py-2 text-left ${view === k ? 'bg-[#DCFCE7] text-[#171717]' : ''}`}>{v}</button>)}
    </nav>
    <main className="flex-1 p-4 md:p-8 space-y-5">
      <header className="flex flex-wrap justify-between gap-3">
        <div><h1 className="text-3xl font-bold">{VIEWS[view]}</h1><p className="text-[#737373]">Find the right products with AI. Demo catalogue.</p></div>
        <details className="relative"><summary className={btn + ' cursor-pointer'}>Cart ({cart.length})</summary>
          <div className={field + ' absolute right-0 z-10 w-64 shadow-lg'}>
            {cart.map((p, i) => <p key={i} className="flex justify-between">{p.name}<button aria-label={`Remove ${p.name}`} onClick={() => setCart(cart.filter((_, j) => j !== i))}>✕</button></p>)}
            <b>{cart.length ? `Total $${cart.reduce((s, p) => s + p.price, 0)}` : 'Your cart is empty'}</b>
          </div></details>
      </header>
      {down && <p role="alert" className="text-red-700">Can’t reach the API. Start the backend, then reload.</p>}
      <div hidden={view !== 'shop'} className="space-y-5">
  <Chat mode="shop" add={add} />
  <h2 className="text-xl font-semibold">Popular products</h2>
  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
    {[...items].sort((a, b) => b.rating - a.rating).slice(0, 8).map(p => <Card key={p.id} p={p} add={add} />)}
  </div>
</div>
      <div hidden={view !== 'copilot'}><Copilot items={items} add={add} /></div>
    </main>
  </div>
}
createRoot(document.getElementById('root')).render(<App />)
