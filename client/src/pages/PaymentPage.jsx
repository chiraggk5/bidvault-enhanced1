import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import axios from 'axios'
import {
  CheckCircle, CreditCard, Shield, Lock, ArrowLeft,
  Smartphone, Building2, Wallet, Package, Truck, Star, AlertCircle
} from 'lucide-react'
import { formatCurrency } from '../utils/format'
import Navbar from '../components/shared/Navbar'

const STEPS = ['Order Summary', 'Payment', 'Confirmation']

const PAYMENT_METHODS = [
  { id: 'upi',        label: 'UPI',                icon: Smartphone, desc: 'Google Pay, PhonePe, Paytm' },
  { id: 'card',       label: 'Credit / Debit Card', icon: CreditCard, desc: 'Visa, Mastercard, RuPay' },
  { id: 'netbanking', label: 'Net Banking',          icon: Building2,  desc: 'All major banks' },
  { id: 'wallet',     label: 'Wallet',               icon: Wallet,     desc: 'Amazon Pay, Mobikwik' }
]

const PROCESSING_STAGES = [
  { label: 'Connecting to payment gateway...', duration: 1200 },
  { label: 'Verifying payment details...',     duration: 1500 },
  { label: 'Processing transaction...',        duration: 2000 },
  { label: 'Confirming with bank...',          duration: 1800 },
  { label: 'Securing your order...',           duration: 1000 }
]

