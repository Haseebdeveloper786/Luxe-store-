import React, { useState, useEffect } from 'react'
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ShoppingBag, Heart, User, Menu, X, Search, ChevronDown, Truck, ShieldCheck, RotateCcw, Instagram, Facebook, Twitter, Send, Sun, Moon, Globe } from 'lucide-react'
import { cn } from '../lib/utils'
import { useCart } from '../hooks/useCart'
import { useWishlist } from '../hooks/useWishlist'
import BackToTop from './BackToTop'
import NewsletterPopup from './NewsletterPopup'
import CompareProductsDrawer from './CompareProductsDrawer'
import AssistantButton from './AssistantButton'
import api from '../lib/api'
import { toast } from 'sonner'
import { useTheme } from '../context/ThemeContext'
import { useCurrency } from '../context/CurrencyContext'
import { useCompare } from '../context/CompareContext'

const announcements = [
  'Free shipping on orders over Rs. 5,000',
  'New season collection just dropped — explore now',
  'Extra 10% off your first order with code WELCOME10',
]

const WHATSAPP_NUMBER = '923066368793'
const WHATSAPP_MESSAGE = 'Hi LUXE! I have a question about your store.'

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.916-.94 1.113-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.463.13-.611.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.148-.669-1.611-.916-2.207-.242-.579-.486-.5-.669-.51-.173-.009-.371-.009-.57-.009-.198 0-.52.074-.792.372-.272.298-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.708.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.081-1.388l-.361-.214-3.741.982.998-3.646-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.385-1.663a11.882 11.882 0 005.613 1.424h.005c6.554 0 11.89-5.335 11.893-11.893a11.826 11.826 0 00-3.48-8.413z" />
    </svg>
  )
}

interface DropdownItem {
  label: string
  sub: string
  href: string
  img: string
}

interface SubmenuLink {
  label: string
  href: string
}

