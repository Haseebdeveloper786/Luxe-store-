import React from 'react'
import { useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Truck, RotateCcw, Mail, MessageCircle, ArrowRight, ShieldCheck, FileText, HelpCircle } from 'lucide-react'

interface InfoSection {
  title: string
  body: string[]
}

interface InfoContent {
  heading: string
  intro: string
  sections: InfoSection[]
}

const INFO: Record<string, InfoContent & { slug: string }> = {
  shipping: {
    slug: 'shipping',
    heading: 'Shipping & Delivery',
    intro: 'We deliver nationwide with 3–7 working day turnaround.',
    sections: [
      {
        title: 'Delivery Times & Charges',
        body: [
          'Major cities (Karachi, Lahore, Islamabad): 2–4 working days.',
          'Other areas: 4–7 working days.',
          'Orders over Rs. 5,000 ship free — otherwise a flat Rs. 200 applies.',
        ],
      },
      {
        title: 'Order Tracking',
        body: [
          'Once your order ships we send a tracking number by SMS and email.',
          'You can also find it under "My Orders" on your account page.',
        ],
      },
      {
        title: 'Order Cancellations',
        body: [
          'You may cancel for free before an order is dispatched.',
          'After dispatch, request a return via the "Returns & Exchanges" page.',
        ],
      },
    ],
  },
  returns: {
    slug: 'returns',
    heading: 'Returns & Exchanges',
    intro: 'Changed your mind? No questions asked — we accept returns within 30 days.',
    sections: [
      {
        title: 'Eligibility',
        body: [
          'Items must be unworn, undamaged, with original tags and packaging.',
          'Final sale items (marked as such) cannot be returned.',
        ],
      },
      {
        title: 'Starting a Return',
        body: [
          'Message us on WhatsApp or email, include your order number.',
          'We respond within 1 business day with pickup or drop-off instructions.',
          'Refunds are issued to the original payment method within 5–7 working days of receiving the return.',
        ],
      },
      {
        title: 'Exchanges',
        body: [
          'Size or colour exchanges are free. You cover return shipping only for out-of-policy items.',
        ],
      },
    ],
  },
  contact: {
    slug: 'contact',
    heading: 'Contact Us',
    intro: 'We are here to help — reach us on any of these channels.',
    sections: [
      {
        title: 'Phone / WhatsApp',
        body: ['+92 306 6368793 — daily 10am to 8pm (PST).'],
      },
      {
        title: 'Email',
        body: ['support@luxe.pk — responses within 1 business day.'],
      },
      {
        title: 'Store Hours',
        body: ['Monday – Sunday: 10am – 8pm. Warehouse dispatch: 4pm daily (M–Sat).'],
      },
    ],
  },
  faq: {
    slug: 'faq',
    heading: 'Frequently Asked Questions',
    intro: 'Quick answers to the things our customers ask us most.',
    sections: [
      {
        title: 'How do I check my order status?',
        body: [
          'Sign in and open "My Orders" on your account page, or tap View Details on the order confirmation screen.',
          'You can also track it under the live timeline on the order page.',
        ],
      },
      {
        title: 'Do you deliver nationwide?',
        body: [
          'Yes. Major cities (Karachi, Lahore, Islamabad) arrive in 2–4 working days; other areas in 4–7 working days.',
        ],
      },
      {
        title: 'What is your payment method?',
        body: [
          'We currently offer Cash on Delivery — you pay the courier when your order reaches your door.',
          'Online card payments are on the way.',
        ],
      },
      {
        title: 'How do returns work?',
        body: [
          'You have 30 days to return unworn, undamaged items with their original tags.',
          'Message us on WhatsApp with your order number to start a return.',
        ],
      },
      {
        title: 'How do I use a discount code?',
        body: [
          'Enter the code in the "Discount code" field at checkout and tap Apply.',
          'Try WELCOME10 for 10% off your first order.',
        ],
      },
      {
        title: 'Can I exchange for a different size or colour?',
        body: [
          'Yes — size and colour exchanges are free within the return window.',
        ],
      },
    ],
  },
  'privacy-policy': {
    slug: 'privacy-policy',
    heading: 'Privacy Policy',
    intro: 'How LUXE collects, uses and protects your information.',
    sections: [
      {
        title: 'Information We Collect',
        body: [
          'Account details: name, email, phone number and delivery address you provide at checkout.',
          'Order history: items purchased, payment status and delivery details.',
          'Browsing data: cart contents, wishlist and recently viewed products on this device.',
        ],
      },
      {
        title: 'How We Use It',
        body: [
          'To process and deliver your orders and keep your account in sync.',
          'To answer support requests and improve your experience on the store.',
          'With your consent, to send marketing emails you can opt out of anytime.',
        ],
      },
      {
        title: 'Cookies & Local Storage',
        body: [
          'We use a session cookie to remember your cart and a local token to keep you signed in.',
          'You can clear these at any time from your browser settings.',
        ],
      },
      {
        title: 'Data Security',
        body: [
          'Your data is stored encrypted at rest and transmitted over HTTPS.',
          'Access is restricted to authorised staff only.',
        ],
      },
      {
        title: 'Your Rights & Contact',
        body: [
          'You may request a copy or deletion of your personal data at any time.',
          'Write to support@luxe.pk to exercise these rights.',
        ],
      },
    ],
  },
  'terms-of-service': {
    slug: 'terms-of-service',
    heading: 'Terms of Service',
    intro: 'The rules that govern your use of the LUXE store.',
    sections: [
      {
        title: 'Use of the Store',
        body: [
          'You agree to use this site only for lawful personal purchases.',
          'You are responsible for keeping your account credentials confidential.',
        ],
      },
      {
        title: 'Pricing & Availability',
        body: [
          'Prices are shown in Pakistani Rupees (PKR) and may change without notice.',
          'We reserve the right to limit quantities or discontinue any product.',
        ],
      },
      {
        title: 'Orders & Payments',
        body: [
          'An order is confirmed only once it is placed at checkout.',
          'Payment is currently made via Cash on Delivery upon delivery.',
        ],
      },
      {
        title: 'Returns & Liability',
        body: [
          'Returns follow our Returns & Exchanges policy within 30 days.',
          'Our liability is limited to the value of the affected order.',
        ],
      },
      {
        title: 'Governing Law',
        body: [
          'These terms are governed by the laws of Pakistan.',
          'Disputes are subject to the exclusive jurisdiction of the courts of Karachi.',
        ],
      },
    ],
  },
}

