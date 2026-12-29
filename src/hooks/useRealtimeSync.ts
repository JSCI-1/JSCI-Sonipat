'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase-browser'

export interface RealtimeSyncOptions {
  table: string
  filter?: string
  onUpdate?: (data: any) => void
  onInsert?: (data: any) => void
  onDelete?: (data: any) => void
}

export function useRealtimeSync({
  table,
  filter,
  onUpdate,
  onInsert,
  onDelete,
}: RealtimeSyncOptions) {
  const [data, setData] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const [isSubscribed, setIsSubscribed] = useState(false)
  const channelRef = useRef<any>(null)

  // Keep the latest callbacks in a ref so the subscription effect never needs
  // to re-run when the parent re-renders with new inline function references.
  const cbRef = useRef({ onUpdate, onInsert, onDelete })
  useEffect(() => {
    cbRef.current = { onUpdate, onInsert, onDelete }
  })

  // Initial fetch
  useEffect(() => {
    const fetchData = async () => {
      try {
        const supabase = createClient()
        if (!supabase) return

        let query = supabase.from(table).select('*')

        // Parse the filter string "and(col.op.val,...)" into individual
        // .eq() / .gte() / .lte() calls that the Supabase JS client accepts.
        // Supported operators: eq, neq, gt, gte, lt, lte.
        if (filter) {
          const stripped = filter.replace(/^and\(|\)$/g, '')
          stripped.split(',').forEach(part => {
            const m = part.trim().match(/^(\w+)\.(eq|neq|gt|gte|lt|lte)\.(.+)$/)
            if (!m) return
            const [, col, op, val] = m
            if      (op === 'eq')  query = (query as any).eq(col, val)
            else if (op === 'neq') query = (query as any).neq(col, val)
            else if (op === 'gt')  query = (query as any).gt(col, val)
            else if (op === 'gte') query = (query as any).gte(col, val)
            else if (op === 'lt')  query = (query as any).lt(col, val)
            else if (op === 'lte') query = (query as any).lte(col, val)
          })
        }

        const { data: initialData, error: fetchError } = await query

        if (fetchError) {
          const msg = fetchError.message || fetchError.details || JSON.stringify(fetchError)
          throw new Error(`[${table}] ${msg}`)
        }
        setData(initialData || [])
        setError(null)
      } catch (err) {
        const e = err instanceof Error ? err : new Error(String(err))
        setError(e)
        console.error(`Error fetching ${table}:`, e.message)
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [table, filter])

  // Subscribe to realtime changes.
  // Depends only on `table` — callbacks are read from cbRef so this effect
  // runs exactly once per table (not on every parent render).
  useEffect(() => {
    const supabase = createClient()
    if (!supabase) return

    // Tear down any previous channel for this table before creating a new one.
    if (channelRef.current) {
      try { supabase.removeChannel(channelRef.current) } catch {}
      channelRef.current = null
    }

    let channel: any
    try {
      channel = supabase
        .channel(`${table}-changes-${Date.now()}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: table,
          },
          (payload: any) => {
            if (payload.eventType === 'INSERT') {
              setData((prev) => [...prev, payload.new])
              cbRef.current.onInsert?.(payload.new)
            } else if (payload.eventType === 'UPDATE') {
              setData((prev) =>
                prev.map((item) => (item.id === payload.new.id ? payload.new : item))
              )
              cbRef.current.onUpdate?.(payload.new)
            } else if (payload.eventType === 'DELETE') {
              setData((prev) => prev.filter((item) => item.id !== payload.old.id))
              cbRef.current.onDelete?.(payload.old)
            }
          }
        )
        .subscribe((status: string) => {
          setIsSubscribed(status === 'SUBSCRIBED')
        })

      channelRef.current = channel
    } catch (err) {
      console.error(`Error subscribing to ${table}:`, err)
    }

    return () => {
      if (channelRef.current) {
        try { supabase.removeChannel(channelRef.current) } catch {}
        channelRef.current = null
      }
    }
  }, [table]) // only re-subscribe when the table name changes

  const refetch = useCallback(async () => {
    setIsLoading(true)
    try {
      const supabase = createClient()
      if (!supabase) return
      let query = supabase.from(table).select('*')

      if (filter) {
        const stripped = filter.replace(/^and\(|\)$/g, '')
        stripped.split(',').forEach(part => {
          const m = part.trim().match(/^(\w+)\.(eq|neq|gt|gte|lt|lte)\.(.+)$/)
          if (!m) return
          const [, col, op, val] = m
          if      (op === 'eq')  query = (query as any).eq(col, val)
          else if (op === 'neq') query = (query as any).neq(col, val)
          else if (op === 'gt')  query = (query as any).gt(col, val)
          else if (op === 'gte') query = (query as any).gte(col, val)
          else if (op === 'lt')  query = (query as any).lt(col, val)
          else if (op === 'lte') query = (query as any).lte(col, val)
        })
      }

      const { data: refreshedData, error: fetchError } = await query

      if (fetchError) {
        const msg = fetchError.message || fetchError.details || JSON.stringify(fetchError)
        throw new Error(`[${table}] ${msg}`)
      }
      setData(refreshedData || [])
      setError(null)
    } catch (err) {
      const e = err instanceof Error ? err : new Error(String(err))
      setError(e)
      console.error(`Error refetching ${table}:`, e.message)
    } finally {
      setIsLoading(false)
    }
  }, [table, filter])

  return {
    data,
    isLoading,
    error,
    isSubscribed,
    refetch,
  }
}
