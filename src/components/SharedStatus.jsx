'use client'

import React, { useState, useEffect } from 'react'
import { isAdminUser } from '../utils/useSharedDraft.js'

/**
 * SharedStatus — one-line live-sharing indicator for a form that uses
 * useSharedDraft. Shows whether this browser's values are reaching the other
 * operators and the admin.
 *
 * Props:
 *   date      yyyy-mm-dd the form is keyed by ('' → nothing is shared yet)
 *   syncInfo  { at: Date|null, error: string } from useSharedDraft()
 */
export default function SharedStatus({ date, syncInfo }) {
  return null
}