export default function InfoPage() {
  const { slug } = useParams<{ slug: string }>()
  const content = slug && slug in INFO ? (INFO[slug] as InfoContent & { slug: string }) : undefined

  if (!content) {
    return (
      <div className="bg-white dark:bg-[#0a0a0b] max-w-3xl mx-auto px-4 py-24 text-center">
        <p className="text-gray-500 dark:text-gray-400 text-lg mb-4">Page not found.</p>
        <Link to="/" className="text-[12px] font-semibold uppercase tracking-[0.14em] text-gold hover:text-primary dark:hover:text-white transition-colors link-luxe">
          Back to home
        </Link>
      </div>
    )
  }

  const icons: Record<string, React.ElementType> = {
    shipping: Truck,
    returns: RotateCcw,
    contact: Mail,
    faq: HelpCircle,
    'privacy-policy': ShieldCheck,
    'terms-of-service': FileText,
  }
  const Icon = icons[content.slug] || Truck

  return (
    <div className="bg-white dark:bg-[#0a0a0b] max-w-3xl mx-auto px-4 py-12 md:py-16">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <p className="text-[11px] uppercase tracking-luxe text-gold mb-4">Client care</p>
        <div className="flex items-center gap-4 mb-5">
          <div className="w-12 h-12 rounded-full bg-surface dark:bg-[#151517] shadow-luxe flex items-center justify-center shrink-0">
            <Icon className="w-6 h-6 text-gold" />
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-balance text-primary dark:text-white">
            {content.heading}
          </h1>
        </div>
        <p className="text-secondary mb-11 text-sm leading-relaxed max-w-xl">{content.intro}</p>

        <div className="space-y-10">
          {content.sections.map(s => (
            <motion.section key={s.title} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }}>
              <div className="rule-label mb-4">{s.title}</div>
              <ul className="space-y-2.5 text-secondary text-sm leading-relaxed">
                {s.body.map(line => (
                  <li key={line} className="flex gap-3">
                    <span className="mt-2 w-1 h-1 rounded-full bg-gold shrink-0" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </motion.section>
          ))}
        </div>

        <div className="mt-16 p-7 rounded-3xl bg-surface dark:bg-[#151517] border border-gray-200 dark:border-dark-border">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-primary dark:text-white mb-4">Still need help?</p>
          <div className="flex flex-wrap gap-3">
            <a
              href="https://wa.me/923066368793"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-ink text-white dark:bg-white dark:text-ink text-[12px] font-semibold uppercase tracking-[0.12em] hover:bg-gold hover:text-white transition-all duration-300 shadow-luxe"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp us
            </a>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-ink dark:border-white text-ink dark:text-white text-[12px] font-semibold uppercase tracking-[0.12em] hover:bg-ink hover:text-white dark:hover:bg-white dark:hover:text-ink transition-all duration-300"
            >
              Continue shopping
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
