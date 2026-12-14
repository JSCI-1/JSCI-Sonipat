'use client'

import { useState } from 'react'
import Header from '@/components/Header'
import TopNav from '@/components/TopNav'
import DryerSection from '@/components/DryerSection'
import './dryer.css'

export default function DryerOperator() {
  return (
    <div className="app">
      <Header />
      <TopNav />

      <main className="main-content">
        <DryerSection user={null} />
      </main>

      <footer className="app-footer">
        <span>Online</span>
        <span>SONIPAT/PROD/01 · Rev 01</span>
      </footer>
    </div>
  )
}

