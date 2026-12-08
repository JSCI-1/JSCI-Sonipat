'use client'

import { useState } from 'react'
import Header from '@/components/Header'
import TopNav from '@/components/TopNav'
import DryerForm from '@/components/DryerForm'
import './dryer.css'

export default function DryerOperator() {
  const [activeTab, setActiveTab] = useState(null)

  const goBack = () => {
    setActiveTab(null)
  }

  return (
    <div className="app">
      <Header />
      <TopNav />

      <main className="main-content">
        <div className="dr-wrapper">
          {/* Selection screen — dryer blocks */}
          {activeTab === null && (
            <div className="dr-select-screen">
              <div className="dr-select-heading">
                Select Dryer / <span className="dr-select-heading-hi">ड्रायर चुनें</span>
              </div>

              <button
                type="button"
                className="dr-select-block"
                onClick={() => setActiveTab('new')}
              >
                <span className="dr-select-block-text">
                  <span className="dr-select-block-en">New Dryer</span>
                  <span className="dr-select-block-hi">नया ड्रायर</span>
                </span>
              </button>

              <button
                type="button"
                className="dr-select-block"
                onClick={() => setActiveTab('old')}
              >
                <span className="dr-select-block-text">
                  <span className="dr-select-block-en">Old Dryer</span>
                  <span className="dr-select-block-hi">पुराना ड्रायर</span>
                </span>
              </button>
            </div>
          )}

          {/* Forms — both stay mounted */}
          <div className="dr-content">
            {/* New Dryer */}
            <div style={{ display: activeTab === 'new' ? 'block' : 'none' }}>
              <DryerForm
                dryerType="new"
                label="New Dryer"
                labelHi="नया ड्रायर"
                onBack={goBack}
              />
            </div>

            {/* Old Dryer */}
            <div style={{ display: activeTab === 'old' ? 'block' : 'none' }}>
              <DryerForm
                dryerType="old"
                label="Old Dryer"
                labelHi="पुराना ड्रायर"
                onBack={goBack}
              />
            </div>
          </div>
        </div>
      </main>

      <footer className="app-footer">
        <span>Online</span>
        <span>SONIPAT/PROD/01 · Rev 01</span>
      </footer>
    </div>
  )
}
