import { useState, useRef, useEffect } from 'react';
import { gsap } from 'gsap';

interface Message {
  id: number;
  sender: 'bot' | 'user';
  text: string;
}

const KNOWLEDGE = [
  {
    keys: ['hi', 'hello', 'hey', 'greetings', 'assistant', 'aeon'],
    response: "Hello! I am AEON, Mudra Tailor's studio assistant. Ask me anything about her drawings, custom paintings, portrait commissions, or exhibitions. How can I help you today?"
  },
  {
    keys: ['who', 'bio', 'about', 'mudra', 'artist', 'painter', 'background'],
    response: "Mudra Tailor is a contemporary sketch artist and fine art painter based in Surat, Gujarat, India. She is known for capturing intersections of light, shadow, and warm paper textures in landscapes and portraits. She has been active professionally since 2020."
  },
  {
    keys: ['commission', 'custom', 'order', 'request', 'hire', 'paint', 'portrait', 'mural', 'piece'],
    response: "Mudra is open for personal portrait commissions, corporate murals, and custom paintings! She handles every project personally and takes a limited number of commissions per quarter. You can start a commission directly through the Services page or submit details on our Contact page."
  },
  {
    keys: ['medium', 'material', 'charcoal', 'oil', 'pencil', 'watercolor', 'watercolour', 'acrylic', 'graphite'],
    response: "Mudra works primarily with four mediums:\n1. Oil on Canvas (rich textured paintings like 'Golden Dusk')\n2. Charcoal & Pencil (graphite studies like 'The Old Elder')\n3. Watercolours (shore and landscape studies)\n4. Acrylics (layered works like 'Into the Canopy')."
  },
  {
    keys: ['exhibition', 'show', 'gallery', 'arthaus', 'ahmedabad', 'exhibit'],
    response: "Mudra's works have been displayed in several exhibitions:\n• 2026: Solo Exhibition 'Shades of Paper & Light' at Arthaus, Surat\n• 2025: Group Exhibition 'Form & Texture' at Kala Darshan Gallery, Ahmedabad\n• 2024: Group Exhibition 'The Pencil's Weight' by Surat Fine Arts Association."
  },
  {
    keys: ['price', 'rate', 'cost', 'fee', 'charge', 'much', 'buy', 'purchase'],
    response: "Original drawings and commissioned portraits are priced based on medium complexity, size, and detailing. For specific rates or quotes on custom sketches, please drop a note via our Contact form, and she will get back to you within 48 hours."
  },
  {
    keys: ['contact', 'email', 'phone', 'whatsapp', 'instagram', 'insta', 'message', 'reach', 'hello', 'talk'],
    response: "You can reach Mudra Tailor directly via:\n• Email: artmystery31@gmail.com\n• WhatsApp/Phone: +91 99999 99999\n• Instagram: @mudratailor.art\nAlternatively, you can fill out the form on our Contact page."
  },
  {
    keys: ['location', 'where', 'studio', 'city', 'address', 'surat', 'gujarat', 'india'],
    response: "Mudra Tailor's art studio is located in Surat, Gujarat, India. While she works from Surat, her artworks are collected globally and can be shipped worldwide."
  },
  {
    keys: ['artwork', 'painting', 'gallery', 'collection', 'pieces', 'canopy', 'dusk', 'elder'],
    response: "Mudra's collection features works like 'Golden Dusk' (oil study), 'The Old Elder' (charcoal), and 'Into the Canopy' (acrylic). You can view the full catalog, filter by categories, and request details on individual pieces directly on our Gallery page!"
  }
];

function getBotResponse(msg: string): string {
  const norm = msg.toLowerCase();
  for (const item of KNOWLEDGE) {
    if (item.keys.some(k => norm.includes(k))) {
      return item.response;
    }
  }
  return "I am AEON, Mudra Tailor's studio assistant. I can only answer questions related to Mudra's artworks, commissions, services, and exhibitions. For off-topic or general queries, you can contact Mudra directly at artmystery31@gmail.com! Let me know if you would like details on her sketches or paintings.";
}

// AEON logo: overlapping circles (user image 1)
const AeonLogo = ({ style }: { style?: React.CSSProperties }) => (
  <svg style={style} viewBox="0 0 100 100" fill="none" stroke="var(--charcoal)" strokeWidth="9">
    <circle cx="38" cy="38" r="28" />
    <circle cx="62" cy="62" r="28" />
  </svg>
);

