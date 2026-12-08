'use client'

import { useState } from 'react'
import Header from '@/components/Header'
import TopNav from '@/components/TopNav'
import DryerRecords from '@/components/DryerRecords'
import DryerForm from '@/components/DryerForm'
import './dryer.css'

export default function DryerOperator() {
  const [mode, setMode] = useState('records') // 'records' or 'form'
  const [selectedShift, setSelectedShift] = useState('Day')

  return (
    <div className="app">
      <Header />
      <TopNav />

      <main className="main-content">
        {mode === 'records' ? (
          <DryerRecords 
            onNewEntry={() => setMode('form')}
            selectedShift={selectedShift}
            setSelectedShift={setSelectedShift}
          />
        ) : (
          <DryerForm 
            onBack={() => setMode('records')}
            shift={selectedShift}
          />
        )}
      </main>

      <footer className="app-footer">
        <span>Online</span>
        <span>SONIPAT/PROD/01 · Rev 01</span>
      </footer>
    </div>
  )
}
