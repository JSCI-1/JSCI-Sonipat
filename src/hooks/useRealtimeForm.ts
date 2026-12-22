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
  const supabase = createClient()
  const debounceTimer = useRef<NodeJS.Timeout | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<Error | null>(null)

  // Save a single field with debounce
  const saveField = useCallback(
    async (fieldName: string, value: any, metadata?: Record<string, any>) => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current)
      }

      debounceTimer.current = setTimeout(async () => {
        try {
          setIsSaving(true)
          setSaveError(null)

          const updateData: any = {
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
            throw error
          }
        } catch (err) {
          const error = err as Error
          setSaveError(error)
          console.error(`Error saving field ${fieldName}:`, error)
        } finally {
          setIsSaving(false)
        }
      }, debounceMs)
    },
    [table, debounceMs, supabase]
  )

  // Save entire form/object
  const saveForm = useCallback(
    async (formData: Record<string, any>, metadata?: Record<string, any>) => {
      try {
        setIsSaving(true)
        setSaveError(null)

        const updateData: any = {
          ...formData,
          id,
          updated_at: new Date().toISOString(),
        }

        if (metadata) {
          Object.assign(updateData, metadata)
        }

        const { error } = await supabase.from(table).upsert(updateData, {
          onConflict: 'id',
        })

        if (error) {
          throw error
        }
      } catch (err) {
        const error = err as Error
        setSaveError(error)
        console.error('Error saving form:', error)
        throw error
      } finally {
        setIsSaving(false)
      }
    },
    [table, id, supabase]
  )

  // Save multiple fields at once
  const saveFields = useCallback(
    async (
      fieldsMap: Record<string, any>,
      metadata?: Record<string, any>
    ) => {
      try {
        setIsSaving(true)
        setSaveError(null)

        const updateData: any = {
          ...fieldsMap,
          id,
          updated_at: new Date().toISOString(),
        }

        if (metadata) {
          Object.assign(updateData, metadata)
        }

        const { error } = await supabase.from(table).upsert(updateData, {
          onConflict: 'id',
        })

        if (error) {
          throw error
        }
      } catch (err) {
        const error = err as Error
        setSaveError(error)
        console.error('Error saving fields:', error)
        throw error
      } finally {
        setIsSaving(false)
      }
    },
    [table, id, supabase]
  )

  // Clear debounce timeout on unmount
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
