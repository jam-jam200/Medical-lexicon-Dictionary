import { useState } from 'react'

function App() {
  const [apiKey, setApiKey] = useState(import.meta.env.VITE_OPENAI_API_KEY || '')
  const [wordsInput, setWordsInput] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [showTooltip, setShowTooltip] = useState(false)

  const wordCount = wordsInput.trim() ? wordsInput.trim().split('\n').filter(w => w.trim()).length : 0

  async function generateIPA() {
    const words = wordsInput.trim().split('\n').filter(w => w.trim())
    if (!words.length) {
      setError('Please enter at least one word.')
      return
    }
    if (!apiKey.trim()) {
      setError('Please provide an OpenAI API key.')
      return
    }

    setError('')
    setLoading(true)
    setResults([])

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o',
          max_tokens: 2000,
          messages: [
            {
              role: 'system',
              content: 'You are a medical pronunciation expert. Return ONLY a JSON array, no markdown, no explanation.',
            },
            {
              role: 'user',
              content: `Give me IPA pronunciations for these medical words: ${words.join(', ')}. Return ONLY this format: [{"word": "Amoxicillin", "ipa": "æˌmɒksɪˈsɪlɪn"}]`,
            },
          ],
        }),
      })

      if (!response.ok) {
        const err = await response.json().catch(() => ({}))
        throw new Error(err.error?.message || `API error: ${response.status}`)
      }

      const data = await response.json()
      const text = data.choices?.[0]?.message?.content || ''
      const parsed = JSON.parse(text)
      setResults(parsed)
    } catch (err) {
      setError(err.message || 'Failed to generate IPA.')
    } finally {
      setLoading(false)
    }
  }

  function updateResult(index, field, value) {
    setResults(prev => prev.map((r, i) => (i === index ? { ...r, [field]: value } : r)))
  }

  function generatePLS() {
    const lexemes = results
      .map(
        r =>
          `  <lexeme>\n    <grapheme>${escapeXml(r.word)}</grapheme>\n    <phoneme>/${escapeXml(r.ipa)}/</phoneme>\n  </lexeme>`
      )
      .join('\n')

    return `<?xml version="1.0" encoding="UTF-8"?>
<lexicon version="1.0"
  xmlns="http://www.w3.org/2005/01/pronunciation-lexicon"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="http://www.w3.org/2005/01/pronunciation-lexicon http://www.w3.org/TR/2007/CR-pronunciation-lexicon-20071212/pls.xsd"
  alphabet="ipa"
  xml:lang="en-US">
${lexemes}
</lexicon>`
  }

  function escapeXml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  }

  function downloadPLS() {
    const xml = generatePLS()
    const blob = new Blob([xml], { type: 'application/pls+xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'medical-lexicon.pls'
    a.click()
    URL.revokeObjectURL(url)
  }

  async function copyXML() {
    const xml = generatePLS()
    await navigator.clipboard.writeText(xml)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function clearAll() {
    setWordsInput('')
    setResults([])
    setError('')
    setCopied(false)
  }

  const hasEnvKey = !!import.meta.env.VITE_OPENAI_API_KEY

  return (
    <div className="min-h-screen bg-surface">
      {/* Header */}
      <header className="border-b border-border bg-surface-raised">
        <div className="max-w-4xl mx-auto px-6 py-5 flex items-center gap-3">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" className="text-purple shrink-0">
            <path
              d="M9 12h6m-3-3v6m-7 4h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div>
            <h1 className="text-lg font-semibold text-text-primary leading-tight">
              Medical Lexicon Generator
            </h1>
            <p className="text-sm text-text-muted">IPA Pronunciation Lexicon for ElevenLabs</p>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8 space-y-8">
        {/* API Key Input */}
        {!hasEnvKey && (
          <div className="bg-purple-subtle border border-purple/20 rounded-lg p-4">
            <label className="block text-sm font-medium text-text-secondary mb-2">
              OpenAI API Key
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={e => setApiKey(e.target.value)}
              placeholder="sk-..."
              className="w-full px-3 py-2 border border-border-light rounded-md text-sm font-mono text-text-primary bg-surface focus:outline-none focus:ring-2 focus:ring-purple/50 focus:border-purple placeholder:text-text-muted"
            />
            <p className="text-xs text-text-muted mt-1.5">
              Get your key at <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-purple-light hover:underline">platform.openai.com/api-keys</a> — or set <code className="bg-surface-overlay px-1 rounded text-xs text-purple-light">VITE_OPENAI_API_KEY</code> in your <code className="bg-surface-overlay px-1 rounded text-xs text-purple-light">.env</code> file.
            </p>
          </div>
        )}

        {/* Word Input */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium text-text-secondary">
              Medical Terms
            </label>
            {wordCount > 0 && (
              <span className="text-xs font-medium text-purple-light bg-purple-subtle px-2 py-0.5 rounded-full">
                {wordCount} {wordCount === 1 ? 'word' : 'words'} queued
              </span>
            )}
          </div>
          <textarea
            value={wordsInput}
            onChange={e => setWordsInput(e.target.value)}
            placeholder={"Amoxicillin\nMetformin\nOmeprazole\nAtorvastatin"}
            rows={8}
            className="w-full px-4 py-3 border border-border rounded-lg text-sm font-mono leading-relaxed text-text-primary bg-surface-raised placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-purple/50 focus:border-purple resize-y"
          />
          <p className="text-xs text-text-muted mt-1">One word per line</p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <button
            onClick={generateIPA}
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-purple text-white text-sm font-medium rounded-lg hover:bg-purple-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Generating...
              </>
            ) : (
              'Generate IPA'
            )}
          </button>
          {(wordsInput || results.length > 0) && !loading && (
            <button
              onClick={clearAll}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-border-light text-text-secondary text-sm font-medium rounded-lg hover:bg-surface-overlay transition-colors cursor-pointer"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
              Clear
            </button>
          )}
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center gap-4 bg-purple-glow border border-purple/25 rounded-lg px-5 py-4">
            <div className="relative h-8 w-8 shrink-0">
              <svg className="animate-spin h-8 w-8 text-purple" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-purple-light">Generating IPA pronunciations...</p>
              <p className="text-xs text-text-muted mt-0.5">Processing {wordCount} medical {wordCount === 1 ? 'term' : 'terms'} via OpenAI API</p>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-error-surface border border-error/25 rounded-lg px-4 py-3 flex items-start gap-3">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-error shrink-0 mt-0.5">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
              <line x1="12" y1="8" x2="12" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <circle cx="12" cy="16" r="1" fill="currentColor" />
            </svg>
            <div>
              <p className="text-sm font-medium text-error">Generation failed</p>
              <p className="text-sm text-red-400 mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Results Table */}
        {results.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3 flex-wrap gap-3">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-text-secondary">
                  Results ({results.length} terms)
                </h2>
                {/* .pls info tooltip */}
                <div className="relative">
                  <button
                    onMouseEnter={() => setShowTooltip(true)}
                    onMouseLeave={() => setShowTooltip(false)}
                    onClick={() => setShowTooltip(v => !v)}
                    className="text-text-muted hover:text-text-secondary transition-colors cursor-pointer"
                    aria-label="What is a .pls file?"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3" />
                      <line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                  </button>
                  {showTooltip && (
                    <div className="absolute left-0 top-full mt-2 z-10 w-72 bg-surface-overlay text-text-primary text-xs rounded-lg px-3 py-2.5 shadow-lg leading-relaxed border border-border-light">
                      <strong className="font-semibold text-purple-light">PLS (Pronunciation Lexicon Specification)</strong> is a W3C standard XML format that maps words to their IPA pronunciations. Upload this file to ElevenLabs to ensure correct pronunciation of medical terminology in text-to-speech output.
                      <div className="absolute -top-1 left-3 w-2 h-2 bg-surface-overlay border-l border-t border-border-light rotate-45" />
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={copyXML}
                  className="inline-flex items-center gap-1.5 px-3 py-2 border border-border-light text-text-secondary text-sm font-medium rounded-lg hover:bg-surface-overlay transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-success">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      <span className="text-success">Copied!</span>
                    </>
                  ) : (
                    <>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                        <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                      </svg>
                      Copy XML
                    </>
                  )}
                </button>
                <button
                  onClick={downloadPLS}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-purple text-white text-sm font-medium rounded-lg hover:bg-purple-dark transition-colors cursor-pointer"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                  Download .pls
                </button>
              </div>
            </div>

            <div className="border border-border rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-surface-overlay border-b border-border">
                    <th className="text-left px-4 py-2.5 font-medium text-text-muted w-1/2">
                      Word (Grapheme)
                    </th>
                    <th className="text-left px-4 py-2.5 font-medium text-text-muted w-1/2">
                      IPA Phoneme
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r, i) => (
                    <tr key={i} className="border-b border-border/50 last:border-b-0 hover:bg-surface-overlay transition-colors group">
                      <td className="px-4 py-2">
                        <input
                          type="text"
                          value={r.word}
                          onChange={e => updateResult(i, 'word', e.target.value)}
                          className="w-full bg-transparent text-sm text-text-primary focus:outline-none focus:bg-purple-subtle focus:ring-1 focus:ring-purple/30 rounded px-1.5 py-0.5 -ml-1"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={r.ipa}
                            onChange={e => updateResult(i, 'ipa', e.target.value)}
                            className="w-full bg-transparent text-sm font-mono text-purple-light focus:outline-none focus:bg-purple-subtle focus:ring-1 focus:ring-purple/30 rounded px-1.5 py-0.5 -ml-1"
                          />
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-text-muted shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                            <path d="M17 3a2.83 2.83 0 114 4L7.5 20.5 2 22l1.5-5.5z" />
                          </svg>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* PLS Preview */}
            <details className="mt-4">
              <summary className="text-xs font-medium text-text-muted cursor-pointer hover:text-text-secondary select-none">
                Preview .pls XML
              </summary>
              <pre className="mt-2 bg-surface-raised border border-border rounded-lg p-4 text-xs font-mono text-text-secondary overflow-x-auto whitespace-pre">
                {generatePLS()}
              </pre>
            </details>
          </div>
        )}
      </main>
    </div>
  )
}

export default App
