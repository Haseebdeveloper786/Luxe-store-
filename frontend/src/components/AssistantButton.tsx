import React, { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import { Sparkles, Send, X } from 'lucide-react'
import api from '../lib/api'
import { cn, formatPrice } from '../lib/utils'

type P = {
  id: string
  name: string
  slug: string
  category_slug?: string
  low_price?: number
  high_price?: number
  is_new_arrival: boolean
  is_on_sale: boolean
  is_featured: boolean
  is_bestseller: boolean
  category?: { name?: string; slug?: string }
  variants: { price: number; compare_at_price?: number; color: string }[]
}

type Msg = { role: 'bot' | 'user'; text: string }

// ─── Concierge brain ───────────────────────────────────────
// A lightweight intent matcher over the live catalog + store
// policies. No external LLM / API key required, so it works
// offline in dev. Answers are grounded in real product data.

function firstPrice(p: P) {
  const prices: number[] = []
  p.variants?.forEach(v => { if (typeof v.price === 'number') prices.push(v.price) })
  if (typeof p.low_price === 'number') prices.push(p.low_price)
  const valid = prices.filter(n => n > 0)
  return valid.length ? Math.min(...valid) : 0
}
function discountPct(p: P) {
  for (const v of p.variants || []) {
    if (v.compare_at_price && v.compare_at_price > v.price) {
      return Math.round(((v.compare_at_price - v.price) / v.compare_at_price) * 100)
    }
  }
  return 0
}
function money(p: P) {
  const from = firstPrice(p)
  const to = p.high_price ?? from
  return from === to ? formatPrice(from) : `${formatPrice(from)} – ${formatPrice(to)}`
}
function line(p: P, off: number) {
  const tag = off ? `  ·  −${off}% ` : ''
  return `• ${p.name} — ${money(p)}${p.is_on_sale ? tag : ''}`
}
function links(list: P[]) {
  return list.map(p => `   /product/${p.slug}`).join('\n')
}

function answer(raw: string, products: P[]): string {
  const q = raw.toLowerCase().trim()
  const has = (...words: string[]) => words.some(w => q.includes(w))
  const active = products.filter(p => p.variants?.length)

  if (!q) return "I'm here to explore the collection, check prices, find deals, or answer store questions. What are you after?"

  // Greeting
  if (/^(hi|hello|hey|salam|salaam|yo)\b/.test(q) || has('how are you')) {
    return "Salaam! I'm your LUXE concierge. Ask me about new arrivals, deals, prices, shipping or payment — or say “what's new?”"
  }

  // About the owner / contact / reach us / link  (one rich block)
  const contactWords = [
    'owner', 'who runs', 'who run', 'who own', 'who made', 'who is', "who's", 'who is the',
    'kon hai', 'kaun', 'kaun hai', 'kon', 'kis ne', 'kisne', 'tumhara', 'tum hary', 'haseeb',
    'founder', 'creator', 'banaya', 'banaya', 'runs luxe', 'luxe run', 'store owner',
    'contact', 'reach', 'talk', 'someone', 'human', 'speak', 'number', 'phone', 'whatsapp',
    'email', 'mail', 'support', 'help me', 'help', 'call', 'koyi', 'baat', 'message',
    'link', 'send me a', 'where can i chat', 'dm', 'reach out',
  ]
  if (has(...contactWords)) {
    return `LUXE is run by ${STORE.owner}.\n\nReach the team:\n• Email — ${STORE.email}\n• WhatsApp / Phone — ${STORE.phone}\n• Chat now — ${STORE.whatsapp}\n\nWe usually respond within 1 business day.`
  }

  // About the brand / who we are
  if (has('about us', 'about luxe', 'about you', 'about this store', 'about this brand', 'who are you', 'brand', 'story', 'kya hai ye', 'kya hai ye store', 'khabar', 'baare mein', 'bare mein', 'luxe kya', 'tell me about luxe', 'tell me about the brand')) {
    return "LUXE is a premium fashion house curating elevated essentials — refined silhouettes, premium fabrics and considered details. Every piece is hand-checked for quality and finish before it ships, so it earns a permanent place in your wardrobe.\n\nBased in Pakistan, shipping nationwide."
  }

  // What we sell / collections (grounded in live data)
  if (has('what do you sell', 'what you sell', 'what are you selling', 'collections', 'assortment', 'range', 'available', 'kya bech', 'kya milta', 'kya ha')) {
    const cats = Array.from(new Set(active.map(p => p.category?.name || p.category_slug).filter(Boolean)))
    return `We carry ${active.length} pieces across ${cats.length} collection${cats.length === 1 ? '' : 's'}${cats.length ? ` — ${cats.slice(0, 6).join(', ')}${cats.length > 6 ? ', …' : ''}` : ''}.\nExplore any of them, or try “new arrivals”, “deals”, “best sellers”, or “under PKR 10,000”.`
  }

  // Why shop with us / trust
  if (has('why shop', 'why luxe', 'why buy', 'why should i', 'trust', 'reliable', 'genuine', 'authentic', 'original', 'scam', 'legit', 'kyun', 'kya khaas', 'special')) {
    return "Why shop LUXE:\n• Curated, premium pieces — quality-checked before dispatch.\n• Secure checkout: Visa, Mastercard, American Express, Jazz Cash.\n• Free shipping over Rs. 5,000 · easy 7-day returns & exchanges.\n• Personal support on WhatsApp, at every step."
  }

  // Quality / material / sizing
  if (has('quality', 'material', 'fabric', 'stitch', 'sizing', 'size', 'fit', 'durab', 'kain', 'kaise', 'kaun sa size', 'size chart')) {
    return "Our pieces are cut from premium fabrics with a focus on drape, finish and durability, and each item is inspected before dispatch. Sizes run true — check the size chart on the product page, or ask us on WhatsApp if you're between sizes."
  }

  // Where we are / location
  if (has('where are you', 'where is the store', 'where is luxe', 'location', 'address', 'based in', 'kaha', 'kahan', 'near me')) {
    return "LUXE is an online store based in Pakistan, shipping nationwide.\n• Free delivery on orders over Rs. 5,000.\n• 2–5 working days across the country.\n• Track any order in your account under Orders.\nFor anything else, reach us on WhatsApp."
  }

  // Social / follow
  if (has('social', 'follow', 'instagram', 'insta', 'facebook', 'twitter', 'tiktok', 'youtube', 'dm us')) {
    return "Find LUXE on socials — search “LUXE” on Instagram and Facebook for lookbooks, new drops and behind-the-scenes.\nReach the team directly any time:\n• WhatsApp — ${STORE.whatsapp}\n• Email — ${STORE.email}"
  }

  // Loyalty / membership / first order
  if (has('loyalty', 'membership', 'member', 'vip', 'reward', 'points', 'perk', 'first order')) {
    return "First order? Use code WELCOME10 for 10% off. Keep an eye on our socials for early access and members-only previews — we flag them there before they hit the site."
  }

  // Shipping
  if (has('ship', 'delivery', 'deliver', 'courier', 'dispatch', 'how long')) {
    return "Shipping details:\n• Free shipping on orders over Rs. 5,000.\n• Orders dispatch within 24–48 hours.\n• Delivery across Pakistan, typically 2–5 working days.\nTrack anything in your account under Orders."
  }

  // Returns / exchange / refund
  if (has('return', 'exchange', 'refund', 'replace', 'defect', 'damag')) {
    return "Our policies:\n• Easy returns & exchanges within 7 days of delivery.\n• Exchanges are free; refunds processed to your original payment method.\n• Items must be unused, with tags intact.\nStart one from Orders in your account, or message us on WhatsApp."
  }

  // Payment
  if (has('pay', 'payment', 'card', 'cod', 'cash', 'jazz', 'visa', 'master', 'amex', 'razorpay', 'method')) {
    return "We accept:\n• Cards — Visa, Mastercard, American Express.\n• Jazz Cash.\n• Pay at checkout securely.\nYour payment details are encrypted and never stored in plain text."
  }

  // New arrivals
  if (has('new', 'arrival', 'just dropped', 'latest', 'fresh')) {
    const list = active.filter(p => p.is_new_arrival).slice(0, 5)
    if (!list.length) return "Nothing flagged as brand-new right now — check the Shop page for the freshest pieces. Want me to show best sellers or deals instead?"
    return `New this season:\n${list.map(p => line(p, discountPct(p))).join('\n')}\nSee any of them:\n${links(list)}`
  }

  // Featured / bestsellers / popular
  if (has('best seller', 'bestseller', 'best seller', 'popular', 'trending', 'featured', 'recommend', 'best', 'top')) {
    const list = active.filter(p => p.is_bestseller || p.is_featured).slice(0, 5)
      .length ? active.filter(p => p.is_bestseller || p.is_featured).slice(0, 5)
      : [...active].sort((a, b) => firstPrice(b) - firstPrice(a)).slice(0, 5)
    return `Most-loved pieces:\n${list.map(p => line(p, discountPct(p))).join('\n')}\nOpen them:\n${links(list)}`
  }

  // Deals / discount / coupon / sale
  if (has('deal', 'sale', 'discount', 'coupon', 'promo', 'code', 'offer', 'cheaper', 'markdown')) {
    const deals = active.filter(p => discountPct(p) > 0).sort((a, b) => discountPct(b) - discountPct(a)).slice(0, 5)
    if (deals.length) {
      return `On sale now:\n${deals.map(p => line(p, discountPct(p))).join('\n')}\nAnd a first-order code — WELCOME10 for 10% off. Open them:\n${links(deals)}`
    }
    return "No items are marked down this moment, but you can use code WELCOME10 for 10% off your first order. Want me to show the cheapest pieces instead?"
  }

  // Cheapest / most expensive / budget
  if (has('cheap', 'afford', 'budget', 'lowest', 'under', 'above', 'most expensive', 'expensive', 'price', 'cost', 'how much', 'minimum')) {
    const m = q.match(/under|below|less than|cheaper than\s+(\d[\d,]*)/)
    const a = q.match(/above|over|more than|pricier than\s+(\d[\d,]*)/)
    const num = (s?: string) => Number((s || '').replace(/,/g, '')) || 0
    let list = active
    if (m) list = list.filter(p => firstPrice(p) < num(m[1]))
    if (a) list = list.filter(p => firstPrice(p) > num(a[1]))
    const sorted = has('most expensive', 'expensive', 'above', 'pricier') ? [...list].sort((x, y) => firstPrice(y) - firstPrice(x)) : [...list].sort((x, y) => firstPrice(x) - firstPrice(y))
    const top = sorted.slice(0, 5)
    if (!top.length) return "Nothing in that price range right now. Shall I show our current best sellers or new arrivals?"
    const lead = m ? `Under ${formatPrice(num(m[1]))}:\n` : a ? `Above ${formatPrice(num(a[1]))}:\n` : ''
    return lead + top.map(p => line(p, discountPct(p))).join('\n') + `\nOpen them:\n${links(top)}`
  }

  // Category / exploration
  const cat = active.find(p => p.category_slug && q.includes(p.category_slug))
    || active.find(p => p.category?.name && q.includes(p.category.name.toLowerCase()))
  if (cat) {
    const same = active.filter(p => p.category_slug === cat.category_slug || p.category?.name === cat.category?.name).slice(0, 5)
    return `In ${cat.category?.name || cat.category_slug}:\n${same.map(p => line(p, discountPct(p))).join('\n')}\nBrowse them:\n${links(same)}`
  }

  // Free-text product search
  const tokens = q.replace(/[^\w\s]/g, '').split(/\s+/).filter(t => t.length > 2)
  const hits = active.filter(p =>
    tokens.some(t =>
      p.name.toLowerCase().includes(t) ||
      p.slug.toLowerCase().includes(t) ||
      (p.category?.name || '').toLowerCase().includes(t)
    )
  ).slice(0, 5)
  if (hits.length) return `I found ${hits.length} match${hits.length > 1 ? 'es' : ''}:\n${hits.map(p => line(p, discountPct(p))).join('\n')}\nOpen them:\n${links(hits)}`

  // Fallback overview
  const cats = Array.from(new Set(active.map(p => p.category?.name || p.category_slug).filter(Boolean)))
  const overview = `LUXE carries ${active.length} pieces across ${cats.length} categories (${cats.slice(0, 4).join(', ')}${cats.length > 4 ? ', …' : ''}). Try:\n• “what's new”\n• “deals under 10000”\n• “best sellers”\n• “shipping?”`
  return overview
}

const CHIPS = ["What's new?", "Best deals", "Under PKR 10,000", "Shipping?", "Payment methods", "Who runs LUXE?"]

// Render message text, turning any http(s) URL into a clickable link.
function renderText(text: string) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g)
  return parts.map((part, i) =>
    /^https?:\/\//.test(part)
      ? <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="text-gold underline underline-offset-2 break-all hover:text-gold/80">{part}</a>
      : <React.Fragment key={i}>{part}</React.Fragment>
  )
}

