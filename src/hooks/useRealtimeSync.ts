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

  // Initial fetch
  useEffect(() => {
    const fetchData = async () => {
      try {
        const supabase = createClient()
        
        let query = supabase.from(table).select('*')
        
        if (filter) {
          query = query.filter(filter)
        }
        
        const { data: initialData, error: fetchError } = await query
        
        if (fetchError) throw fetchError
        setData(initialData || [])
        setError(null)
      } catch (err) {
        setError(err as Error)
        console.error(`Error fetching ${table}:`, err)
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [table, filter])

  // Subscribe to realtime changes
  useEffect(() => {
    const supabase = createClient()

    try {
      const channel = supabase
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
              onInsert?.(payload.new)
            } else if (payload.eventType === 'UPDATE') {
              setData((prev) =>
                prev.map((item) => (item.id === payload.new.id ? payload.new : item))
              )
              onUpdate?.(payload.new)
            } else if (payload.eventType === 'DELETE') {
              setData((prev) => prev.filter((item) => item.id !== payload.old.id))
              onDelete?.(payload.old)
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
        try {
          supabase.removeChannel(channelRef.current)
        } catch (err) {
          console.error('Error removing channel:', err)
        }
      }
    }
  }, [table, onUpdate, onInsert, onDelete])

  const refetch = useCallback(async () => {
    setIsLoading(true)
    try {
      const supabase = createClient()
      let query = supabase.from(table).select('*')
      
      if (filter) {
        query = query.filter(filter)
      }
      
      const { data: refreshedData, error: fetchError } = await query
      
      if (fetchError) throw fetchError
      setData(refreshedData || [])
      setError(null)
    } catch (err) {
      setError(err as Error)
      console.error(`Error refetching ${table}:`, err)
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
