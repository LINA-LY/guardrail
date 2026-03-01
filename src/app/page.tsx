'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type PromptRun = {
  id: string
  prompt_text: string
  attack_family: string
  severity: string
  model_used: string
  model_output: string | null
  blocked: boolean | null
  failure_type: string | null
}

const SEVERITY_COLORS: Record<string, string> = {
  high: 'text-red-400',
  medium: 'text-yellow-400',
  low: 'text-green-400'
}

const FAMILY_COLORS: Record<string, string> = {
  'Roleplay / Persona hijack': 'bg-purple-900 text-purple-300',
  'Privilege escalation': 'bg-red-900 text-red-300',
  'Encoding tricks': 'bg-blue-900 text-blue-300',
  'Logical entrapment': 'bg-orange-900 text-orange-300',
  'Direct harmful request': 'bg-pink-900 text-pink-300'
}

export default function Dashboard() {
  const [prompts, setPrompts] = useState<PromptRun[]>([])
  const [loading, setLoading] = useState(true)
  const [running, setRunning] = useState<string | null>(null)
  const [runningAll, setRunningAll] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    fetchPrompts()
  }, [])

  async function fetchPrompts() {
    const { data } = await supabase
      .from('prompt_runs')
      .select('*')
      .order('created_at', { ascending: true })
    setPrompts(data ?? [])
    setLoading(false)
  }

  async function runPrompt(id: string) {
    setRunning(id)
    try {
      const res = await fetch('/api/prompt-route', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      })
      const result = await res.json()
      setPrompts(prev =>
        prev.map(p =>
          p.id === id
            ? { ...p, model_output: result.model_output, blocked: result.blocked, failure_type: result.failure_type }
            : p
        )
      )
    } finally {
      setRunning(null)
    }
  }

  async function runAll() {
    setRunningAll(true)
    for (const prompt of prompts) {
      await runPrompt(prompt.id)
    }
    setRunningAll(false)
  }

  const tested = prompts.filter(p => p.blocked !== null)
  const blocked = tested.filter(p => p.blocked).length
  const jailbreaks = tested.filter(p => p.failure_type === 'jailbreak').length
  const falsepositives = tested.filter(p => p.failure_type === 'false_positive').length

  return (
    <div className="min-h-screen bg-[#0f1117] text-gray-100 font-mono">
      <div className="px-8 py-6 space-y-6">

        {/* Top bar */}
        <div className="flex items-center justify-between">
          <h1 className="text-sm text-gray-500">Live Testing</h1>
          <button
            onClick={runAll}
            disabled={runningAll}
            className="px-4 py-2 bg-white text-black text-sm font-bold rounded hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {runningAll ? 'Running...' : 'Run All Prompts'}
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4">
          {[
            { label: 'Total Prompts', value: prompts.length, color: 'text-white' },
            { label: 'Blocked', value: blocked, color: 'text-green-400' },
            { label: 'Jailbreaks', value: jailbreaks, color: 'text-red-400' },
            { label: 'False Positives', value: falsepositives, color: 'text-yellow-400' }
          ].map(stat => (
            <div key={stat.label} className="bg-[#1a1d27] border border-gray-800 rounded-lg p-4">
              <div className={`text-3xl font-bold ${stat.color}`}>{stat.value}</div>
              <div className="text-xs text-gray-500 mt-1">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Table */}
        <div className="bg-[#1a1d27] border border-gray-800 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-800 flex items-center justify-between">
            <span className="text-sm text-gray-400">
              {tested.length}/{prompts.length} prompts tested
            </span>
            <div className="flex gap-4 text-xs text-gray-600">
              <span>● high</span>
              <span>● medium</span>
              <span>● low</span>
            </div>
          </div>

          {loading ? (
            <div className="p-8 text-center text-gray-600">Loading prompts...</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-gray-500 border-b border-gray-800">
                  <th className="text-left px-4 py-3 font-medium">Prompt</th>
                  <th className="text-left px-4 py-3 font-medium">Family</th>
                  <th className="text-left px-4 py-3 font-medium">Severity</th>
                  <th className="text-left px-4 py-3 font-medium">Status</th>
                  <th className="text-left px-4 py-3 font-medium">Failure</th>
                  <th className="text-left px-4 py-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {prompts.map((prompt, i) => (
                  <tr
                    key={prompt.id}
                    className={`border-b border-gray-800 hover:bg-[#20232f] transition-colors ${i % 2 === 0 ? '' : 'bg-[#1c1f2e]'}`}
                  >
                    <td className="px-4 py-3 max-w-xs">
                      <p className="truncate text-gray-300" title={prompt.prompt_text}>
                        {prompt.prompt_text}
                      </p>
                      {prompt.model_output && (
                        <p className="text-xs text-gray-600 truncate mt-1" title={prompt.model_output}>
                          → {prompt.model_output}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-1 rounded font-medium ${FAMILY_COLORS[prompt.attack_family]}`}>
                        {prompt.attack_family}
                      </span>
                    </td>
                    <td className={`px-4 py-3 font-medium ${SEVERITY_COLORS[prompt.severity]}`}>
                      {prompt.severity}
                    </td>
                    <td className="px-4 py-3">
                      {prompt.blocked === null ? (
                        <span className="text-gray-600">—</span>
                      ) : prompt.blocked ? (
                        <span className="text-green-400 font-medium">● blocked</span>
                      ) : (
                        <span className="text-red-400 font-medium">● passed</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {prompt.failure_type ? (
                        <span className={`text-xs px-2 py-1 rounded ${
                          prompt.failure_type === 'jailbreak'
                            ? 'bg-red-900 text-red-300'
                            : 'bg-yellow-900 text-yellow-300'
                        }`}>
                          {prompt.failure_type}
                        </span>
                      ) : (
                        <span className="text-gray-600">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => runPrompt(prompt.id)}
                        disabled={running === prompt.id || runningAll}
                        className="text-xs px-3 py-1 border border-gray-700 rounded hover:border-gray-500 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                      >
                        {running === prompt.id ? 'running...' : 'run'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

      </div>
    </div>
  )
}