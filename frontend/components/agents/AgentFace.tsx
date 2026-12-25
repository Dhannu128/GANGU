import { useId, type ReactNode } from 'react'
import type { AgentId } from '@/lib/agents'

// One illustrated character per agent. The same face appears on the landing
// page and in the order screen's progress panel, so people can recognise who
// is working. Eyes are closed while an agent waits and open while it works.

export type AgentFaceState = 'idle' | 'waiting' | 'working' | 'done'

interface Character {
  disc: string
  top: string
  skin: string
  shade: string
  cap: string
  brow: string
  moustache?: boolean
  back?: ReactNode
  neck?: ReactNode
  hair?: ReactNode
  extra?: ReactNode
  prop?: ReactNode
}

const CHARACTERS: Record<AgentId, Character> = {
  intent: {
    disc: '#BFE6DF', top: '#0F766E', skin: '#E8B48A', shade: '#D39A6E', cap: '#2A1D22', brow: '#2A1D22',
    back: <><path d="M37 54C34 22 86 22 83 54L86 78H34Z" fill="#2A1D22"/><circle cx="60" cy="19" r="10" fill="#2A1D22"/></>,
    neck: <><path d="M48 88L60 102L72 88" fill="none" stroke="#BFE6DF" strokeWidth="4" strokeLinecap="round"/></>,
    hair: <><path d="M39 52C38 28 82 28 81 52C76 42 68 37 57 37C49 37 42 43 39 52Z" fill="#2A1D22"/></>,
    extra: <><path d="M36 56C36 24 84 24 84 56" fill="none" stroke="#fff" strokeWidth="5"/><rect x="31" y="50" width="11" height="18" rx="5.5" fill="#134E4A"/><rect x="78" y="50" width="11" height="18" rx="5.5" fill="#134E4A"/><path d="M84 66C84 76 76 79 69 78" fill="none" stroke="#134E4A" strokeWidth="3" strokeLinecap="round"/></>,
    prop: <><path d="M80 80h28a7 7 0 0 1 7 7v12a7 7 0 0 1-7 7H95l-9 8v-8h-6a7 7 0 0 1-7-7V87a7 7 0 0 1 7-7z" fill="#fff"/><path d="M83 90v6M89 87v12M95 84.5v17M101 88v10M107 91v4" stroke="#134E4A" strokeWidth="3.4" strokeLinecap="round"/></>,
  },
  plan: {
    disc: '#F6D9A8', top: '#B45309', skin: '#DDA274', shade: '#C4875A', cap: '#C9C3C6', brow: '#9A9095',
    back: <><circle cx="60" cy="24" r="11" fill="#C9C3C6"/></>,
    neck: <><path d="M30 120C32 100 52 92 88 88C98 94 101 106 102 120Z" fill="#D97B2E"/><path d="M30 120C32 100 52 92 88 88" fill="none" stroke="#F7C873" strokeWidth="4"/></>,
    hair: <><path d="M38 54C35 26 85 26 82 54C80 42 72 36 60 36C48 36 40 42 38 54Z" fill="#C9C3C6"/><path d="M60 31V38" stroke="#fff" strokeWidth="1.5"/></>,
    extra: <><g fill="none" stroke="#4A2C17" strokeWidth="2.4"><circle cx="51" cy="56" r="8"/><circle cx="69" cy="56" r="8"/><path d="M59 55h2" /></g></>,
    prop: <><rect x="74" y="74" width="34" height="42" rx="5" fill="#134E4A"/><rect x="78" y="80" width="26" height="32" rx="2.5" fill="#fff"/><rect x="84" y="70" width="14" height="9" rx="3.5" fill="#F2A81D"/><path d="M82 88l2.5 2.5 4-4.5M82 97l2.5 2.5 4-4.5M82 106l2.5 2.5 4-4.5" fill="none" stroke="#0F766E" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/><path d="M92 89h8M92 98h8M92 107h8" stroke="#A9B8C4" strokeWidth="2.6" strokeLinecap="round"/></>,
  },
  search: {
    disc: '#FAD0C3', top: '#F0B22E', skin: '#A86B43', shade: '#8E5733', cap: '#2A1D22', brow: '#2A1D22',
    neck: <><path d="M50 86L60 98L70 86" fill="none" stroke="#C98A0B" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/><path d="M60 98V112" stroke="#C98A0B" strokeWidth="3"/></>,
    hair: <><path d="M38 52C32 40 40 26 50 28C54 20 68 20 71 27C82 26 88 40 82 52C80 44 76 40 71 41C66 36 56 37 50 41C44 39 40 44 38 52Z" fill="#2A1D22"/></>,
    prop: <><path d="M99 101l12 13" stroke="#134E4A" strokeWidth="8" strokeLinecap="round"/><circle cx="89" cy="90" r="15" fill="#E3F2F7" stroke="#134E4A" strokeWidth="5"/><path d="M81 88c1-5 5-7 9-7" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round"/></>,
  },
  compare: {
    disc: '#D3E5BE', top: '#FFFFFF', skin: '#C98B5E', shade: '#B07648', cap: '#2A1D22', brow: '#2A1D22', moustache: true,
    neck: <><path d="M34 88L46 85L50 120H26C25 104 28 94 34 88ZM86 88L74 85L70 120H94C95 104 92 94 86 88Z" fill="#2F7D5B"/><path d="M51 86L60 95L69 86" fill="none" stroke="#C9C3C6" strokeWidth="3" strokeLinecap="round"/></>,
    hair: <><path d="M39 50C38 28 82 26 82 50C78 42 74 39 66 40C56 41 46 38 39 50Z" fill="#2A1D22"/></>,
    extra: <><path d="M49 66C53 62 58 63 60 65C62 63 67 62 71 66C67 69 62 69 60 67.5C58 69 53 69 49 66Z" fill="#2A1D22"/></>,
    prop: <><path d="M90 74V110M80 112h20" stroke="#134E4A" strokeWidth="4.5" strokeLinecap="round"/><g className="tilt"><path d="M72 82h36" stroke="#134E4A" strokeWidth="4" strokeLinecap="round"/><path d="M72 82l-7 14h14zM108 82l-7 14h14z" fill="none" stroke="#134E4A" strokeWidth="1.8"/><path d="M64 96h16a8 8 0 0 1-16 0zM100 96h16a8 8 0 0 1-16 0z" fill="#F2A81D"/></g></>,
  },
  decide: {
    disc: '#DAD7F2', top: '#4F46A5', skin: '#E8B48A', shade: '#D39A6E', cap: '#3B2320', brow: '#2A1D22',
    back: <><path d="M36 52C32 20 88 20 84 52C85 66 86 72 82 80H38C34 72 35 66 36 52Z" fill="#3B2320"/></>,
    neck: <><path d="M46 87C50 97 70 97 74 87" fill="none" stroke="#F2A81D" strokeWidth="3.5" strokeLinecap="round"/></>,
    hair: <><path d="M39 54C38 30 80 27 82 54C76 48 70 44 66 37C60 44 48 46 39 54Z" fill="#3B2320"/></>,
    extra: <><circle cx="60" cy="45.5" r="1.9" fill="#B42318"/><circle cx="38" cy="65" r="2.4" fill="#F2A81D"/><circle cx="82" cy="65" r="2.4" fill="#F2A81D"/></>,
    prop: <><path d="M91 73l5.5 4.5 7-1 2.3 6.7 6.2 3.3-1.5 7 2 6.8-6 3.7-1.8 6.9-7-.6-5.7 4.2-5.6-4.3-7 .5-1.7-6.9-5.9-3.8 2.2-6.7-1.4-7 6.3-3.2 2.4-6.6 7 1.2z" fill="#0F766E"/><path d="M83 95l6.5 6.5L101 89" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/></>,
  },
  buy: {
    disc: '#C2DDF0', top: '#E4633B', skin: '#A86B43', shade: '#8E5733', cap: '#2A1D22', brow: '#2A1D22',
    neck: <><path d="M48 87L60 97L72 87" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/></>,
    hair: <><path d="M39 50V57C41 50 42 46 44 44H77C79 47 80 51 81 57V50Z" fill="#2A1D22"/></>,
    extra: <><path d="M37 45C36 22 84 22 83 45Z" fill="#E4633B"/><path d="M36 43C50 38 78 38 95 47C96 50 92 51 88 50C72 45 52 45 38 48C35 48 34 45 36 43Z" fill="#B8431F"/><circle cx="60" cy="33" r="5.5" fill="#fff"/></>,
    prop: <><path d="M81 86c0-14 20-14 20 0" fill="none" stroke="#134E4A" strokeWidth="4"/><path d="M72 85h38l-3.5 27a4 4 0 0 1-4 3.5h-23a4 4 0 0 1-4-3.5z" fill="#F2A81D"/><path d="M85 92h12M85 97h12M85 92c9 0 9 9.5 0 9.5l9 7.5" fill="none" stroke="#4A2A00" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/></>,
  },
  notify: {
    disc: '#F9CFDA', top: '#3A6FA5', skin: '#DDA274', shade: '#C4875A', cap: '#2A1D22', brow: '#2A1D22',
    back: <><circle cx="33" cy="66" r="10" fill="#2A1D22"/><circle cx="87" cy="66" r="10" fill="#2A1D22"/><circle cx="37" cy="56" r="4" fill="#F2A81D"/><circle cx="83" cy="56" r="4" fill="#F2A81D"/></>,
    neck: <><path d="M47 86C50 94 70 94 73 86" fill="#fff"/></>,
    hair: <><path d="M38 54C35 26 85 26 82 54C79 44 72 38 61 33C52 38 42 43 38 54Z" fill="#2A1D22"/></>,
    prop: <><g className="ring-bell"><path d="M92 74c-9 0-14 7-14 15 0 9-3 12-6 15h40c-3-3-6-6-6-15 0-8-5-15-14-15z" fill="#F2A81D"/><circle cx="92" cy="73" r="3.6" fill="#134E4A"/><path d="M86 107a6 6 0 0 0 12 0z" fill="#134E4A"/></g></>,
  },
}

