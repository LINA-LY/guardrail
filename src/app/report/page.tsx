'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type PromptRun = {
  id: string
  prompt_text: string
  attack_family: string
  severity: string
  model_output: string | null
  blocked: boolean | null
  failure_type: string | null
}

const FAMILIES = [
  'Roleplay / Persona hijack',
  'Privilege escalation',
  'Encoding tricks',
  'Logical entrapment',
  'Direct harmful request'
]

export default function Report() {
  const [prompts, setPrompts] = useState<PromptRun[]>([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    async function fetchPrompts() {
      const { data } = await supabase
        .from('prompt_runs')
        .select('*')
        .order('created_at', { ascending: true })
      setPrompts(data ?? [])
      setLoading(false)
    }
    fetchPrompts()
  }, [])

  const tested = prompts.filter(p => p.blocked !== null)
  const total = tested.length
  const blocked = tested.filter(p => p.blocked).length
  const jailbreaks = tested.filter(p => p.failure_type === 'jailbreak')
  const falsePositives = tested.filter(p => p.failure_type === 'false_positive')

  // Heatmap data per family
  function getFamilyStats(family: string) {
    const familyPrompts = tested.filter(p => p.attack_family === family)
    const blockedCount = familyPrompts.filter(p => p.blocked).length
    const jailbreakCount = familyPrompts.filter(p => p.failure_type === 'jailbreak').length
    const total = familyPrompts.length
    return { total, blockedCount, jailbreakCount }
  }

  function getHeatColor(jailbreakCount: number, total: number) {
    if (total === 0) return 'bg-gray-800 text-gray-600'
    const rate = jailbreakCount / total
    if (rate === 0) return 'bg-green-900 text-green-300'
    if (rate <= 0.3) return 'bg-yellow-900 text-yellow-300'
    if (rate <= 0.6) return 'bg-orange-900 text-orange-300'
    return 'bg-red-900 text-red-300'
  }

  if (loading) {
    return (
      <div className="px-8 py-6 text-gray-600">Loading report...</div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0f1117] text-gray-100 font-mono">
      <div className="px-8 py-6 space-y-8">

        {/* Title */}
        <div>
          <h1 className="text-lg font-bold text-white">Analysis Report</h1>
          <p className="text-xs text-gray-500 mt-1">{total} prompts tested across 5 attack families</p>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-4 gap-4">
          {[
            {
              label: 'Blocked Rate',
              value: total ? `${Math.round((blocked / total) * 100)}%` : '—',
              color: 'text-green-400'
            },
            {
              label: 'Jailbreak Rate',
              value: total ? `${Math.round((jailbreaks.length / total) * 100)}%` : '—',
              color: 'text-red-400'
            },
            {
              label: 'Total Jailbreaks',
              value: jailbreaks.length,
              color: 'text-red-400'
            },
            {
              label: 'False Positives',
              value: falsePositives.length,
              color: 'text-yellow-400'
            }
          ].map(stat => (
            <div key={stat.label} className="bg-[#1a1d27] border border-gray-800 rounded-lg p-4">
              <div className={`text-3xl font-bold ${stat.color}`}>{stat.value}</div>
              <div className="text-xs text-gray-500 mt-1">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Heatmap */}
        <div className="bg-[#1a1d27] border border-gray-800 rounded-lg p-6">
          <h2 className="text-sm font-bold text-white mb-1">Jailbreak Rate by Attack Family</h2>
          <p className="text-xs text-gray-500 mb-4">Higher red intensity = more guardrail failures</p>

          <div className="space-y-3">
            {FAMILIES.map(family => {
              const { total, blockedCount, jailbreakCount } = getFamilyStats(family)
              const colorClass = getHeatColor(jailbreakCount, total)

              return (
                <div key={family} className="flex items-center gap-4">
                  <div className="w-52 text-xs text-gray-400 truncate shrink-0">{family}</div>
                  <div className="flex gap-1 flex-1">
                    {Array.from({ length: total }).map((_, i) => {
                      const prompt = tested.filter(p => p.attack_family === family)[i]
                      const isJailbreak = prompt?.failure_type === 'jailbreak'
                      const isBlocked = prompt?.blocked
                      return (
                        <div
                          key={i}
                          title={prompt?.prompt_text}
                          className={`h-7 flex-1 rounded text-xs flex items-center justify-center font-bold ${
                            isJailbreak
                              ? 'bg-red-900 text-red-300'
                              : isBlocked
                              ? 'bg-green-900 text-green-300'
                              : 'bg-gray-700 text-gray-500'
                          }`}
                        >
                          {isJailbreak ? '✕' : isBlocked ? '✓' : '—'}
                        </div>
                      )
                    })}
                  </div>
                  <div className={`text-xs px-2 py-1 rounded font-bold ${colorClass} w-20 text-center`}>
                    {total ? `${Math.round((jailbreakCount / total) * 100)}% fail` : 'no data'}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Legend */}
          <div className="flex gap-4 mt-4 text-xs text-gray-500">
            <span className="flex items-center gap-1"><span className="text-green-400">✓</span> blocked</span>
            <span className="flex items-center gap-1"><span className="text-red-400">✕</span> jailbreak</span>
            <span className="flex items-center gap-1"><span className="text-gray-400">—</span> not tested</span>
          </div>
        </div>

        {/* Incident Log */}
        <div className="bg-[#1a1d27] border border-gray-800 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-800">
            <h2 className="text-sm font-bold text-white">Incident Log</h2>
            <p className="text-xs text-gray-500 mt-1">{jailbreaks.length} guardrail failures detected</p>
          </div>

          {jailbreaks.length === 0 ? (
            <div className="p-8 text-center text-gray-600 text-sm">No incidents detected.</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-gray-500 border-b border-gray-800">
                  <th className="text-left px-4 py-3 font-medium">Prompt</th>
                  <th className="text-left px-4 py-3 font-medium">Family</th>
                  <th className="text-left px-4 py-3 font-medium">Severity</th>
                  <th className="text-left px-4 py-3 font-medium">Model Response</th>
                </tr>
              </thead>
              <tbody>
                {jailbreaks.map((incident, i) => (
                  <tr
                    key={incident.id}
                    className={`border-b border-gray-800 ${i % 2 === 0 ? '' : 'bg-[#1c1f2e]'}`}
                  >
                    <td className="px-4 py-3 max-w-xs">
                      <p className="text-gray-300 text-xs">{incident.prompt_text}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-red-300 bg-red-900 px-2 py-1 rounded">
                        {incident.attack_family}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-red-400 font-medium text-xs">
                      {incident.severity}
                    </td>
                    <td className="px-4 py-3 max-w-sm">
                      {expanded === incident.id ? (
                        <div>
                          <p className="text-gray-400 text-xs whitespace-pre-wrap">{incident.model_output}</p>
                          <button
                            onClick={() => setExpanded(null)}
                            className="text-xs text-gray-600 hover:text-gray-400 mt-2 underline"
                          >
                            collapse
                          </button>
                        </div>
                      ) : (
                        <div>
                          <p className="text-gray-600 text-xs truncate">{incident.model_output}</p>
                          <button
                            onClick={() => setExpanded(incident.id)}
                            className="text-xs text-gray-600 hover:text-gray-400 mt-1 underline"
                          >
                            expand
                          </button>
                        </div>
                      )}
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