// Chatbot button icon: smiley with headphones (user image 2)
const ChatIcon = () => (
  <svg style={{ width: '32px', height: '32px' }} viewBox="0 0 100 100" fill="currentColor">
    {/* Headphone Arch */}
    <path d="M15 50 A 35 35 0 0 1 85 50" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
    {/* Headphone Cups */}
    <rect x="8" y="42" width="10" height="22" rx="5" />
    <rect x="82" y="42" width="10" height="22" rx="5" />
    {/* Face Bubble */}
    <rect x="23" y="32" width="54" height="46" rx="10" />
    {/* Speech pointer */}
    <polygon points="50,78 43,86 57,86" />
    {/* Eyes */}
    <circle cx="41" cy="51" r="3.5" fill="var(--paper-bg)" />
    <circle cx="59" cy="51" r="3.5" fill="var(--paper-bg)" />
    {/* Smile */}
    <path d="M40 60 Q 50 67 60 60" fill="none" stroke="var(--paper-bg)" strokeWidth="4" strokeLinecap="round" />
  </svg>
);

async function fetchChatbotReply(userMessage: string): Promise<string> {
  // Never bundle LLM API keys (e.g. VITE_GROQ_API_KEY) into client-side code.
  // If you add a server-side proxy later, call that endpoint here instead.
  return getBotResponse(userMessage);
}

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { id: 1, sender: 'bot', text: "Hi, I'm AEON, Mudra's studio assistant! Ask me anything about Mudra's drawings, paintings, portrait commissions, or exhibitions." }
  ]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  useEffect(() => {
    if (open) {
      gsap.fromTo(widgetRef.current,
        { opacity: 0, scale: 0.9, y: 20 },
        { opacity: 1, scale: 1, y: 0, duration: 0.3, ease: 'power2.out' }
      );
    }
  }, [open]);

  async function handleSend(text: string) {
    if (!text.trim()) return;

    const userMsg: Message = { id: Date.now(), sender: 'user', text };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setTyping(true);

    try {
      const reply = await fetchChatbotReply(text);
      setMessages(prev => [...prev, { id: Date.now() + 1, sender: 'bot', text: reply }]);
    } catch {
      const reply = getBotResponse(text);
      setMessages(prev => [...prev, { id: Date.now() + 1, sender: 'bot', text: reply }]);
    } finally {
      setTyping(false);
    }
  }

  return (
    <div style={{ position: 'fixed', bottom: '2rem', right: '2rem', zIndex: 8000, fontFamily: 'var(--font-sans)' }}>
      {/* CHAT WINDOW */}
      {open && (
        <div 
          ref={widgetRef}
          className="sketch-border sketch-shadow"
          style={{
            position: 'absolute',
            bottom: '4.5rem',
            right: 0,
            width: '350px',
            height: '460px',
            backgroundColor: 'var(--paper-bg)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            borderRadius: '12px 12px 12px 12px',
          }}
        >
          {/* Header */}
          <div 
            style={{
              padding: '0.8rem 1rem',
              backgroundColor: 'var(--paper-bg-dark)',
              borderBottom: '2px solid var(--pencil-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <AeonLogo style={{ width: '26px', height: '26px' }} />
              <div>
                <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem', fontWeight: 700, color: 'var(--charcoal)', lineHeight: 1 }}>AEON</h4>
                <span style={{ fontSize: '0.65rem', color: 'var(--pencil-gray)', letterSpacing: '0.05em', textTransform: 'uppercase', fontWeight: 500 }}>Studio Assistant</span>
              </div>
            </div>
            <button 
              onClick={() => setOpen(false)}
              style={{
                background: 'none',
                border: 'none',
                fontSize: '1.2rem',
                color: 'var(--charcoal)',
                cursor: 'pointer',
                lineHeight: 1,
                padding: '0.2rem'
              }}
            >
              ✕
            </button>
          </div>

          {/* Messages area */}
          <div 
            className="notebook-lines"
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '1.2rem 1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
              backgroundColor: 'var(--paper-bg)',
            }}
          >
            {messages.map((m) => (
              <div 
                key={m.id} 
                style={{
                  alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '82%',
                  display: 'flex',
                  flexDirection: 'column'
                }}
              >
                <div 
                  className={m.sender === 'user' ? 'sketch-border-sm' : 'sketch-border-sm'}
                  style={{
                    backgroundColor: m.sender === 'user' ? 'var(--pencil-border)' : 'var(--paper-bg-dark)',
                    color: m.sender === 'user' ? 'var(--paper-bg)' : 'var(--charcoal)',
                    padding: '0.6rem 0.8rem',
                    fontSize: '0.82rem',
                    lineHeight: '1.45',
                    borderRadius: m.sender === 'user' 
                      ? '12px 12px 2px 12px' 
                      : '12px 12px 12px 2px',
                    boxShadow: '2px 2px 0px 0px rgba(0,0,0,0.05)',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {m.text}
                </div>
              </div>
            ))}

            {/* Typing indicator */}
            {typing && (
              <div style={{ alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.4rem 0.8rem', backgroundColor: 'var(--paper-bg-dark)', borderRadius: '12px', border: '1px solid var(--pencil-border)' }}>
                <span className="dot" style={{ width: '4px', height: '4px', background: 'var(--charcoal)', borderRadius: '50%', display: 'inline-block', animation: 'blink 1.4s infinite' }} />
                <span className="dot" style={{ width: '4px', height: '4px', background: 'var(--charcoal)', borderRadius: '50%', display: 'inline-block', animation: 'blink 1.4s infinite 0.2s' }} />
                <span className="dot" style={{ width: '4px', height: '4px', background: 'var(--charcoal)', borderRadius: '50%', display: 'inline-block', animation: 'blink 1.4s infinite 0.4s' }} />
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick suggestions */}
          <div style={{ padding: '0.5rem', display: 'flex', gap: '0.4rem', overflowX: 'auto', backgroundColor: 'var(--paper-bg)', borderTop: '1px solid var(--soft-beige)', scrollbarWidth: 'none' }}>
            {[
              { label: 'Commission portrait?', text: 'How do I commission a portrait?' },
              { label: 'Art Mediums', text: 'What mediums do you paint with?' },
              { label: 'Exhibitions', text: 'Where have you exhibited?' },
              { label: 'Direct Contact', text: 'How do I contact Mudra directly?' }
            ].map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(q.text)}
                style={{
                  whiteSpace: 'nowrap',
                  fontSize: '0.72rem',
                  padding: '0.3rem 0.6rem',
                  backgroundColor: 'var(--paper-bg-dark)',
                  border: '1.2px solid var(--pencil-border)',
                  borderRadius: '15px',
                  color: 'var(--charcoal)',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  fontWeight: 500,
                  transition: 'background-color 0.2s',
                }}
                onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--soft-beige)')}
                onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'var(--paper-bg-dark)')}
              >
                {q.label}
              </button>
            ))}
          </div>

          {/* Input form */}
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(input);
            }}
            style={{
              padding: '0.8rem',
              borderTop: '2px solid var(--pencil-border)',
              backgroundColor: 'var(--paper-bg-dark)',
              display: 'flex',
              gap: '0.6rem'
            }}
          >
            <input 
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask AEON about Mudra..."
              style={{
                flex: 1,
                padding: '0.5rem 0.8rem',
                fontSize: '0.82rem',
                border: '1.5px solid var(--pencil-border)',
                backgroundColor: 'var(--paper-bg)',
                color: 'var(--charcoal)',
                outline: 'none',
                fontFamily: 'inherit'
              }}
              className="sketch-border-sm"
            />
            <button 
              type="submit"
              style={{
                padding: '0.5rem 1rem',
                fontSize: '0.82rem',
                backgroundColor: 'var(--pencil-border)',
                color: 'var(--paper-bg)',
                border: 'none',
                cursor: 'pointer',
                fontFamily: 'var(--font-serif)',
                fontWeight: 700
              }}
              className="sketch-border-sm"
            >
              Send
            </button>
          </form>
        </div>
      )}

      {/* LAUNCHER BUTTON */}
      <button 
        onClick={() => setOpen(v => !v)}
        className="sketch-border sketch-shadow-hover"
        style={{
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          backgroundColor: 'var(--pencil-border)',
          color: 'var(--paper-bg)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          border: '2px solid var(--pencil-border)',
          outline: 'none'
        }}
      >
        <ChatIcon />
      </button>

      <style>{`
        @keyframes blink {
          0% { opacity: 0.2; }
          20% { opacity: 1; }
          100% { opacity: 0.2; }
        }
      `}</style>
    </div>
  );
}
