'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Loader } from 'lucide-react'
import { useGANGUStore } from '@/lib/store'
import {
  chooseSwiggyAddress,
  disconnectSwiggy,
  getSwiggyAddresses,
  getSwiggyStatus,
  serverMessage,
  startSwiggyConnection,
  type SwiggyAddress,
  type SwiggyStatus,
} from '@/lib/api'

export default function SwiggyConnection() {
  const pushToast = useGANGUStore((state) => state.pushToast)
  const [status, setStatus] = useState<SwiggyStatus | null>(null)
  const [addresses, setAddresses] = useState<SwiggyAddress[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const loading = useRef(false)

  const load = useCallback(async () => {
    // React runs effects twice in development. A second check would replace
    // Swiggy's reason for a refusal with a plain "not connected".
    if (loading.current) return
    loading.current = true
    try {
      const next = await getSwiggyStatus()
      const saved = next.connected ? await getSwiggyAddresses() : null
      // The server chooses the address itself when there is only one.
      setStatus(next.connected && !next.address ? await getSwiggyStatus() : next)
      setAddresses(saved)
      setError('')
    } catch (reason) {
      setError(serverMessage(reason))
      // Keep the Connect button on screen if the refusal ended the connection.
      setStatus(await getSwiggyStatus().catch(() => null))
    } finally {
      loading.current = false
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load()
  }, [load])

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (reason) {
      setError(serverMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  const connect = () => run(async () => {
    window.location.assign(await startSwiggyConnection())
  })

  const choose = (address: SwiggyAddress) => run(async () => {
    await chooseSwiggyAddress(address.id)
    setStatus((current) => current && { ...current, address })
    pushToast({ variant: 'success', title: 'Swiggy address saved', description: address.label })
  })

  const disconnect = () => run(async () => {
    await disconnectSwiggy()
    setAddresses(null)
    setStatus((current) => current && { ...current, connected: false, address: null })
    pushToast({ variant: 'info', title: 'Swiggy disconnected' })
  })

  return (
    <div className="swiggy-connection">
      {error && <p role="alert">{error} <button type="button" className="text-link" onClick={() => void load()}>Try again</button></p>}
      {!status && !error && <p role="status">Checking your Swiggy connection…</p>}

      {status && !status.connected && (
        status.configured ? (
          <>
            <p>You will sign in on Swiggy&apos;s own page with your phone number and a code. GANGU never sees the code.</p>
            <button type="button" onClick={connect} disabled={busy} className="btn-primary">
              {busy ? <><Loader className="animate-spin" aria-hidden /> Opening Swiggy…</> : 'Connect Swiggy'}
            </button>
          </>
        ) : <p>Swiggy cannot be connected here yet.</p>
      )}

      {status?.connected && (
        <>
          <p>{status.address ? 'Connected. GANGU searches Swiggy for this address:' : 'Connected. Choose where Swiggy should deliver:'}</p>
          {addresses?.length === 0 && <p>You have no saved address. Add one in the Swiggy app, then come back.</p>}
          <div className="choice-row">
            {addresses?.map((address) => (
              <button
                key={address.id}
                type="button"
                onClick={() => choose(address)}
                disabled={busy}
                aria-pressed={status.address?.id === address.id}
                className="choice-button"
              >
                {address.label}
              </button>
            ))}
          </div>
          <p>{status.real_orders ? 'Real orders are on. You always see the final bill first.' : 'Ordering is off. You can search and see the bill, but nothing is bought.'}</p>
          <button type="button" onClick={disconnect} disabled={busy} className="btn-secondary">Disconnect Swiggy</button>
        </>
      )}
    </div>
  )
}
