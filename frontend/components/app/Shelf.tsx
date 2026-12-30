'use client'

import Image from 'next/image'
import wheatFlour from '@/public/produce/wheat-flour.webp'
import milk from '@/public/produce/milk.webp'
import teaLeaves from '@/public/produce/tea-leaves.webp'
import chickpeas from '@/public/produce/chickpeas.webp'

// Everyday items to tap instead of speaking. Each one sends the same words a
// person would type.
const ITEMS = [
  { photo: wheatFlour, name: 'Wheat flour', amount: '2 kg' },
  { photo: milk, name: 'Milk', amount: '1 litre' },
  { photo: teaLeaves, name: 'Tea leaves', amount: '250 g' },
  { photo: chickpeas, name: 'Chickpeas', amount: '1 kg' },
]

export default function Shelf({ onPick }: { onPick: (request: string) => void }) {
  return (
    <section className="shelf" aria-labelledby="shelf-title">
      <h2 id="shelf-title">Or tap what you need</h2>
      <ul>
        {ITEMS.map(({ photo, name, amount }) => (
          <li key={name}>
            <button type="button" onClick={() => onPick(`Order ${amount} ${name.toLowerCase()}`)}>
              <Image src={photo} alt="" sizes="(min-width: 720px) 220px, 45vw" />
              <span><strong>{name}</strong><small>{amount}</small></span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
