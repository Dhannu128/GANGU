'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { useGANGUStore } from '@/lib/store'
import { processUserInput, confirmOrder, submitZeptoOrderOtp, placeSwiggyOrder, cancelProcessing, requestErrorMessage, serverMessage, type SwiggyBill } from '@/lib/api'
import { localDate } from '@/lib/dates'
import VoiceInput from '@/components/VoiceInput'
import TextInput from '@/components/TextInput'
import AgentTimeline from '@/components/AgentTimeline'
import ProductComparison from '@/components/ProductComparison'
import OrderConfirmation from '@/components/OrderConfirmation'
import ZeptoOtpDialog from '@/components/ZeptoOtpDialog'
import SwiggyBillDialog from '@/components/SwiggyBillDialog'
import SuccessScreen from '@/components/SuccessScreen'
import Greeting from '@/components/app/Greeting'
import EmptyState from '@/components/app/EmptyState'
import TodayPanel from '@/components/app/TodayPanel'
import QuickReorder from '@/components/app/QuickReorder'
import { AlertCircle, WifiOff } from 'lucide-react'

interface RawProduct {
  name?: string
  item_name?: string
  brand?: string
  platform: string
  price?: number
  delivery_time?: string
  rating?: number
  stock_status?: string
  image?: string
  url?: string
  product_identity?: { canonical_name?: string; original_name?: string; brand?: string }
  normalized_attributes?: {
    price?: number
    delivery_time_label?: string
    rating?: number
    availability?: boolean
  }
  [key: string]: unknown
}