// Store contact — keep in sync with the Contact page & admin settings.
const STORE = {
  owner: 'Haseeb Raza',
  email: 'support@luxe.pk',
  phone: '+92 306 636 8793',
  whatsapp: 'https://wa.me/923066368793?text=' + encodeURIComponent('Hi LUXE! I have a question about your store.'),
}

export default function AssistantButton() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: 'bot', text: "Salaam 👋 I'm the LUXE concierge. Ask me about the collection, prices, deals, shipping or payments." },
  ])
  const [busy, setBusy] = useState(false)
  const bodyRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const { data } = useQuery({
    queryKey: ['assistant', 'products'],
    queryFn: () => api.get<{ data: P[] }>('/products?limit=100').then(r => r.data.data),
    staleTime: 120_000,
  })
  const products = (data || []) as P[]

  const scrollDown = () => requestAnimationFrame(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight
  })

  useEffect(() => { scrollDown() }, [msgs])
  useEffect(() => { if (open) inputRef.current?.focus() }, [open])

  const send = (text?: string) => {
    const q = (text ?? input).trim()
    if (!q || busy) return
    setInput('')
    setMsgs(m => [...m, { role: 'user', text: q }])
    setBusy(true)
    // small delay for a natural, thinking feel
    setTimeout(() => {
      setMsgs(m => [...m, { role: 'bot', text: answer(q, products) }])
      setBusy(false)
    }, 350)
  }

  return (
    <>
      {/* Floating LUXE AI button — stacked above WhatsApp */}
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-label={open ? 'Close LUXE concierge' : 'Open LUXE concierge'}
        title="LUXE Concierge — ask about the store"
        className="fixed bottom-[88px] sm:bottom-[100px] right-5 sm:right-6 z-50 w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center
          bg-[radial-gradient(circle_at_30%_25%,#f6ecda_0%,#B8A17A_45%,#8a7550_100%)]
          shadow-[0_10px_24px_-4px_rgba(184,161,122,0.65),inset_0_2px_6px_rgba(255,255,255,0.5),inset_0_-4px_8px_rgba(0,0,0,0.3)]
          ring-2 ring-white/40
          transition-transform duration-200 ease-out hover:scale-110 active:scale-95"
      >
        <Sparkles className="w-6 h-6 text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.35)]" />
        <AnimatePresence>
          {open && (
            <motion.span
              initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
              className="absolute -left-10 top-1/2 -translate-y-1/2 whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.12em]
                bg-ink text-white px-3 py-1.5 rounded-full shadow-luxe"
            >
              LUXE Concierge
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      {/* Chat panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-[168px] right-4 z-[61] w-[92vw] max-w-[360px] h-[480px] max-h-[62vh]
              bg-white dark:bg-[#151517] rounded-3xl shadow-luxe ring-1 ring-black/5 dark:ring-white/10
              flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 bg-ink text-white">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[radial-gradient(circle_at_30%_25%,#f6ecda,#B8A17A)] flex items-center justify-center shadow">
                  <Sparkles className="w-4.5 h-4.5 text-white" />
                </div>
                <div>
                  <p className="font-display text-base leading-tight">LUXE Concierge</p>
                  <p className="text-[11px] text-white/60">Ask about the collection · live inventory</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} aria-label="Close" className="text-white/70 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Messages */}
            <div ref={bodyRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-surface dark:bg-[#0f0f10]">
              {msgs.map((m, i) => (
                <div key={i} className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
                  <div className={cn(
                    'max-w-[80%] px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed whitespace-pre-line break-words',
                    m.role === 'user'
                      ? 'bg-ink text-white rounded-br-sm'
                      : 'bg-white dark:bg-[#1c1c1f] text-gray-800 dark:text-gray-200 ring-1 ring-black/5 dark:ring-white/10 rounded-bl-sm'
                  )}>
                    {renderText(m.text)}
                  </div>
                </div>
              ))}
              {busy && (
                <div className="flex justify-start">
                  <div className="px-3.5 py-2.5 rounded-2xl bg-white dark:bg-[#1c1c1f] ring-1 ring-black/5 dark:ring-white/10 text-[13px] text-gray-400">
                    <span className="inline-flex gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-gold animate-bounce" />
                      <span className="w-1.5 h-1.5 rounded-full bg-gold animate-bounce [animation-delay:120ms]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-gold animate-bounce [animation-delay:240ms]" />
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Suggestion chips */}
            <div className="px-3 pb-2 flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {CHIPS.map(c => (
                <button
                  key={c}
                  onClick={() => send(c)}
                  disabled={busy}
                  className="shrink-0 text-[11px] font-medium px-3 py-1.5 rounded-full border border-gray-200 dark:border-white/15
                    text-gray-600 dark:text-gray-300 hover:border-gold hover:text-gold transition-colors disabled:opacity-50"
                >
                  {c}
                </button>
              ))}
            </div>

            {/* Input */}
            <form
              onSubmit={e => { e.preventDefault(); send() }}
              className="p-3 flex items-center gap-2 bg-white dark:bg-[#151517] border-t border-gray-100 dark:border-white/10"
            >
              <input
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder="Ask about products, prices, shipping…"
                className="flex-1 px-4 py-2.5 rounded-full bg-surface dark:bg-[#0f0f10] text-[13px] outline-none
                  ring-1 ring-gray-200 dark:ring-white/10 focus:ring-gold placeholder:text-gray-400"
              />
              <button
                type="submit"
                disabled={!input.trim() || busy}
                aria-label="Send"
                className="w-10 h-10 shrink-0 rounded-full bg-ink text-white flex items-center justify-center
                  hover:bg-gold transition-colors disabled:opacity-40"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