export default function PaymentPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [auction, setAuction] = useState(null)
  const [loading, setLoading] = useState(true)

  // If auction is already paid, jump straight to step 2
  const [step, setStep] = useState(0)
  const [alreadyPaid, setAlreadyPaid] = useState(false)

  const [method, setMethod] = useState('upi')
  const [upiId, setUpiId] = useState('')
  const [cardNum, setCardNum] = useState('')
  const [cardName, setCardName] = useState('')
  const [cardExp, setCardExp] = useState('')
  const [cardCvv, setCardCvv] = useState('')

  const [processing, setProcessing] = useState(false)
  const [stageIdx, setStageIdx] = useState(0)
  const [stageText, setStageText] = useState('')

  // Stored after server confirms payment
  const [confirmedPaymentId, setConfirmedPaymentId] = useState('')
  const [confirmedPaidAt, setConfirmedPaidAt] = useState(null)

  useEffect(() => {
    if (!user) { navigate('/login'); return }
    axios.get(`/api/auctions/${id}`)
      .then(r => {
        const a = r.data
        // Guard: only the winner can reach this page
        if (a.winner !== user.username) { navigate(`/auctions/${id}`); return }
        if (a.status !== 'ended')       { navigate(`/auctions/${id}`); return }

        setAuction(a)

        // If already paid, restore confirmed state and jump to confirmation
        if (a.isPaid) {
          setAlreadyPaid(true)
          setConfirmedPaymentId(a.paymentId || '')
          setConfirmedPaidAt(a.paidAt ? new Date(a.paidAt) : new Date())
          setStep(2)
        }
      })
      .catch(() => navigate('/auctions'))
      .finally(() => setLoading(false))
  }, [id, user, navigate])

  const amountBreakdown = auction ? {
    hammer:       auction.currentPrice,
    buyerPremium: Math.round(auction.currentPrice * 0.05),
    gst:          Math.round(auction.currentPrice * 0.05 * 0.18),
    total:        Math.round(auction.currentPrice * 1.05 * 1.18)
  } : {}

  const handlePay = async () => {
    if (method === 'upi' && !upiId.includes('@')) {
      alert('Enter a valid UPI ID (e.g. name@upi)'); return
    }
    if (method === 'card') {
      if (cardNum.replace(/\s/g, '').length < 16) { alert('Enter valid 16-digit card number'); return }
      if (!cardName.trim())                        { alert('Enter cardholder name'); return }
      if (!cardExp.match(/^\d{2}\/\d{2}$/))        { alert('Enter expiry as MM/YY'); return }
      if (cardCvv.length < 3)                      { alert('Enter valid CVV'); return }
    }

    setProcessing(true)

    // Animate processing stages
    for (let i = 0; i < PROCESSING_STAGES.length; i++) {
      setStageText(PROCESSING_STAGES[i].label)
      setStageIdx(i)
      await new Promise(r => setTimeout(r, PROCESSING_STAGES[i].duration))
    }

    // Record payment on the server — this is what prevents the loop
    try {
      const generatedId = 'BV' + Date.now().toString().slice(-8).toUpperCase()
      const r = await axios.post(`/api/auctions/${id}/complete-payment`, {
        paymentId: generatedId,
        paymentMethod: method
      })

      // Server may return the existing paymentId if there was a race condition
      setConfirmedPaymentId(r.data.paymentId)
      setConfirmedPaidAt(new Date(r.data.paidAt))
    } catch (err) {
      // 409 = already paid (race condition) — still show confirmation
      if (err.response?.status === 409) {
        setConfirmedPaymentId(err.response.data.paymentId || '')
        setConfirmedPaidAt(new Date())
      } else {
        // Real error — stop and tell the user
        setProcessing(false)
        alert('Payment recording failed: ' + (err.response?.data?.error || err.message))
        return
      }
    }

    setProcessing(false)
    setStep(2)
  }

  if (loading) return (
    <div className="min-h-screen bg-[#0f0a1a] flex items-center justify-center">
      <div className="w-10 h-10 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )
  if (!auction) return null

  const methodLabel = PAYMENT_METHODS.find(p => p.id === (auction.paymentMethod || method))?.label || method

  return (
    <div className="min-h-screen bg-[#0f0a1a]">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 pt-24 pb-12">

        {/* Step indicator */}
        <div className="flex items-center justify-center gap-0 mb-10">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center">
              <div className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                i === step       ? 'bg-purple-600 text-white' :
                i < step        ? 'bg-emerald-600/30 text-emerald-400' :
                'text-white/30'
              }`}>
                {i < step
                  ? <CheckCircle className="w-4 h-4" />
                  : <span className="w-5 h-5 border-2 rounded-full flex items-center justify-center text-xs border-current">{i + 1}</span>}
                {s}
              </div>
              {i < STEPS.length - 1 && (
                <div className={`w-8 h-0.5 ${i < step ? 'bg-emerald-500' : 'bg-white/10'}`} />
              )}
            </div>
          ))}
        </div>

        {/* ── STEP 0: ORDER SUMMARY ── */}
        {step === 0 && (
          <div className="space-y-6">
            <div className="glass-panel">
              <div className="flex items-center gap-2 mb-6">
                <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center">
                  <Package className="w-4 h-4 text-amber-400" />
                </div>
                <h2 className="text-lg font-bold text-white">Your Winning Item</h2>
              </div>

              <div className="flex gap-4 p-4 bg-white/5 rounded-xl mb-6">
                <div className="text-5xl">{auction.emoji}</div>
                <div>
                  <h3 className="text-white font-semibold">{auction.title}</h3>
                  <p className="text-white/50 text-sm mt-1">{auction.category}</p>
                  <p className="text-white/40 text-xs mt-2 line-clamp-2">{auction.description}</p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-white/60">Hammer Price</span>
                  <span className="text-white">{formatCurrency(amountBreakdown.hammer)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-white/60">Buyer's Premium (5%)</span>
                  <span className="text-white">{formatCurrency(amountBreakdown.buyerPremium)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-white/60">GST (18% on premium)</span>
                  <span className="text-white">{formatCurrency(amountBreakdown.gst)}</span>
                </div>
                <div className="border-t border-white/10 pt-3 flex justify-between">
                  <span className="text-white font-bold">Total Payable</span>
                  <span className="text-amber-400 font-black text-lg">{formatCurrency(amountBreakdown.total)}</span>
                </div>
              </div>
            </div>

            <div className="glass-panel bg-emerald-500/5 border-emerald-500/20">
              <div className="flex items-center gap-2 mb-3">
                <Truck className="w-4 h-4 text-emerald-400" />
                <h3 className="text-white font-semibold text-sm">Delivery Information</h3>
              </div>
              <p className="text-white/50 text-sm">
                Item will be shipped within 3–5 business days after payment confirmation.
                You'll receive tracking details via email at <strong className="text-white">{user?.email}</strong>
              </p>
            </div>

            <div className="flex gap-3">
              <button onClick={() => navigate(`/auctions/${id}`)} className="btn-secondary flex items-center gap-2">
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button onClick={() => setStep(1)} className="btn-gold flex-1 flex items-center justify-center gap-2">
                Proceed to Payment →
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 1: PAYMENT FORM ── */}
        {step === 1 && !processing && (
          <div className="space-y-6">
            <div className="glass-panel">
              <div className="flex items-center gap-2 mb-2">
                <Lock className="w-4 h-4 text-emerald-400" />
                <h2 className="text-lg font-bold text-white">Secure Payment</h2>
                <span className="ml-auto flex items-center gap-1 text-xs text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-full border border-emerald-500/20">
                  <Shield className="w-3 h-3" /> SSL Encrypted
                </span>
              </div>
              <p className="text-white/40 text-sm mb-6">
                Total: <span className="text-amber-400 font-bold">{formatCurrency(amountBreakdown.total)}</span>
              </p>

              {/* Method selector */}
              <div className="grid grid-cols-2 gap-3 mb-6">
                {PAYMENT_METHODS.map(pm => (
                  <button
                    key={pm.id}
                    onClick={() => setMethod(pm.id)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      method === pm.id
                        ? 'border-purple-500 bg-purple-600/20'
                        : 'border-white/10 bg-white/5 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <pm.icon className={`w-4 h-4 ${method === pm.id ? 'text-purple-400' : 'text-white/50'}`} />
                      <span className={`text-sm font-medium ${method === pm.id ? 'text-white' : 'text-white/70'}`}>{pm.label}</span>
                    </div>
                    <p className="text-white/30 text-xs">{pm.desc}</p>
                  </button>
                ))}
              </div>

              {/* UPI */}
              {method === 'upi' && (
                <div className="space-y-2">
                  <label className="text-sm text-white/60 block">UPI ID</label>
                  <input type="text" value={upiId} onChange={e => setUpiId(e.target.value)}
                    placeholder="yourname@upi" className="input-field" />
                  <p className="text-white/30 text-xs">Enter your UPI ID linked to any bank account</p>
                </div>
              )}

              {/* Card */}
              {method === 'card' && (
                <div className="space-y-3">
                  <div>
                    <label className="text-sm text-white/60 block mb-1">Card Number</label>
                    <input type="text" value={cardNum}
                      onChange={e => {
                        const v = e.target.value.replace(/\D/g, '').slice(0, 16)
                        setCardNum(v.replace(/(.{4})/g, '$1 ').trim())
                      }}
                      placeholder="1234 5678 9012 3456" className="input-field font-mono" maxLength={19} />
                  </div>
                  <div>
                    <label className="text-sm text-white/60 block mb-1">Cardholder Name</label>
                    <input type="text" value={cardName} onChange={e => setCardName(e.target.value)}
                      placeholder="Name as on card" className="input-field" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-sm text-white/60 block mb-1">Expiry (MM/YY)</label>
                      <input type="text" value={cardExp}
                        onChange={e => {
                          let v = e.target.value.replace(/\D/g, '').slice(0, 4)
                          if (v.length >= 2) v = v.slice(0, 2) + '/' + v.slice(2)
                          setCardExp(v)
                        }}
                        placeholder="MM/YY" className="input-field font-mono" maxLength={5} />
                    </div>
                    <div>
                      <label className="text-sm text-white/60 block mb-1">CVV</label>
                      <input type="password" value={cardCvv}
                        onChange={e => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="•••" className="input-field font-mono" maxLength={4} />
                    </div>
                  </div>
                </div>
              )}

              {/* Net banking / Wallet */}
              {(method === 'netbanking' || method === 'wallet') && (
                <div>
                  <label className="text-sm text-white/60 block mb-1">
                    {method === 'netbanking' ? 'Select Bank' : 'Select Wallet'}
                  </label>
                  <select className="input-field cursor-pointer" style={{ backgroundColor: '#1e1133', color: '#f1f5f9' }}>
                    {method === 'netbanking'
                      ? ['SBI', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Kotak Bank', 'PNB', 'Bank of Baroda'].map(b =>
                          <option key={b} style={{ backgroundColor: '#1e1133' }}>{b}</option>)
                      : ['Amazon Pay', 'Mobikwik', 'Freecharge', 'Jio Money'].map(w =>
                          <option key={w} style={{ backgroundColor: '#1e1133' }}>{w}</option>)
                    }
                  </select>
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <button onClick={() => setStep(0)} className="btn-secondary flex items-center gap-2">
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button onClick={handlePay} className="btn-gold flex-1 flex items-center justify-center gap-2">
                <Lock className="w-4 h-4" /> Pay {formatCurrency(amountBreakdown.total)} Securely
              </button>
            </div>
            <p className="text-center text-white/20 text-xs">This is a simulation. No real payment is processed.</p>
          </div>
        )}

        {/* ── PROCESSING ANIMATION ── */}
        {processing && (
          <div className="glass-panel text-center py-16 space-y-6">
            <div className="relative w-20 h-20 mx-auto">
              <div className="absolute inset-0 border-4 border-purple-500/20 rounded-full" />
              <div className="absolute inset-0 border-4 border-transparent border-t-purple-500 rounded-full animate-spin" />
              <div className="absolute inset-3 border-4 border-transparent border-t-amber-400 rounded-full animate-spin"
                style={{ animationDirection: 'reverse', animationDuration: '0.8s' }} />
              <Lock className="absolute inset-0 m-auto w-6 h-6 text-white/60" />
            </div>
            <div>
              <p className="text-white font-semibold text-lg">Processing Payment</p>
              <p className="text-white/50 text-sm">{stageText}</p>
            </div>
            <div className="flex justify-center gap-2">
              {PROCESSING_STAGES.map((_, i) => (
                <div key={i} className={`h-1.5 rounded-full transition-all duration-500 ${
                  i <= stageIdx ? 'w-6 bg-purple-500' : 'w-1.5 bg-white/20'
                }`} />
              ))}
            </div>
            <p className="text-white/30 text-xs">Do not close this window</p>
          </div>
        )}

        {/* ── STEP 2: CONFIRMATION ── */}
        {step === 2 && (
          <div className="space-y-6 text-center">

            {/* Already-paid banner */}
            {alreadyPaid && (
              <div className="flex items-center gap-3 bg-blue-500/10 border border-blue-500/20 rounded-2xl px-4 py-3 text-left">
                <AlertCircle className="w-5 h-5 text-blue-400 flex-shrink-0" />
                <p className="text-blue-300 text-sm">
                  This item was already paid for. Here's your existing order confirmation.
                </p>
              </div>
            )}

            <div className="glass-panel py-12 border-emerald-500/30 bg-emerald-500/5">
              <div className="w-20 h-20 mx-auto mb-6 bg-emerald-500/20 rounded-full flex items-center justify-center border-4 border-emerald-500/40">
                <CheckCircle className="w-10 h-10 text-emerald-400" />
              </div>
              <h2 className="text-2xl font-black text-white mb-2">Payment Successful! 🎉</h2>
              <p className="text-white/50">Your winning item is on its way</p>
            </div>

            <div className="glass-panel text-left space-y-4">
              <h3 className="text-white font-semibold border-b border-white/10 pb-3">Order Details</h3>
              <div className="grid grid-cols-2 gap-y-3 text-sm">
                <span className="text-white/50">Order ID</span>
                <span className="text-white font-mono font-semibold">{confirmedPaymentId || auction.paymentId}</span>
                <span className="text-white/50">Item</span>
                <span className="text-white">{auction.title}</span>
                <span className="text-white/50">Amount Paid</span>
                <span className="text-amber-400 font-bold">{formatCurrency(amountBreakdown.total)}</span>
                <span className="text-white/50">Payment Method</span>
                <span className="text-white capitalize">
                  {auction.paymentMethod
                    ? PAYMENT_METHODS.find(p => p.id === auction.paymentMethod)?.label || auction.paymentMethod
                    : methodLabel}
                </span>
                <span className="text-white/50">Paid On</span>
                <span className="text-white">
                  {(confirmedPaidAt || (auction.paidAt ? new Date(auction.paidAt) : new Date()))
                    .toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </span>
                <span className="text-white/50">Email</span>
                <span className="text-white">{user?.email}</span>
              </div>
            </div>

            {/* Delivery timeline */}
            <div className="glass-panel text-left">
              <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                <Truck className="w-4 h-4 text-purple-400" /> Delivery Timeline
              </h3>
              <div className="space-y-3">
                {[
                  { label: 'Payment Confirmed',          status: 'done',     time: 'Completed' },
                  { label: 'Seller Notified',            status: 'done',     time: 'In 5 minutes' },
                  { label: 'Item Packed & Dispatched',   status: 'upcoming', time: '1–2 business days' },
                  { label: 'Out for Delivery',           status: 'upcoming', time: '3–4 business days' },
                  { label: 'Delivered',                  status: 'upcoming', time: '5 business days' }
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                      item.status === 'done'
                        ? 'bg-emerald-500/30 border border-emerald-500'
                        : 'bg-white/5 border border-white/20'
                    }`}>
                      {item.status === 'done'
                        ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                        : <div className="w-1.5 h-1.5 rounded-full bg-white/20" />}
                    </div>
                    <div className="flex-1 flex justify-between">
                      <span className={`text-sm ${item.status === 'done' ? 'text-white' : 'text-white/40'}`}>{item.label}</span>
                      <span className="text-xs text-white/30">{item.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Rating */}
            <div className="glass-panel">
              <p className="text-white/60 text-sm mb-3">How was your BidVault experience?</p>
              <div className="flex justify-center gap-2">
                {[1, 2, 3, 4, 5].map(n => (
                  <button key={n} className="text-2xl hover:scale-125 transition-transform">
                    <Star className="w-7 h-7 text-amber-400/40 hover:text-amber-400 hover:fill-amber-400" />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <button onClick={() => navigate('/dashboard')} className="btn-secondary flex-1">My Orders</button>
              <button onClick={() => navigate('/auctions')} className="btn-primary flex-1">Browse More Auctions</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
