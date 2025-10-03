import React, { useState } from 'react';

function App() {
  const [resumeFile, setResumeFile] = useState(null);
  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);

    if (!resumeFile) {
      setError('Please select a resume file.');
      return;
    }
    if (!jobDescription.trim()) {
      setError('Please enter a job description.');
      return;
    }

    try {
      setLoading(true);
      const form = new FormData();
      form.append('resume', resumeFile);
      form.append('jobDescription', jobDescription);

      const res = await fetch('/api/analysis', {
        method: 'POST',
        body: form,
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Request failed with ${res.status}`);
      }

      const data = await res.json();
      setResult(data);
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const renderList = (items) => {
    if (!Array.isArray(items) || items.length === 0) return <p className="text-gray-500">None</p>;
    return (
      <ul className="list-disc pl-5 space-y-1">
        {items.map((it, idx) => (
          <li key={idx} className="text-sm">{typeof it === 'string' ? it : JSON.stringify(it)}</li>
        ))}
      </ul>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-3xl px-4 py-4">
          <h1 className="text-xl font-semibold">ATS Analyser</h1>
          <p className="text-sm text-gray-600">Analyse a resume against a job description.</p>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6">
        <form onSubmit={onSubmit} className="bg-white shadow-sm rounded-lg p-4 space-y-4">
          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-1">Resume (PDF/DOCX)</label>
            <input
              type="file"
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
              className="block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
            />
            <p className="mt-1 text-xs text-gray-500">PDF/DOCX recommended.</p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Job Description</label>
            <textarea
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              rows={8}
              className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              placeholder="Paste the job description here..."
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-60"
            >
              {loading ? 'Analysing…' : 'Analyse'}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => { setResumeFile(null); setJobDescription(''); setResult(null); setError(''); }}
              className="inline-flex items-center rounded-md bg-gray-100 px-3 py-2 text-sm hover:bg-gray-200"
            >
              Reset
            </button>
          </div>
        </form>

        {loading && (
          <div className="mt-6 text-sm text-gray-600">Processing… This may take a moment.</div>
        )}

        {result && (
          <section className="mt-6 bg-white shadow-sm rounded-lg p-4 space-y-4">
            <h2 className="text-lg font-semibold">Analysis Result</h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-md border p-3">
                <p className="text-sm text-gray-500">Overall Score</p>
                <p className="text-2xl font-bold">{result.overallScore ?? '—'}</p>
              </div>
              <div className="rounded-md border p-3">
                <p className="text-sm text-gray-500">Overall Grade</p>
                <p className="text-2xl font-bold">{result.overallGrade ?? '—'}</p>
              </div>
              <div className="rounded-md border p-3">
                <p className="text-sm text-gray-500">ATS Compatibility</p>
                <p className="text-2xl font-bold">{result.atsCompatibility ?? '—'}</p>
              </div>
            </div>

            {result.summary && (
              <div>
                <h3 className="text-sm font-semibold mb-1">Summary</h3>
                <p className="text-sm text-gray-700">{result.summary}</p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-md border p-3">
                <h3 className="text-sm font-semibold mb-2">Missing Keywords</h3>
                {renderList(result.missingKeywords)}
              </div>
              <div className="rounded-md border p-3">
                <h3 className="text-sm font-semibold mb-2">Suggestions</h3>
                {renderList(result.suggestions)}
              </div>
            </div>

            {Array.isArray(result.skillMatches) && result.skillMatches.length > 0 && (
              <div className="rounded-md border p-3">
                <h3 className="text-sm font-semibold mb-2">Skill Matches</h3>
                <div className="space-y-2">
                  {result.skillMatches.map((s, idx) => (
                    <div key={idx} className="flex items-center justify-between text-sm">
                      <span className="font-medium">{s.skill}</span>
                      <span className={`${s.present ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'} px-2 py-0.5 rounded`}>
                        {s.present ? 'Present' : 'Missing'}
                      </span>
                      <span className="text-gray-600">{typeof s.relevanceScore === 'number' ? `${s.relevanceScore}%` : '—'}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {Array.isArray(result.sectionAnalysis) && result.sectionAnalysis.length > 0 && (
              <div className="rounded-md border p-3">
                <h3 className="text-sm font-semibold mb-2">Section Analysis</h3>
                <div className="space-y-2">
                  {result.sectionAnalysis.map((sec, idx) => (
                    <div key={idx} className="border rounded p-2 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{sec.sectionName}</span>
                        <span className="text-gray-600">{typeof sec.score === 'number' ? `${sec.score}%` : '—'}</span>
                      </div>
                      {sec.feedback && <p className="text-gray-700 mt-1">{sec.feedback}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-md border p-3">
                <h3 className="text-sm font-semibold mb-1">Experience Match</h3>
                <p className="text-lg">{result.experienceMatch ?? '—'}%</p>
              </div>
              <div className="rounded-md border p-3">
                <h3 className="text-sm font-semibold mb-1">Education Match</h3>
                <p className="text-lg">{result.educationMatch ?? '—'}%</p>
              </div>
              <div className="rounded-md border p-3">
                <h3 className="text-sm font-semibold mb-1">Strengths</h3>
                {renderList(result.strengths)}
              </div>
            </div>

            {Array.isArray(result.redFlags) && result.redFlags.length > 0 && (
              <div className="rounded-md border p-3">
                <h3 className="text-sm font-semibold mb-2">Red Flags</h3>
                {renderList(result.redFlags)}
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="mx-auto max-w-3xl px-4 py-10 text-center text-xs text-gray-500">
        Built with React + Tailwind + NestJS
      </footer>
    </div>
  );
}

export default App;