const navItems = [
  { label: 'Store', href: '/shop', hasDropdown: true, dropdownItems: [
    { label: 'Men', sub: 'Apparel & tailoring', href: '/shop?category=men', img: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&q=70' },
    { label: 'Women', sub: 'Dresses & essentials', href: '/shop?category=women', img: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=120&q=70' },
    { label: 'Accessories', sub: 'Bags & add-ons', href: '/shop?category=accessories', img: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=120&q=70' },
    { label: 'Watches', sub: 'Timepieces', href: '/shop?category=watches', img: 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=120&q=70' },
    { label: 'Footwear', sub: 'Sneakers & loafers', href: '/shop?category=footwear', img: 'https://images.unsplash.com/photo-1542291026-7eec264c21ff?w=120&q=70' },
  ] as DropdownItem[] },
  { label: 'Men', href: '/shop?category=men', id: 'nav-men', submenus: [
    { label: 'T-Shirts', href: '/shop?category=men-tshirts' },
    { label: 'Shirts', href: '/shop?category=men-shirts' },
    { label: 'Sweaters & Knits', href: '/shop?category=men-sweaters' },
    { label: 'Blazers & Jackets', href: '/shop?category=men-blazers' },
    { label: 'Pants & Chinos', href: '/shop?category=men-chinos' },
    { label: 'Underwear', href: '/shop?category=men-underwear' },
  ] as SubmenuLink[] },
  { label: 'Women', href: '/shop?category=women', id: 'nav-women', submenus: [
    { label: 'Dresses', href: '/shop?category=women-dresses' },
    { label: 'Skirts', href: '/shop?category=women-skirts' },
    { label: 'Jeans & Pants', href: '/shop?category=women-jeans' },
    { label: 'Tops', href: '/shop?category=women-tops' },
    { label: 'Lingerie', href: '/shop?category=women-underwear' },
  ] as SubmenuLink[] },
  { label: 'Watches', href: '/shop?category=watches', id: 'nav-watches', submenus: [
    { label: 'Analog', href: '/shop?category=watches-analog' },
    { label: 'Digital', href: '/shop?category=watches-digital' },
    { label: 'Smart', href: '/shop?category=watches-smart' },
  ] as SubmenuLink[] },
  { label: 'New Arrivals', href: '/shop?new=true', id: 'nav-new' },
  { label: 'Collections', href: '/shop?sort=featured', id: 'nav-collections' },
  { label: 'Accessories', href: '/shop?category=accessories', id: 'nav-accessories', submenus: [
    { label: 'Bags & Pouches', href: '/shop?category=acc-bags' },
    { label: 'Sunglasses', href: '/shop?category=acc-sunglasses' },
    { label: 'Belts', href: '/shop?category=acc-belts' },
    { label: 'Wallets & Small Goods', href: '/shop?category=acc-wallets' },
  ] as SubmenuLink[] },
]

const authNavItems = [
  { label: 'Account', href: '/account' },
  { label: 'Sign in', href: '/login' },
]

export default function Layout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [expandedMobile, setExpandedMobile] = useState<string | null>(null)
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [newsletterEmail, setNewsletterEmail] = useState('')
  const [newsletterState, setNewsletterState] = useState<'idle' | 'sending' | 'done'>('idle')
  const [announcementIndex, setAnnouncementIndex] = useState(0)
  const navigate = useNavigate()
  const location = useLocation()
  const { totalItems } = useCart()
  const { count: wishlistCount } = useWishlist()
  const { theme, toggleTheme } = useTheme()
  const { currency, setCurrency } = useCurrency()
  const { compareProducts, canAddMore } = useCompare()

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close menus on navigation
  useEffect(() => {
    setIsUserMenuOpen(false)
    setIsMobileMenuOpen(false)
    setSearchOpen(false)
  }, [location])

  // Rotate announcement every 3s
  useEffect(() => {
    const t = setInterval(() => setAnnouncementIndex((i) => (i + 1) % announcements.length), 3000)
    return () => clearInterval(t)
  }, [])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const q = searchQuery.trim()
    if (q) navigate(`/shop?search=${encodeURIComponent(q)}`)
    setSearchOpen(false)
    setSearchQuery('')
  }

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newsletterEmail.trim() || newsletterState === 'sending' || newsletterState === 'done') return
    setNewsletterState('sending')
    try {
      await api.post('/newsletter/subscribe', { email: newsletterEmail.trim().toLowerCase() })
      setNewsletterState('done')
      setNewsletterEmail('')
      toast.success('You are on the list. Welcome to LUXE.')
    } catch {
      setNewsletterState('idle')
      toast.error('Could not subscribe — please try again.')
    }
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Announcement bar — rotates every 3s */}
      <div className="relative bg-ink text-white/80 overflow-hidden">
        <div className="h-px bg-gradient-to-r from-transparent via-gold/50 to-transparent" />
        <div className="relative h-10 flex items-center justify-center px-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={announcementIndex}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center gap-2.5 text-[11px] md:text-xs font-medium uppercase tracking-[0.22em]"
            >
              <span className="text-gold" aria-hidden="true">✦</span>
              {announcements[announcementIndex]}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Header */}
      <header className={cn(
        'sticky top-0 z-50 border-b transition-all duration-300',
        isScrolled
          ? 'bg-white/80 backdrop-blur-xl border-border/60 shadow-[0_8px_30px_rgba(0,0,0,0.06)] dark:bg-[#0a0a0b]/80 dark:border-dark-border/60 dark:shadow-[0_8px_30px_rgba(0,0,0,0.5)]'
          : 'bg-white border-transparent dark:bg-[#0a0a0b] dark:border-dark-border'
      )}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className={cn('flex items-center justify-between transition-all duration-300', isScrolled ? 'h-14' : 'h-20')}>
            {/* Logo */}
            <Link to="/" className="flex-shrink-0 flex items-center gap-2" aria-label="LUXE home">
              <img src="/favicon.svg" alt="LUXE" className={cn('w-auto transition-all duration-300 dark:invert', isScrolled ? 'h-6' : 'h-8')} />
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center space-x-7">
              {navItems.map((item) => (
                <div key={item.id || item.href} className="group relative">
                  <Link
                    to={item.href}
                    className={cn(
                      'relative uppercase text-[11px] md:text-xs font-semibold tracking-[0.16em] transition-colors duration-300 pb-1',
                      'after:absolute after:bottom-0 after:left-0 after:h-px after:w-0 after:bg-primary after:transition-all after:duration-300 group-hover:after:w-full dark:after:bg-white',
                      'hover:text-primary dark:hover:text-white'
                    )}
                  >
                    {item.label}
                    {item.hasDropdown && <ChevronDown className="inline w-3 h-3 ml-1" />}
                  </Link>
                  {item.submenus && (
                    <div className="absolute top-full left-1/2 -translate-x-1/2 pt-4 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-20">
                      <div className="min-w-44 bg-white dark:bg-[#1c1c1f] rounded-2xl shadow-2xl ring-1 ring-black/5 dark:ring-white/10 p-2">
                        {item.submenus.map((s) => (
                          <Link
                            key={s.href}
                            to={s.href}
                            className="block px-3 py-2 rounded-lg text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-surface dark:hover:bg-white/10 hover:text-primary dark:hover:text-white transition-colors"
                          >
                            {s.label}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                  {item.hasDropdown && (
                    <div className="absolute top-full left-1/2 -translate-x-1/2 pt-4 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                      <div className="w-72 bg-white dark:bg-[#1c1c1f] rounded-2xl shadow-2xl ring-1 ring-black/5 dark:ring-white/10 p-2 grid grid-cols-2 gap-1">
                        {item.dropdownItems?.map((d) => (
                          <Link
                            key={d.label}
                            to={d.href}
                            className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-surface dark:hover:bg-white/10 transition-colors group/item"
                          >
                            <img src={d.img} alt="" className="w-9 h-9 rounded-lg object-cover" loading="lazy" />
                            <span>
                              <span className="block text-xs font-semibold text-primary dark:text-white">{d.label}</span>
                              <span className="block text-[11px] text-secondary dark:text-gray-400">{d.sub}</span>
                            </span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </nav>

            {/* Actions */}
            <div className="flex items-center gap-1 md:gap-2">
              {/* Search (desktop) */}
              <div className="hidden md:block relative">
                <button
                  onClick={() => setSearchOpen(!searchOpen)}
                  className="p-2.5 rounded-full text-secondary hover:text-primary hover:bg-surface transition-all"
                  title="Search"
                  aria-label="Search"
                >
                  <Search className="h-[18px] w-[18px]" />
                </button>
                <AnimatePresence>
                  {searchOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.98 }}
                      transition={{ duration: 0.18 }}
                      className="absolute right-0 mt-2 w-72 bg-white dark:bg-[#1c1c1f] rounded-2xl shadow-2xl ring-1 ring-black/5 dark:ring-white/10 p-2"
                    >
                      <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
                        <input
                          type="text"
                          autoFocus
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search LUXE"
                          className="flex-1 min-w-0 px-3.5 py-2.5 bg-surface dark:bg-white/10 dark:text-white dark:placeholder:text-gray-500 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                        />
                        <button
                          type="submit"
                          className="p-2.5 bg-primary text-white rounded-xl hover:bg-black transition-colors"
                          aria-label="Submit search"
                        >
                          <Search className="h-4 w-4" />
                        </button>
                      </form>
                      <p className="px-3.5 py-2 text-[11px] text-secondary">Try &ldquo;watch&rdquo;, &ldquo;blazer&rdquo; or &ldquo;sneakers&rdquo;</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Wishlist */}
              <Link
                to="/wishlist"
                className="relative p-2.5 rounded-full text-secondary hover:text-primary hover:bg-surface transition-all"
                title="Wishlist"
              >
                <Heart className="h-[18px] w-[18px]" />
                {wishlistCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 bg-accent text-white text-[10px] font-semibold rounded-full h-4 min-w-4 px-1 flex items-center justify-center">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              {/* Cart */}
              <Link
                to="/cart"
                className="relative p-2.5 rounded-full text-secondary hover:text-primary hover:bg-surface transition-all"
                title="Cart"
              >
                <ShoppingBag className="h-[18px] w-[18px]" />
                {totalItems > 0 && (
                  <span className="absolute top-0.5 right-0.5 bg-accent text-white text-[10px] font-semibold rounded-full h-4 min-w-4 px-1 flex items-center justify-center">
                    {totalItems}
                  </span>
                )}
              </Link>

              {/* User Menu */}
              <div className="relative hidden md:block">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="p-2.5 rounded-full text-secondary hover:text-primary hover:bg-surface transition-all"
                  title="Account"
                >
                  <User className="h-[18px] w-[18px]" />
                </button>
                <AnimatePresence>
                  {isUserMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      transition={{ duration: 0.18 }}
                      className="absolute right-0 mt-2 w-44 bg-white dark:bg-[#1c1c1f] rounded-2xl shadow-2xl ring-1 ring-black/5 dark:ring-white/10 py-2"
                    >
                      {authNavItems.map((item) => (
                        <Link
                          key={item.href}
                          to={item.href}
                          className="block px-4 py-2.5 text-sm text-secondary dark:text-gray-300 hover:text-primary dark:hover:text-white hover:bg-surface dark:hover:bg-white/10 transition-colors"
                          onClick={() => setIsUserMenuOpen(false)}
                        >
                          {item.label}
                        </Link>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Theme Toggle */}
              <button
                onClick={toggleTheme}
                className="hidden md:flex p-2.5 rounded-full text-secondary hover:text-primary hover:bg-surface transition-all"
                title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
                aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              >
                {theme === 'light' ? <Moon className="h-[18px] w-[18px]" /> : <Sun className="h-[18px] w-[18px]" />}
              </button>

              {/* Currency Selector */}
              <div className="hidden md:block relative">
                <button
                  onClick={() => setCurrency(currency === 'PKR' ? 'USD' : 'PKR')}
                  className="flex items-center gap-1.5 p-2 rounded-full text-secondary hover:text-primary hover:bg-surface transition-all"
                  title="Switch currency"
                >
                  <Globe className="h-[16px] w-[16px]" />
                  <span className="text-xs font-semibold uppercase tracking-wider">{currency}</span>
                </button>
              </div>

              {/* Mobile Menu Button */}
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="lg:hidden p-2.5 rounded-full text-secondary hover:text-primary hover:bg-surface transition-all"
                title="Menu"
              >
                {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              className="lg:hidden overflow-hidden border-t border-gray-200 dark:border-dark-border bg-white dark:bg-[#0a0a0b]"
            >
              <div className="px-4 py-4">
                {/* Mobile search */}
                <form onSubmit={handleSearchSubmit} className="mb-4 relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search LUXE"
                    className="w-full pl-4 pr-10 py-3 bg-surface dark:bg-white/10 dark:text-white dark:placeholder:text-gray-500 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                  <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 text-secondary h-4 w-4" />
                </form>

                {/* Nav links */}
                <nav className="divide-y divide-gray-100 dark:divide-white/10">
                  {navItems.map((item) => (
                    <div key={item.id || item.href}>
                      <div className="flex items-center justify-between py-3.5">
                        <Link
                          to={item.href}
                          className="text-sm font-medium uppercase tracking-[0.14em] text-primary dark:text-white hover:text-accent dark:hover:text-gold transition-colors"
                          onClick={() => setIsMobileMenuOpen(false)}
                        >
                          {item.label}
                        </Link>
                        {item.submenus && (
                          <button
                            onClick={() => setExpandedMobile(expandedMobile === item.label ? null : item.label)}
                            className="p-1 text-secondary hover:text-primary"
                            aria-label={`Toggle ${item.label} subcategories`}
                          >
                            <ChevronDown className={`w-4 h-4 transition-transform ${expandedMobile === item.label ? 'rotate-180' : ''}`} />
                          </button>
                        )}
                      </div>
                      {item.submenus && expandedMobile === item.label && (
                        <div className="pb-3 pl-4 space-y-1 border-l-2 border-gray-200 dark:border-dark-border ml-1">
                          {item.submenus.map((s) => (
                            <Link
                              key={s.href}
                              to={s.href}
                              className="block py-2 text-sm text-secondary dark:text-gray-400 hover:text-primary dark:hover:text-white transition-colors"
                              onClick={() => setIsMobileMenuOpen(false)}
                            >
                              {s.label}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </nav>

                {/* Auth links */}
                <div className="mt-2 pt-4 border-t border-gray-100 dark:border-white/10 flex gap-3">
                  {authNavItems.map((item) => (
                    <Link
                      key={item.href}
                      to={item.href}
                      className="flex-1 text-center text-sm font-medium py-2.5 rounded-full border border-gray-300 dark:border-dark-border text-primary dark:text-white hover:bg-surface dark:hover:bg-white/10 transition-colors"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content */}
      <main className="flex-1 bg-transparent">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="relative bg-ink text-white overflow-hidden">
        <div className="h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent" />
        {/* Trust bar */}
        <div className="border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 sm:grid-cols-3 gap-6">
            {[
              { icon: Truck, title: 'Free & Fast Delivery', sub: 'On all orders over Rs. 5,000, nationwide' },
              { icon: ShieldCheck, title: 'Secure Checkout', sub: 'Payments protected end to end' },
              { icon: RotateCcw, title: 'Easy 30-Day Returns', sub: 'Changed your mind? No questions asked' },
            ].map(({ icon: Icon, title, sub }) => (
              <div key={title} className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-white/5 ring-1 ring-white/10 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-white/80" />
                </div>
                <div>
                  <p className="text-sm font-semibold">{title}</p>
                  <p className="text-xs text-white/50">{sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
            {/* Brand */}
            <div>
              <img src="/favicon.svg" alt="LUXE" className="h-8 w-auto mb-5 invert" />
              <p className="text-white/50 text-sm leading-relaxed max-w-xs">
                Premium fashion for the modern individual. Curated collections with meticulous attention to detail.
              </p>
              {/* Socials */}
              <div className="flex gap-2.5 mt-6">
                {[
                  { icon: Instagram, label: 'Instagram' },
                  { icon: Facebook, label: 'Facebook' },
                  { icon: Twitter, label: 'Twitter' },
                ].map(({ icon: Icon, label }) => (
                  <a
                    key={label}
                    href="#"
                    aria-label={label}
                    className="w-9 h-9 rounded-full bg-white/5 ring-1 ring-white/10 flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 hover:ring-white/30 transition-all"
                  >
                    <Icon className="w-4 h-4" />
                  </a>
                ))}
              </div>
            </div>

            {/* Shop */}
            <div>
              <h3 className="text-[11px] uppercase tracking-[0.28em] text-gold/90 font-medium mb-6">Shop</h3>
              <ul className="space-y-3 text-sm">
                {[
                  { label: 'Men', to: '/shop?category=men' },
                  { label: 'Women', to: '/shop?category=women' },
                  { label: 'Watches', to: '/shop?category=watches' },
                  { label: 'Accessories', to: '/shop?category=accessories' },
                  { label: 'Footwear', to: '/shop?category=footwear' },
                  { label: 'New Arrivals', to: '/shop?new=true' },
                ].map((l) => (
                  <li key={l.label}>
                    <Link to={l.to} className="text-white/60 hover:text-white transition-colors">{l.label}</Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Customer Service */}
            <div>
              <h3 className="text-[11px] uppercase tracking-[0.28em] text-gold/90 font-medium mb-6">Customer Service</h3>
              <ul className="space-y-3 text-sm">
                {[
                  { label: 'Account', to: '/account' },
                  { label: 'Wishlist', to: '/wishlist' },
                  { label: 'Shipping & Delivery', to: '/info/shipping' },
                  { label: 'Returns & Exchanges', to: '/info/returns' },
                  { label: 'FAQ', to: '/info/faq' },
                  { label: 'Contact Us', to: '/info/contact' },
                ].map((l) => (
                  <li key={l.label}>
                    <Link to={l.to} className="text-white/60 hover:text-white transition-colors">{l.label}</Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Newsletter */}
            <div>
              <h3 className="text-[11px] uppercase tracking-[0.28em] text-gold/90 font-medium mb-6">Stay Updated</h3>
              <p className="text-sm text-white/50 mb-4 leading-relaxed">
                First access to new arrivals, private sales and styling notes. No noise.
              </p>
              {newsletterState === 'done' ? (
                <p className="text-sm text-white/70 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-xs">✓</span>
                  You are on the list.
                </p>
              ) : (
                <form onSubmit={handleNewsletter} className="flex">
                  <input
                    type="email"
                    required
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="Your email address"
                    className="flex-1 min-w-0 px-4 py-3 bg-white/5 ring-1 ring-white/15 rounded-l-xl text-sm placeholder-white/30 focus:outline-none focus:ring-accent transition-all"
                  />
                  <button
                    type="submit"
                    disabled={newsletterState === 'sending'}
                    className="px-4 bg-white text-dark rounded-r-xl font-medium text-sm hover:bg-white/80 transition-colors disabled:opacity-60"
                    aria-label="Subscribe"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Bottom bar */}
          <div className="border-t border-white/10 mt-12 pt-8">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-xs text-white/40">&copy; {new Date().getFullYear()} LUXE. All rights reserved.</p>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1.5 rounded-md bg-white/5 ring-1 ring-white/10 text-[10px] font-semibold tracking-wider text-white/50">
                  COD
                </span>
                <span className="px-2.5 py-1.5 rounded-md bg-white/5 ring-1 ring-white/10 text-[10px] font-semibold tracking-wider text-white/30">
                  Cards coming soon
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-5 gap-y-2 mt-5">
              <Link to="/info/faq" className="text-[11px] uppercase tracking-[0.14em] text-white/40 hover:text-gold transition-colors">FAQ</Link>
              <Link to="/info/privacy-policy" className="text-[11px] uppercase tracking-[0.14em] text-white/40 hover:text-gold transition-colors">Privacy Policy</Link>
              <Link to="/info/terms-of-service" className="text-[11px] uppercase tracking-[0.14em] text-white/40 hover:text-gold transition-colors">Terms of Service</Link>
            </div>
          </div>
        </div>
      </footer>

      {/* LUXE AI Assistant button (stacked above WhatsApp) */}
      <AssistantButton />

      {/* 3D Floating WhatsApp button */}
      <a
        href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        title="Chat on WhatsApp"
        className="fixed bottom-6 right-5 sm:right-6 z-50 w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center
          bg-[radial-gradient(circle_at_30%_25%,#4ade80_0%,#25D366_45%,#128C7E_100%)]
          shadow-[0_10px_24px_-4px_rgba(37,211,102,0.65),inset_0_2px_6px_rgba(255,255,255,0.45),inset_0_-4px_8px_rgba(0,0,0,0.35)]
          ring-2 ring-white/30
          transition-transform duration-200 ease-out
          hover:scale-110 active:scale-95"
      >
        <span className="absolute inset-0 rounded-full bg-white/10 pointer-events-none" />
        <WhatsAppIcon className="w-7 h-7 sm:w-8 sm:h-8 text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.4)]" />
      </a>

      {/* Compare Products Drawer */}
      <CompareProductsDrawer />

      {/* Back to top */}
      <BackToTop />

      {/* Newsletter Popup */}
      <NewsletterPopup />
    </div>
  )
}
