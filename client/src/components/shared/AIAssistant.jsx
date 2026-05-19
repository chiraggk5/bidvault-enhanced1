import { useState, useRef, useEffect } from 'react'
import axios from 'axios'
import { Bot, X, Send, Sparkles, ChevronDown } from 'lucide-react'

const SUGGESTED = [
  'Is this a good deal?',
  'What should I bid?',
  'Tell me about this item',
  'How does bidding work?',
  'What happens if I win?'
]

export default function AIAssistant({ auction }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [groqMissing, setGroqMissing] = useState(false)
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 100)
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [open, messages])

  const sendMessage = async (text) => {
    const userText = (text || input).trim()
    if (!userText || loading) return
    setInput('')
    setGroqMissing(false)

    const newMessages = [...messages, { role: 'user', content: userText }]
    setMessages(newMessages)
    setLoading(true)

    try {
      const r = await axios.post('/api/ai/chat', {
        messages: newMessages,
        auction: auction || null
      })
      setMessages(prev => [...prev, { role: 'assistant', content: r.data.reply }])
    } catch (err) {
      const errMsg = err.response?.data?.error || ''
      if (errMsg.includes('GROQ_API_KEY')) {
        setGroqMissing(true)
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: '⚠️ AI not configured yet. Add your free Groq API key to the server .env file. See setup instructions.',
          isError: true
        }])
      } else {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: 'Sorry, I had trouble connecting. Please try again.',
          isError: true
        }])
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen(o => !o)}
        className={`fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 ${
          open
            ? 'bg-purple-700 rotate-0 scale-95'
            : 'bg-gradient-to-br from-purple-600 to-violet-700 hover:scale-110 shadow-purple-900/50'
        }`}
        title="BidBot AI Assistant"
      >
        {open ? <X className="w-6 h-6 text-white" /> : <Bot className="w-6 h-6 text-white" />}
        {!open && (
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-400 rounded-full flex items-center justify-center">
            <Sparkles className="w-2.5 h-2.5 text-black" />
          </span>
        )}
      </button>

      {/* Chat panel */}
      {open && (
        <div className="fixed bottom-24 right-6 z-50 w-80 sm:w-96 chat-appear">
          <div className="bg-[#14092a] border border-purple-500/30 rounded-2xl shadow-2xl shadow-purple-900/40 flex flex-col overflow-hidden" style={{ maxHeight: '480px' }}>

            {/* Header */}
            <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-purple-700/50 to-violet-800/50 border-b border-white/10">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-500 to-violet-600 flex items-center justify-center flex-shrink-0">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-white font-semibold text-sm">BidBot</p>
                <p className="text-white/40 text-xs">AI Auction Assistant</p>
              </div>
              <div className="ml-auto flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-emerald-400 text-xs">Online</span>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3" style={{ minHeight: '200px', maxHeight: '280px' }}>
              {messages.length === 0 ? (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <div className="w-7 h-7 rounded-full bg-purple-600/50 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Bot className="w-4 h-4 text-white" />
                    </div>
                    <div className="bg-white/10 rounded-2xl rounded-tl-none px-3 py-2 text-sm text-white/80 max-w-[85%]">
                      {auction
                        ? `Hi! I'm BidBot 🤖 I can help you with "${auction.title}" — value, bidding tips, or any questions!`
                        : "Hi! I'm BidBot 🤖 Ask me anything about auctions, bidding strategy, or how BidVault works!"}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pl-9">
                    {SUGGESTED.map(s => (
                      <button
                        key={s}
                        onClick={() => sendMessage(s)}
                        className="text-xs bg-white/5 hover:bg-purple-600/30 border border-white/10 hover:border-purple-500/40 text-white/60 hover:text-white px-2.5 py-1 rounded-full transition-all"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((m, i) => (
                  <div key={i} className={`flex gap-2 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    {m.role === 'assistant' && (
                      <div className="w-7 h-7 rounded-full bg-purple-600/50 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Bot className="w-4 h-4 text-white" />
                      </div>
                    )}
                    <div
                      className={`rounded-2xl px-3 py-2 text-sm max-w-[85%] leading-relaxed ${
                        m.role === 'user'
                          ? 'bg-purple-600 text-white rounded-tr-none'
                          : m.isError
                          ? 'bg-red-500/20 border border-red-500/30 text-red-200 rounded-tl-none'
                          : 'bg-white/10 text-white/80 rounded-tl-none'
                      }`}
                    >
                      {m.content}
                    </div>
                  </div>
                ))
              )}

              {loading && (
                <div className="flex gap-2">
                  <div className="w-7 h-7 rounded-full bg-purple-600/50 flex items-center justify-center flex-shrink-0">
                    <Bot className="w-4 h-4 text-white" />
                  </div>
                  <div className="bg-white/10 rounded-2xl rounded-tl-none px-4 py-3">
                    <div className="flex gap-1 items-center">
                      <div className="w-1.5 h-1.5 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="w-1.5 h-1.5 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="w-1.5 h-1.5 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}

              {groqMissing && (
                <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 text-xs text-amber-300">
                  <p className="font-semibold mb-1">Setup needed:</p>
                  <ol className="list-decimal pl-4 space-y-1 text-amber-200/80">
                    <li>Go to <strong>console.groq.com</strong> and sign up (free)</li>
                    <li>Create an API key</li>
                    <li>Add <code className="bg-black/30 px-1 rounded">GROQ_API_KEY=gsk_xxx</code> to server <code>.env</code></li>
                    <li>Restart the server</li>
                  </ol>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div className="p-3 border-t border-white/10 bg-white/3">
              <div className="flex gap-2 items-end">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                  placeholder="Ask BidBot anything..."
                  className="flex-1 bg-white/10 border border-white/20 rounded-xl px-3 py-2 text-white text-sm placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-transparent"
                  disabled={loading}
                />
                <button
                  onClick={() => sendMessage()}
                  disabled={!input.trim() || loading}
                  className="w-9 h-9 flex items-center justify-center bg-purple-600 hover:bg-purple-500 rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
                >
                  <Send className="w-4 h-4 text-white" />
                </button>
              </div>
              <p className="text-white/20 text-xs text-center mt-2">Powered by Groq · llama-3.1-8b</p>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
