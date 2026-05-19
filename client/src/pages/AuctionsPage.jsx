import { useState, useEffect, useCallback, useMemo } from 'react'
import axios from 'axios'
import { Search, SlidersHorizontal, RefreshCw, Clock, TrendingUp, Flame, DollarSign, ChevronDown, ArrowUpDown } from 'lucide-react'
import Navbar from '../components/shared/Navbar'
import AuctionCard from '../components/user/AuctionCard'
import { CATEGORIES } from '../utils/format'
import AIAssistant from '../components/shared/AIAssistant'
import { useSocket } from '../context/SocketContext'
import toast from 'react-hot-toast'

const SORT_OPTIONS = [
  { value: 'ending_soon', label: 'Ending Soonest',    icon: Clock,       desc: 'Closes first' },
  { value: 'ending_late', label: 'Ending Latest',     icon: Clock,       desc: 'Most time left' },
  { value: 'price_low',   label: 'Price: Low → High', icon: DollarSign,  desc: 'Cheapest first' },
  { value: 'price_high',  label: 'Price: High → Low', icon: DollarSign,  desc: 'Highest bid first' },
  { value: 'most_bids',   label: 'Most Active',       icon: TrendingUp,  desc: 'Most bids first' },
  { value: 'featured',    label: 'Featured First',    icon: Flame,       desc: 'Hand-picked items' },
  { value: 'newest',      label: 'Newest Listed',     icon: ArrowUpDown, desc: 'Recently added' },
]

function sortAuctions(auctions, sortBy) {
  const arr = [...auctions]
  switch (sortBy) {
    case 'ending_soon': return arr.sort((a, b) => new Date(a.endsAt) - new Date(b.endsAt))
    case 'ending_late': return arr.sort((a, b) => new Date(b.endsAt) - new Date(a.endsAt))
    case 'price_low':   return arr.sort((a, b) => a.currentPrice - b.currentPrice)
    case 'price_high':  return arr.sort((a, b) => b.currentPrice - a.currentPrice)
    case 'most_bids':   return arr.sort((a, b) => b.bidCount - a.bidCount)
    case 'featured':    return arr.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0))
    case 'newest':      return arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    default:            return arr
  }
}

