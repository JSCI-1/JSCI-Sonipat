// useDraft hook - manages form state with localStorage persistence
// This hook stores draft data in localStorage with debouncing

import { useState, useEffect, useRef, useCallback } from 'react'

const DEBOUNCE_DELAY = 600 // milliseconds

/**
 * useDraft - Manages form draft state with automatic persistence to localStorage
 * 
 * @param {string} key - localStorage key for this draft (e.g., 'draft:operator:dryer:formNew')
 * @param {any} initialValue - Default value if no draft exists
 * @returns {[any, function, function]} - [state, setState, clearDraft]
 */
export const useDraft = (key, initialValue) => {
  const [state, setState] = useState(() => {
    // Resolve factory initial values
    const init = typeof initialValue === 'function' ? initialValue() : initialValue
    // Try to restore from localStorage first (only on client side)
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(key)
        return stored ? JSON.parse(stored) : init
      } catch (err) {
        console.error(`Error restoring draft ${key}:`, err)
        return init
      }
    }
    return init
  })

  // Debounced save to localStorage
  const debounceTimerRef = useRef(null)
  
  useEffect(() => {
    // Clear previous timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }

    // Set new timer to save to localStorage
    debounceTimerRef.current = setTimeout(() => {
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem(key, JSON.stringify(state))
        }
      } catch (err) {
        console.error(`Error saving draft ${key} to localStorage:`, err)
      }
    }, DEBOUNCE_DELAY)

    // Cleanup timer on unmount
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [state, key])

  const clearDraft = useCallback(() => {
    setState(initialValue)
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem(key)
      }
    } catch (err) {
      console.error(`Error clearing draft ${key}:`, err)
    }
  }, [key, initialValue])

  return [state, setState, clearDraft]
}

export default useDraft
