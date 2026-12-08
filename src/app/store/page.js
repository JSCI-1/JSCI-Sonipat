'use client'

import Sidebar from '@/components/Sidebar'
import '../page.css'

export default function Store() {
  return (
    <div className="app-container">
      <Sidebar activePage="store" />
      <main className="main-content">
        <div className="dashboard-header">
          <h1>Store</h1>
          <p>Inventory management, storage conditions, and item tracking</p>
        </div>

        <div className="section-container">
          <div className="card">
            <h3>Current Inventory</h3>
            <p>View current inventory levels</p>
          </div>

          <div className="card">
            <h3>Storage Conditions</h3>
            <p>Temperature, humidity, and environmental monitoring</p>
          </div>

          <div className="card">
            <h3>Item Tracking</h3>
            <p>Track item location and status</p>
          </div>

          <div className="card">
            <h3>Item Withdrawal</h3>
            <p>Log item withdrawals from storage</p>
            <button className="btn btn-primary">Withdraw Item</button>
          </div>

          <div className="card">
            <h3>Item Intake</h3>
            <p>Log new item arrivals</p>
            <button className="btn btn-primary">Add Item</button>
          </div>

          <div className="card">
            <h3>Storage History</h3>
            <p>View all storage transactions and logs</p>
          </div>
        </div>
      </main>
    </div>
  )
}