export default function AuctionsPage() {
  const [auctions, setAuctions] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [sortBy, setSortBy] = useState('ending_soon')
  const [sortOpen, setSortOpen] = useState(false)
  const socket = useSocket()

  const fetchAuctions = useCallback(async () => {
    setLoading(true)
    try {
      const params = {}
      if (category) params.category = category
      if (search) params.search = search
      const r = await axios.get('/api/auctions', { params })
      setAuctions(r.data)
    } catch {
      toast.error('Failed to load auctions')
    } finally {
      setLoading(false)
    }
  }, [category, search])

  useEffect(() => {
    const id = setTimeout(fetchAuctions, 300)
    return () => clearTimeout(id)
  }, [fetchAuctions])

  // Real-time updates
  useEffect(() => {
    if (!socket) return
    const onBid = (data) => {
      setAuctions(prev => prev.map(a =>
        a._id === data.auctionId
          ? { ...a, currentPrice: data.currentPrice, bidCount: data.bidCount, leadingBidder: data.username }
          : a
      ))
    }
    const onNew = (auction) => {
      setAuctions(prev => [auction, ...prev])
      toast.success(`New auction: ${auction.title}`)
    }
    const onEnded = (data) => {
      setAuctions(prev => prev.filter(a => a._id !== data.auctionId))
    }
    socket.on('bid:new', onBid)
    socket.on('auction:new', onNew)
    socket.on('auction:ended', onEnded)
    return () => {
      socket.off('bid:new', onBid)
      socket.off('auction:new', onNew)
      socket.off('auction:ended', onEnded)
    }
  }, [socket])

  // Sort client-side — no refetch needed when sort changes
  const sorted = useMemo(() => sortAuctions(auctions, sortBy), [auctions, sortBy])
  const activeSort = SORT_OPTIONS.find(o => o.value === sortBy)

  return (
    <>
    <div className="min-h-screen bg-[#0f0a1a]">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 pt-24 pb-12">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Live Auctions</h1>
          <p className="text-white/50">Browse and bid on active listings — updated in real-time</p>
        </div>

        {/* Filters row */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">

          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
            <input
              type="text"
              placeholder="Search auctions..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input-field pl-10"
            />
          </div>

          {/* Category select */}
          <div className="relative">
            <SlidersHorizontal className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40 pointer-events-none" />
            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
              className="input-field pl-10 pr-8 appearance-none w-full sm:w-48 cursor-pointer"
              style={{ backgroundColor: '#1e1133', color: '#f1f5f9' }}
            >
              <option value="" style={{ backgroundColor: '#1e1133' }}>All Categories</option>
              {CATEGORIES.map(c => (
                <option key={c.label} value={c.label} style={{ backgroundColor: '#1e1133' }}>{c.emoji} {c.label}</option>
              ))}
            </select>
          </div>

          {/* Sort dropdown */}
          <div className="relative">
            <button
              onClick={() => setSortOpen(o => !o)}
              className="input-field flex items-center gap-2 w-full sm:w-52 cursor-pointer"
            >
              <activeSort.icon className="w-4 h-4 text-purple-400 flex-shrink-0" />
              <span className="flex-1 text-left text-sm truncate">{activeSort.label}</span>
              <ChevronDown className={`w-4 h-4 text-white/40 flex-shrink-0 transition-transform duration-200 ${sortOpen ? 'rotate-180' : ''}`} />
            </button>

            {sortOpen && (
              <div className="absolute top-full mt-2 right-0 z-50 w-56 bg-[#1e1133] border border-white/15 rounded-2xl shadow-2xl shadow-purple-900/50 overflow-hidden">
                <div className="p-1.5">
                  {SORT_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => { setSortBy(opt.value); setSortOpen(false) }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all ${
                        sortBy === opt.value
                          ? 'bg-purple-600 text-white'
                          : 'text-white/70 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <opt.icon className="w-4 h-4 flex-shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium leading-none">{opt.label}</p>
                        <p className={`text-xs mt-0.5 ${sortBy === opt.value ? 'text-white/70' : 'text-white/30'}`}>{opt.desc}</p>
                      </div>
                      {sortBy === opt.value && (
                        <div className="w-1.5 h-1.5 rounded-full bg-white flex-shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Refresh */}
          <button onClick={fetchAuctions} className="btn-secondary flex items-center gap-2 whitespace-nowrap">
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        </div>

        {/* Category pills */}
        <div className="flex gap-2 flex-wrap mb-8">
          <button
            onClick={() => setCategory('')}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${!category ? 'bg-purple-600 text-white' : 'bg-white/10 text-white/60 hover:text-white'}`}
          >All</button>
          {CATEGORIES.map(c => (
            <button
              key={c.label}
              onClick={() => setCategory(category === c.label ? '' : c.label)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${category === c.label ? 'bg-purple-600 text-white' : 'bg-white/10 text-white/60 hover:text-white'}`}
            >{c.emoji} {c.label}</button>
          ))}
        </div>

        {/* Results count + active sort indicator */}
        {!loading && sorted.length > 0 && (
          <div className="flex items-center gap-3 mb-4">
            <p className="text-white/40 text-sm">
              {sorted.length} auction{sorted.length !== 1 ? 's' : ''} found
            </p>
            <span className="text-white/20">·</span>
            <div className="flex items-center gap-1.5 text-sm text-purple-400">
              <activeSort.icon className="w-3.5 h-3.5" />
              <span>Sorted by {activeSort.label}</span>
            </div>
          </div>
        )}

        {/* Auction grid */}
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="card animate-pulse">
                <div className="h-40 bg-white/5 rounded-t-2xl"></div>
                <div className="p-4 space-y-3">
                  <div className="h-4 bg-white/5 rounded w-3/4"></div>
                  <div className="h-3 bg-white/5 rounded w-full"></div>
                  <div className="h-3 bg-white/5 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <div className="text-center py-24">
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-xl font-semibold text-white mb-2">No auctions found</h3>
            <p className="text-white/50">Try adjusting your search or category filter</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {sorted.map(a => <AuctionCard key={a._id} auction={a} />)}
          </div>
        )}
      </div>

      {/* Backdrop to close sort dropdown on outside click */}
      {sortOpen && (
        <div className="fixed inset-0 z-40" onClick={() => setSortOpen(false)} />
      )}
    </div>
    <AIAssistant />
    </>
  )
}