export default function AppHome() {
  const {
    sessionId,
    setProcessing,
    setComparison,
    setRecommendation,
    setOrderPlaced,
    clearRequest,
    addPastOrder,
    resetSession,
    orderPlaced,
    pastOrders,
    agentSteps,
    isProcessing,
    settings,
  } = useGANGUStore()

  const [showConfirmation, setShowConfirmation] = useState(false)
  const [selectedProductIndex, setSelectedProductIndex] = useState(0)
  const [quoteId, setQuoteId] = useState<string | null>(null)
  const [zeptoOtpType, setZeptoOtpType] = useState<'login' | 'payment' | null>(null)
  const [swiggyBill, setSwiggyBill] = useState<SwiggyBill | null>(null)
  const [paidAmount, setPaidAmount] = useState<number | undefined>()
  const [swiggyNotice, setSwiggyNotice] = useState('')
  const [requestError, setRequestError] = useState('')
  const [lastRequest, setLastRequest] = useState('')
  const [isOnline, setIsOnline] = useState(() => typeof navigator === 'undefined' || navigator.onLine)

  // Abort controller for the in-flight chat/process request, so cancel can
  // tear down the HTTP request immediately instead of waiting for the
  // backend to finish the current agent.
  const abortRef = useRef<AbortController | null>(null)
  const { setAbortController } = useGANGUStore()

  useEffect(() => {
    const online = () => setIsOnline(true)
    const offline = () => setIsOnline(false)
    window.addEventListener('online', online)
    window.addEventListener('offline', offline)
    return () => {
      abortRef.current?.abort()
      window.removeEventListener('online', online)
      window.removeEventListener('offline', offline)
    }
  }, [])

  const handleUserInput = async (message: string) => {
    if (!navigator.onLine) {
      setRequestError('You are offline. Reconnect to the internet and try again.')
      return
    }
    setRequestError('')
    setSwiggyNotice('')
    setLastRequest(message)
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setAbortController(controller)

    // Clear the previous request so its options cannot be mistaken for this one.
    clearRequest()
    setQuoteId(null)
    setShowConfirmation(false)

    try {
      setProcessing(true)
      const result = await processUserInput(message, sessionId || undefined, controller.signal)
      if (result.success) {
        // Backend now returns `ranked_products` and `requires_confirmation`,
        // not `products` / `recommended_index` / `selected_index`. Normalise
        // the shape here so every downstream component reads the same fields.
        // ranked_products from comparison_agent nests under product_identity
        // and normalized_attributes; the UI expects flat fields. Flatten.
        const rawProducts =
          result.comparison?.ranked_products ||
          result.comparison?.products ||
          []
        const products = rawProducts.map((p: RawProduct) => ({
          ...p,
          name:
            p.name ||
            p.item_name ||
            p.product_identity?.canonical_name ||
            p.product_identity?.original_name ||
            'Unknown product',
          brand: p.brand || p.product_identity?.brand,
          platform: p.platform,
          price: p.price ?? p.normalized_attributes?.price ?? 0,
          delivery_time:
            p.delivery_time || p.normalized_attributes?.delivery_time_label,
          rating: p.rating ?? p.normalized_attributes?.rating,
          stock_status:
            p.stock_status ||
            (p.normalized_attributes?.availability ? 'in_stock' : undefined),
          image: p.image,
          url: p.url,
        }))
        const recommendedIndex =
          result.comparison?.recommended_index ??
          result.recommendation?.selected_index ??
          0
        const normalizedComparison = {
          ...result.comparison,
          products,
          recommended_index: recommendedIndex,
        }
        const normalizedRecommendation = {
          ...result.recommendation,
          selected_index: recommendedIndex,
        }
        setComparison(normalizedComparison)
        setRecommendation(normalizedRecommendation)
        setQuoteId(result.quote_id || null)
        setSwiggyNotice(result.swiggy_notice || '')

        if (products.length === 0) {
          setRequestError('We could not find an item for that. Say the item and how much, like 2 kg atta.')
        }
        if (result.requires_confirmation && products.length > 0) {
          setSelectedProductIndex(recommendedIndex)
          setShowConfirmation(true)
        }
      }
    } catch (error: unknown) {
      const cancellation = error as { name?: string; code?: string }
      if (cancellation?.name === 'CanceledError' || cancellation?.code === 'ERR_CANCELED' || controller.signal.aborted) {
        // Cancelled by user — silent, store already updated by handleCancel.
      } else {
        console.error('Error processing input:', error)
        setRequestError(requestErrorMessage(error))
      }
    } finally {
      setProcessing(false)
      if (abortRef.current === controller) {
        abortRef.current = null
        setAbortController(null)
      }
    }
  }

  // Keeps a finished order in Past orders and Today. A safe test buys nothing,
  // so it is not recorded.
  const finishOrder = (orderId: string, simulated: boolean, amount?: number) => {
    const { comparison, agentSteps: steps } = useGANGUStore.getState()
    const product = comparison?.products[selectedProductIndex]
    if (!simulated && product) {
      addPastOrder({
        id: orderId,
        date: localDate(),
        itemSummary: product.name,
        platform: product.platform,
        total: amount ?? product.price,
        status: 'in_transit',
        steps,
      })
    }
    setPaidAmount(amount)
    setOrderPlaced(true, orderId, simulated)
  }

  const handleConfirmOrder = async () => {
    const swiggy = useGANGUStore.getState().comparison?.products[selectedProductIndex]?.swiggy
    try {
      if (!sessionId || !quoteId) return
      if (!swiggy && !settings.address.trim()) {
        setRequestError('Add a delivery address in Settings before confirming.')
        return
      }
      setRequestError('')
      const result = await confirmOrder(
        sessionId,
        quoteId,
        selectedProductIndex,
        swiggy ? swiggy.address_label : settings.address,
        swiggy ? 'cod' : settings.paymentMethod,
      )
      if (result.success) {
        finishOrder(result.order_id, result.simulated === true)
        setShowConfirmation(false)
      } else if (result.requires_bill_approval) {
        setSwiggyBill(result.review)
        setShowConfirmation(false)
      } else if (result.requires_otp) {
        setZeptoOtpType(result.otp_type === 'payment' ? 'payment' : 'login')
        setShowConfirmation(false)
      }
    } catch (error) {
      console.error('Error confirming order:', error)
      if (swiggy) {
        // Nothing has been ordered yet at this step, so say what Swiggy said.
        setShowConfirmation(false)
        setRequestError(serverMessage(error))
        return
      }
      setRequestError('We could not verify the order result. Check your provider order history before trying again.')
    }
  }

  const handlePlaceSwiggyOrder = async () => {
    if (!sessionId || !swiggyBill) return
    setRequestError('')
    try {
      const result = await placeSwiggyOrder(sessionId, swiggyBill.review_id)
      if (result.requires_bill_approval) {
        setSwiggyBill(result.review)
        return
      }
      setSwiggyBill(null)
      finishOrder(result.order_id, result.simulated === true, result.amount)
    } catch (error) {
      setSwiggyBill(null)
      const answered = Boolean((error as { response?: unknown })?.response)
      setRequestError(answered
        ? serverMessage(error)
        : 'We could not confirm this order. Check your orders in the Swiggy app before trying again.')
    }
  }

  const handleZeptoOtp = async (otp: string) => {
    if (!sessionId || !zeptoOtpType) return
    try {
      setRequestError('')
      const result = await submitZeptoOrderOtp(sessionId, otp, zeptoOtpType)
      if (result.success) {
        setZeptoOtpType(null)
        finishOrder(result.order_id, false)
      } else if (result.requires_otp) {
        setZeptoOtpType(result.otp_type === 'payment' ? 'payment' : 'login')
      }
    } catch (error) {
      setRequestError(requestErrorMessage(error))
    }
  }

  const cancelZeptoOtp = async () => {
    const currentSession = sessionId
    setZeptoOtpType(null)
    if (currentSession) {
      try {
        await cancelProcessing(currentSession)
      } catch {
        setRequestError('The local order screen was closed. Check Zepto before trying again.')
      }
    }
  }

  const handleNewOrder = () => {
    resetSession()
    setQuoteId(null)
    setLastRequest('')
  }

  const handleReorderLast = () => {
    const last = pastOrders[0]
    if (!last) return
    handleUserInput(`Order ${last.itemSummary.split('·')[0].trim()}`)
  }

  const isFirstUse = pastOrders.length === 0 && agentSteps.length === 0 && !isProcessing

  return (
    <main className="workspace">
      {!isOnline && (
        <div className="status-notice is-offline" role="status"><WifiOff aria-hidden /><span><strong>You are offline.</strong> Voice and search will work again after you reconnect.</span></div>
      )}
      {requestError && (
        <div className="status-notice is-error" role="alert"><AlertCircle aria-hidden /><span>{requestError}</span><button onClick={() => setRequestError('')}>Dismiss</button></div>
      )}

      {swiggyNotice && (
        <div className="status-notice is-offline" role="status"><AlertCircle aria-hidden /><span>{swiggyNotice} <Link href="/app/settings" className="text-link">Open Settings</Link></span></div>
      )}

      <div className="workspace-grid">
        <div className="workspace-main">
          <Greeting onReorder={pastOrders[0] ? handleReorderLast : undefined} />

          <section className="surface-card speak-panel" aria-label="Make a request">
            <VoiceInput onTranscription={handleUserInput} />
            <p className="or-type">or type</p>
            <TextInput onSend={handleUserInput} />
          </section>

          {isFirstUse && <EmptyState onTry={handleUserInput} />}
        </div>

        <aside className="workspace-side" aria-label="Today and request progress">
          <TodayPanel />
          <AgentTimeline request={lastRequest || undefined} />
          <QuickReorder onPick={handleUserInput} />
        </aside>

        <div className="workspace-results">
          <ProductComparison
            onSelectProduct={(index) => {
              setSelectedProductIndex(index)
              setRecommendation({
                ...(useGANGUStore.getState().recommendation ?? {}),
                selected_index: index,
              })
              setShowConfirmation(true)
            }}
          />
        </div>
      </div>

      {showConfirmation && (
        <OrderConfirmation
          selectedProductIndex={selectedProductIndex}
          onConfirm={handleConfirmOrder}
          onCancel={() => setShowConfirmation(false)}
          onChangeSelection={() => setShowConfirmation(false)}
        />
      )}
      {swiggyBill && (
        <SwiggyBillDialog key={swiggyBill.review_id} bill={swiggyBill} onPlace={handlePlaceSwiggyOrder} onCancel={() => setSwiggyBill(null)} />
      )}
      {zeptoOtpType && (
        <ZeptoOtpDialog otpType={zeptoOtpType} onSubmit={handleZeptoOtp} onCancel={cancelZeptoOtp} />
      )}
      {orderPlaced && <SuccessScreen onNewOrder={handleNewOrder} amount={paidAmount} />}
    </main>
  )
}
