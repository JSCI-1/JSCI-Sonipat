'use client'

import { useCallback, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase-browser'

export interface UseRealtimeFormOptions {
  table: string
  id: string
  debounceMs?: number
}

export function useRealtimeForm({
  table,
  id,
  debounceMs = 1000,
}: UseRealtimeFormOptions) {
  const debounceTimer = useRef<NodeJS.Timeout | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<Error | null>(null)

  // Helper: unwrap a Supabase error object (which is not a real Error instance)
  // into a proper Error so console.error always shows a readable message.
  function toError(err: unknown): Error {
    if (err instanceof Error) return err
    if (err && typeof err === 'object') {
      const e = err as Record<string, unknown>
      const msg = (e.message || e.details || e.hint || JSON.stringify(e)) as string
      return new Error(msg)
    }
    return new Error(String(err))
  }

  // Save a single field with debounce.
  // Only runs when id is a valid numeric string (i.e. a real DB row id).
  // Tables with composite keys (like dryer_hourly_draft) manage their own
  // saves directly — calling saveField on them with a text id would fail.
  const saveField = useCallback(
    async (fieldName: string, value: unknown, metadata?: Record<string, unknown>) => {
      // Guard: id must look like a numeric row id, not a composite key string
      // like 'new-2025-01-15'. Non-numeric ids are silently ignored.
      if (!id || isNaN(Number(id))) return

      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current)
      }

      debounceTimer.current = setTimeout(async () => {
        try {
          setIsSaving(true)
          setSaveError(null)

          const supabase = createClient()
          if (!supabase) return

          const updateData: Record<string, unknown> = {
            id: Number(id),
            [fieldName]: value,
            updated_at: new Date().toISOString(),
          }

          if (metadata) {
            Object.assign(updateData, metadata)
          }

          const { error } = await supabase.from(table).upsert(updateData, {
            onConflict: 'id',
          })

          if (error) {
            throw toError(error)
          }
        } catch (err) {
          const e = toError(err)
          setSaveError(e)
          console.error(`Error saving field ${fieldName}:`, e.message)
        } finally {
          setIsSaving(false)
        }
      }, debounceMs)
    },
    [table, id, debounceMs]
  )

  // Save entire form/object.
  const saveForm = useCallback(
    async (formData: Record<string, unknown>, metadata?: Record<string, unknown>) => {
      if (!id || isNaN(Number(id))) return

      try {
        setIsSaving(true)
        setSaveError(null)

        const supabase = createClient()
        if (!supabase) return

        const updateData: Record<string, unknown> = {
          ...formData,
          id: Number(id),
          updated_at: new Date().toISOString(),
        }

        if (metadata) {
          Object.assign(updateData, metadata)
        }

        const { error } = await supabase.from(table).upsert(updateData, {
          onConflict: 'id',
        })

        if (error) throw toError(error)
      } catch (err) {
        const e = toError(err)
        setSaveError(e)
        console.error('Error saving form:', e.message)
        throw e
      } finally {
        setIsSaving(false)
      }
    },
    [table, id]
  )

  // Save multiple fields at once.
  const saveFields = useCallback(
    async (
      fieldsMap: Record<string, unknown>,
      metadata?: Record<string, unknown>
    ) => {
      if (!id || isNaN(Number(id))) return

      try {
        setIsSaving(true)
        setSaveError(null)

        const supabase = createClient()
        if (!supabase) return

        const updateData: Record<string, unknown> = {
          ...fieldsMap,
          id: Number(id),
          updated_at: new Date().toISOString(),
        }

        if (metadata) {
          Object.assign(updateData, metadata)
        }

        const { error } = await supabase.from(table).upsert(updateData, {
          onConflict: 'id',
        })

        if (error) throw toError(error)
      } catch (err) {
        const e = toError(err)
        setSaveError(e)
        console.error('Error saving fields:', e.message)
        throw e
      } finally {
        setIsSaving(false)
      }
    },
    [table, id]
  )

  const cleanup = useCallback(() => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current)
    }
  }, [])

  return {
    saveField,
    saveForm,
    saveFields,
    isSaving,
    saveError,
    cleanup,
  }
}