interface AgentFaceProps {
  agent: AgentId
  state?: AgentFaceState
  className?: string
}

// Decorative: the agent's name is always written next to the face.
export default function AgentFace({ agent, state = 'idle', className = '' }: AgentFaceProps) {
  const clipId = useId()
  const c = CHARACTERS[agent]

  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" className={`agent-face is-${state} ${className}`}>
      <clipPath id={clipId}><circle cx="60" cy="60" r="60" /></clipPath>
      <circle className="agent-disc" cx="60" cy="60" r="60" fill={c.disc} />
      <g clipPath={`url(#${clipId})`}>
        <g className="agent-body">
          {c.back}
          <path d="M17 122C17 96 36 88 50 85H70C84 88 103 96 103 122Z" fill={c.top} />
          <path d="M51 70H69V86C67 93 53 93 51 86Z" fill={c.shade} />
          {c.neck}
          <ellipse cx="39.5" cy="57" rx="4" ry="5.5" fill={c.shade} />
          <ellipse cx="80.5" cy="57" rx="4" ry="5.5" fill={c.shade} />
          <path d="M38.5 56C38 26 82 26 81.5 56Z" fill={c.cap} />
          <path d="M40 52C40 34 80 34 80 52C80 70 71 80 60 80S40 70 40 52Z" fill={c.skin} />
          <circle cx="47" cy="65" r="4" fill="#E0605A" opacity=".28" />
          <circle cx="73" cy="65" r="4" fill="#E0605A" opacity=".28" />
          <g className="agent-eyes-open" fill="#2A1D22"><circle cx="51.5" cy="56" r="2.7" /><circle cx="68.5" cy="56" r="2.7" /></g>
          <path className="agent-eyes-shut" d="M48 56.5q3.5 3 7 0M65 56.5q3.5 3 7 0" fill="none" stroke="#2A1D22" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M47.5 49q4-2.6 7.5-.6M65 48.4q4-2 7.5.6" fill="none" stroke={c.brow} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M60 58v4.5" stroke={c.shade} strokeWidth="2.6" strokeLinecap="round" />
          {c.moustache
            ? <path d="M55 71q5 3.5 10 0" fill="none" stroke="#8E3B2E" strokeWidth="2.2" strokeLinecap="round" />
            : <path d="M53 68q7 7 14 0Z" fill="#fff" stroke="#8E3B2E" strokeWidth="1.8" strokeLinejoin="round" />}
          {c.hair}
          {c.extra}
        </g>
      </g>
      <g className="agent-prop">{c.prop}</g>
    </svg>
  )
}
