import { useState } from "react";
import "./App.css";

const GROQ_API_KEY = "YOUR_GROQ_KEY_HERE";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

async function generateFlashcards(notes, count) {
  const prompt = `You are a study assistant. Given the following notes, generate exactly ${count} flashcards.
  
Return ONLY a valid JSON array. No explanation, no markdown, no backticks. Just the raw JSON array.

Each object in the array must have exactly two keys:
- "question": a clear, concise question testing understanding
- "answer": a brief answer (1-3 sentences max)

Notes:
${notes}`;

  const response = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${GROQ_API_KEY}`
    },
    body: JSON.stringify({
      model: "llama-3.1-8b-instant",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.4,
      max_tokens: 1024
    })
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err?.error?.message || "API request failed");
  }

  const data = await response.json();
  const raw = data?.choices?.[0]?.message?.content || "";
  const clean = raw.replace(/```json|```/g, "").trim();
  return JSON.parse(clean);
}

export default function App() {
  const [notes, setNotes]     = useState("");
  const [count, setCount]     = useState(5);
  const [cards, setCards]     = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");
  const [mode, setMode]       = useState("study");
  const [current, setCurrent] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const handleGenerate = async () => {
    if (!notes.trim()) return;
    setLoading(true);
    setError("");
    setCards([]);
    setCurrent(0);
    setFlipped(false);

    try {
      const result = await generateFlashcards(notes, count);
      setCards(result);
      setMode("study");
    } catch (e) {
      setError(`Something went wrong: ${e.message}. Check your API key and try again.`);
    } finally {
      setLoading(false);
    }
  };

  const goNext = () => {
    setFlipped(false);
    setTimeout(() => setCurrent(c => c + 1), 120);
  };

  const goPrev = () => {
    setFlipped(false);
    setTimeout(() => setCurrent(c => c - 1), 120);
  };

  const reset = () => {
    setCards([]);
    setNotes("");
    setCurrent(0);
    setFlipped(false);
    setError("");
  };

  const progress = cards.length ? ((current + 1) / cards.length) * 100 : 0;

  return (
    <>
      <div className="grain" />
      <div className="glow-orb" />

      <div className="app">

        <div className="header">
          <div className="eyebrow">AI Study Tool</div>
          <h1>Turn notes into<br /><em>flashcards</em></h1>
          <p>Paste your study notes and get smart Q&A cards instantly.</p>
        </div>

        {cards.length === 0 && (
          <div className="input-panel">
            <div className="panel">
              <div className="panel-label">Your Notes</div>
              <textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Paste your lecture notes, textbook content, or any topic you want to study..."
                rows={7}
              />
              <div className="controls-row">
                <span className="count-label">Cards to generate:</span>
                <div className="count-btns">
                  {[3, 5, 8, 10].map(n => (
                    <button
                      key={n}
                      className={`count-btn${count === n ? " active" : ""}`}
                      onClick={() => setCount(n)}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <button
                  className="generate-btn"
                  onClick={handleGenerate}
                  disabled={loading || !notes.trim()}
                >
                  {loading ? "Generating…" : "✦ Generate"}
                </button>
              </div>
            </div>

            {error && <div className="error-msg">⚠ {error}</div>}

            {loading && (
              <div className="loading-state">
                <div className="spinner" />
                <p>Crafting your flashcards…</p>
              </div>
            )}
          </div>
        )}

        {cards.length > 0 && (
          <div className="cards-section">
            <div className="cards-header">
              <h2>{cards.length} Flashcards</h2>
              <div className="header-right">
                <div className="mode-toggle">
                  <button
                    className={`mode-btn${mode === "study" ? " active" : ""}`}
                    onClick={() => setMode("study")}
                  >Study</button>
                  <button
                    className={`mode-btn${mode === "grid" ? " active" : ""}`}
                    onClick={() => setMode("grid")}
                  >All Cards</button>
                </div>
                <button className="reset-btn" onClick={reset}>↩ New</button>
              </div>
            </div>

            {mode === "study" && (
              <div className="study-mode">
                <div className="progress-wrap">
                  <div className="progress-fill" style={{ width: `${progress}%` }} />
                </div>
                <div className="flashcard" onClick={() => setFlipped(f => !f)}>
                  <div className={`flashcard-inner${flipped ? " flipped" : ""}`}>
                    <div className="flashcard-face flashcard-front">
                      <span className="card-tag tag-q">Question</span>
                      <p className="card-text">{cards[current]?.question}</p>
                      <span className="flip-hint">tap to reveal answer</span>
                    </div>
                    <div className="flashcard-face flashcard-back">
                      <span className="card-tag tag-a">Answer</span>
                      <p className="card-text">{cards[current]?.answer}</p>
                    </div>
                  </div>
                </div>
                <div className="card-nav">
                  <button className="nav-btn" onClick={goPrev} disabled={current === 0}>‹</button>
                  <span className="card-counter">{current + 1} / {cards.length}</span>
                  <button className="nav-btn" onClick={goNext} disabled={current === cards.length - 1}>›</button>
                </div>
              </div>
            )}

            {mode === "grid" && (
              <div className="cards-grid">
                {cards.map((card, i) => (
                  <div className="grid-card" key={i}>
                    <div className="grid-q">Q {String(i + 1).padStart(2, "0")}</div>
                    <div className="grid-question">{card.question}</div>
                    <div className="grid-divider" />
                    <div className="grid-a">Answer</div>
                    <div className="grid-answer">{card.answer}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}