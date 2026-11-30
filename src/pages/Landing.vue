<template>
  <div class="landing-page">
    <header class="navbar">
      <div class="nav-container">
        <div class="logo">
          <div class="logo-icon">
            <LayoutDashboard :size="24" />
          </div>
          <span class="logo-text">Bookello Core</span>
        </div>
        <nav class="nav-links">
          <a href="#features" class="nav-link-item">Features</a>
          <a href="#compliance" class="nav-link-item">Compliance</a>
          <a href="#platform" class="nav-link-item">Platform</a>
          <router-link
            :to="authStore.isAuthenticated ? '/dashboard' : '/login'"
            class="btn btn-primary nav-cta"
          >
            {{ authStore.isAuthenticated ? "Go to Dashboard" : "Sign In" }}
          </router-link>
        </nav>
      </div>
    </header>

    <section class="hero-section">
      <div class="hero-container">
        <div class="hero-badge"><span class="badge-dot"></span> Real-Time Business Financial Engine</div>
        <h1 class="hero-title">
          Smart Bookkeeping.<br /><span class="gradient-text">Absolute Financial Clarity.</span>
        </h1>
        <p class="hero-subtitle">
          Streamline your company ledger, reconcile multi-currency transactions, automate profit &amp; loss
          tracking, and generate beautifully formatted, audit-ready Excel reports.
        </p>
        <div class="hero-actions">
          <router-link
            :to="authStore.isAuthenticated ? '/dashboard' : '/login'"
            class="btn btn-hero btn-primary"
          >
            {{ authStore.isAuthenticated ? "Go to Dashboard" : "Access Your Workspace" }}
          </router-link>
          <a href="#features" class="btn btn-hero btn-secondary">Explore Features</a>
        </div>
        <div class="dashboard-mockup">
          <div class="mock-header">
            <div class="mock-dots">
              <span class="dot red"></span><span class="dot yellow"></span><span class="dot green"></span>
            </div>
            <div class="mock-title-bar">bookello-ledger-preview</div>
          </div>
          <div class="mock-content">
            <div class="mock-sidebar">
              <div class="sidebar-item active"></div>
              <div class="sidebar-item"></div>
              <div class="sidebar-item"></div>
              <div class="sidebar-item"></div>
            </div>
            <div class="mock-main">
              <div class="mock-stats-grid">
                <div class="mock-card card-green">
                  <div class="card-label">TOTAL INCOME</div>
                  <div class="card-val">+8,450,000 RWF</div>
                </div>
                <div class="mock-card card-red">
                  <div class="card-label">TOTAL EXPENSES</div>
                  <div class="card-val">-3,120,000 RWF</div>
                </div>
                <div class="mock-card card-blue">
                  <div class="card-label">RUNNING BALANCE</div>
                  <div class="card-val">5,330,000 RWF</div>
                </div>
              </div>
              <div class="mock-table">
                <div class="mock-table-header">
                  <span>Date</span><span>Description</span><span>Category</span><span>Amount</span>
                </div>
                <div class="mock-table-row">
                  <span>29 Jun 2026</span><span>Accommodation Booking #1024</span
                  ><span class="badge-m green-badge">Accommodation</span
                  ><span class="green-text">+450,000 RWF</span>
                </div>
                <div class="mock-table-row">
                  <span>28 Jun 2026</span><span>Branch Utilities (Water/Elect.)</span
                  ><span class="badge-m red-badge">Utilities</span><span class="red-text">-120,000 RWF</span>
                </div>
                <div class="mock-table-row">
                  <span>28 Jun 2026</span><span>Staff Salaries (June Cycle)</span
                  ><span class="badge-m red-badge">Salaries</span><span class="red-text">-1,500,000 RWF</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="features" class="features-section">
      <div class="section-container">
        <div class="section-header-centered">
          <span class="section-meta">Enterprise-Grade Features</span>
          <h2>Everything you need to scale.</h2>
          <p class="section-sub">
            Take complete control of cash flows, dynamic audit counts, and real-time inventory valuations
            without the hassle of legacy spreadsheets.
          </p>
        </div>
        <div class="features-grid">
          <div class="feature-card">
            <div class="feature-icon bg-indigo">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                class="lucide lucide-book-open"
              >
                <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path>
                <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path>
              </svg>
            </div>
            <h3>Real-Time Ledger</h3>
            <p>
              Log all business receipts and payments as they happen. Separate native currency tabs (RWF/USD
              View) let you instantly analyze cash flows.
            </p>
          </div>
          <div class="feature-card">
            <div class="feature-icon bg-emerald">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                class="lucide lucide-trending-up"
              >
                <polyline points="22 7 13.5 16 8.5 11 2 17"></polyline>
                <polyline points="16 7 22 7 22 13"></polyline>
              </svg>
            </div>
            <h3>Profit &amp; Loss (P&amp;L)</h3>
            <p>
              Enjoy dynamic, automated Profit &amp; Loss statements instantly compiled from cashbook records.
              Filter results by 1 month, 3 months, or 1 year.
            </p>
          </div>
          <div class="feature-card">
            <div class="feature-icon bg-purple">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                class="lucide lucide-wallet"
              >
                <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"></path>
                <path d="M3 5v14a2 2 0 0 0 2 2h16v-5"></path>
                <path d="M18 12a2 2 0 0 0 0 4h4v-4Z"></path>
              </svg>
            </div>
            <h3>Balance Sheets</h3>
            <p>
              Access accurate, real-time balance sheets with perfect balancing between Assets (Cash,
              Inventory), Liabilities, and Owner&#39;s Equity.
            </p>
          </div>
          <div class="feature-card">
            <div class="feature-icon bg-blue">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                class="lucide lucide-package"
              >
                <path
                  d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"
                ></path>
                <polyline points="3.29 7 12 12 20.71 7"></polyline>
                <line x1="12" y1="22" x2="12" y2="12"></line>
              </svg>
            </div>
            <h3>Inventory Valuation</h3>
            <p>
              Track current stock values, historical purchase averages, expected profit margins, and supplier
              payables with dynamic batch tracking.
            </p>
          </div>
          <div class="feature-card">
            <div class="feature-icon bg-orange">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                class="lucide lucide-file-spreadsheet"
              >
                <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
                <path d="M8 13h2"></path>
                <path d="M8 17h2"></path>
                <path d="M14 13h2"></path>
                <path d="M14 17h2"></path>
              </svg>
            </div>
            <h3>Styled Excel Exports</h3>
            <p>
              Download beautifully styled native binary Excel spreadsheets with professional Indigo branding,
              zebra striping, and right-aligned currency fields.
            </p>
          </div>
          <div class="feature-card">
            <div class="feature-icon bg-pink">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                class="lucide lucide-shield-check"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                <path d="m9 12 2 2 4-4"></path>
              </svg>
            </div>
            <h3>Secure Role Guards</h3>
            <p>
              Configure advanced permission tiers to protect sensitive workflows, shielding administrative
              actions and payroll records from team accountants.
            </p>
          </div>
        </div>
      </div>
    </section>
    <section id="compliance" class="compliance-section">
      <div class="section-container bg-card-glow">
        <div class="compliance-layout">
          <div class="compliance-text">
            <span class="section-meta">Enterprise Trust</span>
            <h2>Compliant. Cloud-Backed. Secure.</h2>
            <p>
              Bookello Core is designed around strict double-entry ledger bookkeeping. Enjoy high-fidelity
              accounting data that guarantees:
            </p>
            <ul class="benefit-list">
              <li>
                <span class="check-icon">✓</span>
                <div>
                  <strong>Firebase Cloud Protection:</strong> Securely stored on Google&#39;s cloud server
                  grids with high-grade, real-time database syncing.
                </div>
              </li>
              <li>
                <span class="check-icon">✓</span>
                <div>
                  <strong>Multi-Branch Command:</strong> Seamlessly toggle between multiple hotel, retail, or
                  hospitality properties under one super-admin account.
                </div>
              </li>
              <li>
                <span class="check-icon">✓</span>
                <div>
                  <strong>Audit-Ready Ledgers:</strong> Formatted perfectly for presentation to commercial tax
                  authorities, external auditors, or company founders.
                </div>
              </li>
            </ul>
          </div>
          <div class="compliance-graphics">
            <div class="lock-graphic">
              <div class="pulsing-rings">
                <span class="ring r1"></span><span class="ring r2"></span><span class="ring r3"></span>
              </div>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="64"
                height="64"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#4f46e5"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                class="lucide lucide-shield-alert"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>

    <footer id="platform" class="landing-footer">
      <div class="footer-container">
        <h2>Ready to manage your workspace?</h2>
        <p>Access your real-time financial ledger and inventory system in seconds.</p>
        <router-link
          :to="authStore.isAuthenticated ? '/dashboard' : '/login'"
          class="btn btn-hero btn-primary btn-footer-cta"
        >
          {{ authStore.isAuthenticated ? "Access Dashboard" : "Sign In Now" }}
        </router-link>
        <div class="footer-copyright">
          © 2026 Bookello. All rights reserved. Secured by Google Firebase Cloud.
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { LayoutDashboard } from "lucide-vue-next";
import { useAuthStore } from "../stores/auth";

const authStore = useAuthStore();
</script>

<style scoped>
.landing-page {
  color: #f8fafc;
  background-color: #0b0f19;
  min-height: 100vh;
  font-family: Inter, sans-serif;
  overflow-x: hidden;
}
.navbar {
  z-index: 100;
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  background: #0b0f19cc;
  border-bottom: 1px solid #ffffff0d;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
}
.nav-container {
  justify-content: space-between;
  align-items: center;
  max-width: 1200px;
  margin: 0 auto;
  padding: 1rem 2rem;
  display: flex;
}
.logo {
  align-items: center;
  gap: 0.75rem;
  display: flex;
}
.logo-icon {
  color: #fff;
  background: #4f46e5;
  border-radius: 0.75rem;
  justify-content: center;
  align-items: center;
  padding: 0.5rem;
  display: flex;
}
.logo-text {
  color: #fff;
  font-size: 1.25rem;
  font-weight: 700;
}
.nav-links {
  align-items: center;
  gap: 2rem;
  display: flex;
}
.nav-link-item {
  color: #94a3b8;
  font-size: 0.875rem;
  font-weight: 500;
  text-decoration: none;
  transition: color 0.2s;
}
.nav-link-item:hover {
  color: #818cf8;
}
.nav-cta {
  color: #fff;
  background: #4f46e5;
  padding: 0.5rem 1.25rem;
  font-size: 0.875rem;
}
.hero-section {
  text-align: center;
  background: radial-gradient(circle at 50% -20%, #4f46e526 0%, #0b0f1900 60%);
  padding: 9rem 2rem 5rem;
}
.hero-container {
  max-width: 1000px;
  margin: 0 auto;
}
.hero-badge {
  color: #818cf8;
  background: #ffffff08;
  border: 1px solid #ffffff14;
  border-radius: 2rem;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 2rem;
  padding: 0.35rem 1rem;
  font-size: 0.75rem;
  font-weight: 600;
  display: inline-flex;
}
.badge-dot {
  background-color: #10b981;
  border-radius: 50%;
  width: 6px;
  height: 6px;
  animation: 2s infinite pulse;
}
.hero-title {
  color: #fff;
  margin-bottom: 1.5rem;
  font-size: 3.5rem;
  font-weight: 800;
  line-height: 1.15;
}
.gradient-text {
  background: linear-gradient(135deg, #818cf8, #c084fc);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}
.hero-subtitle {
  color: #94a3b8;
  max-width: 650px;
  margin: 0 auto 3rem;
  font-size: 1.125rem;
  line-height: 1.6;
}
.hero-actions {
  justify-content: center;
  gap: 1rem;
  margin-bottom: 5rem;
  display: flex;
}
.btn-hero {
  border-radius: 0.5rem;
  padding: 0.75rem 2rem;
  font-size: 1rem;
  font-weight: 600;
}
.btn-secondary {
  color: #f8fafc;
  background: #ffffff08;
  border: 1px solid #ffffff1a;
}
.btn-secondary:hover {
  background: #ffffff14;
  border-color: #ffffff26;
}
.dashboard-mockup {
  text-align: left;
  background: #1e293b;
  border: 1px solid #ffffff1a;
  border-radius: 1rem;
  width: 100%;
  overflow: hidden;
  box-shadow: 0 25px 50px -12px #00000080;
}
.mock-header {
  background: #0f172a;
  border-bottom: 1px solid #ffffff0d;
  align-items: center;
  padding: 0.75rem 1.5rem;
  display: flex;
}
.mock-dots {
  gap: 0.5rem;
  display: flex;
}
.dot {
  border-radius: 50%;
  width: 10px;
  height: 10px;
}
.dot.red {
  background: #ef4444;
}
.dot.yellow {
  background: #f59e0b;
}
.dot.green {
  background: #10b981;
}
.mock-title-bar {
  color: #64748b;
  margin: 0 auto;
  font-family: monospace;
  font-size: 0.75rem;
}
.mock-content {
  height: 380px;
  display: flex;
}
.mock-sidebar {
  background: #0f172a;
  border-right: 1px solid #ffffff0d;
  flex-direction: column;
  gap: 1.5rem;
  width: 60px;
  padding: 1.5rem 0.75rem;
  display: flex;
}
.sidebar-item {
  background: #ffffff05;
  border-radius: 0.375rem;
  width: 100%;
  height: 36px;
}
.sidebar-item.active {
  background: #4f46e526;
}
.mock-main {
  background: #0b0f19;
  flex-direction: column;
  flex: 1;
  gap: 1.5rem;
  padding: 1.5rem;
  display: flex;
  overflow-y: auto;
}
.mock-stats-grid {
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
  display: grid;
}
.mock-card {
  border: 1px solid #ffffff08;
  border-radius: 0.5rem;
  padding: 1rem;
}
.card-green {
  background: #10b9810d;
  border-left: 3px solid #10b981;
}
.card-red {
  background: #ef44440d;
  border-left: 3px solid #ef4444;
}
.card-blue {
  background: #4f46e50d;
  border-left: 3px solid #4f46e5;
}
.card-label {
  color: #64748b;
  letter-spacing: 0.05em;
  margin-bottom: 0.25rem;
  font-size: 0.65rem;
  font-weight: 700;
}
.card-val {
  color: #fff;
  font-size: 1.125rem;
  font-weight: 700;
}
.mock-table {
  background: #ffffff03;
  border: 1px solid #ffffff08;
  border-radius: 0.5rem;
}
.mock-table-header {
  color: #64748b;
  text-transform: uppercase;
  border-bottom: 1px solid #ffffff0d;
  grid-template-columns: 1fr 2fr 1fr 1fr;
  padding: 0.75rem 1rem;
  font-size: 0.7rem;
  font-weight: 700;
  display: grid;
}
.mock-table-row {
  color: #94a3b8;
  border-bottom: 1px solid #ffffff08;
  grid-template-columns: 1fr 2fr 1fr 1fr;
  padding: 0.75rem 1rem;
  font-size: 0.75rem;
  display: grid;
}
.badge-m {
  border-radius: 2rem;
  width: fit-content;
  padding: 0.15rem 0.5rem;
  font-size: 0.65rem;
}
.green-badge {
  color: #10b981;
  background: #10b9811a;
}
.red-badge {
  color: #ef4444;
  background: #ef44441a;
}
.green-text {
  color: #10b981;
  font-weight: 600;
}
.red-text {
  color: #ef4444;
  font-weight: 600;
}
.features-section {
  background-color: #0b0f19;
  border-top: 1px solid #ffffff08;
  padding: 6rem 2rem;
}
.section-container {
  max-width: 1200px;
  margin: 0 auto;
}
.section-header-centered {
  text-align: center;
  max-width: 600px;
  margin: 0 auto 4rem;
}
.section-meta {
  color: #818cf8;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  font-size: 0.75rem;
  font-weight: 700;
}
.section-header-centered h2 {
  color: #fff;
  margin-top: 0.5rem;
  margin-bottom: 1rem;
  font-size: 2.25rem;
  font-weight: 800;
}
.section-sub {
  color: #94a3b8;
  line-height: 1.5;
}
.features-grid {
  grid-template-columns: repeat(3, 1fr);
  gap: 2rem;
  display: grid;
}
.feature-card {
  border-radius: var(--radius);
  background: #ffffff03;
  border: 1px solid #ffffff08;
  padding: 2.25rem;
  transition: all 0.3s;
}
.feature-card:hover {
  background: #ffffff05;
  border-color: #4f46e533;
  transform: translateY(-4px);
  box-shadow: 0 10px 30px #0003;
}
.feature-icon {
  border-radius: 0.75rem;
  justify-content: center;
  align-items: center;
  width: 48px;
  height: 48px;
  margin-bottom: 1.5rem;
  display: flex;
}
.bg-indigo {
  color: #818cf8;
  background: #4f46e51a;
}
.bg-emerald {
  color: #34d399;
  background: #10b9811a;
}
.bg-purple {
  color: #c084fc;
  background: #a855f71a;
}
.bg-blue {
  color: #60a5fa;
  background: #3b82f61a;
}
.bg-orange {
  color: #fb923c;
  background: #f973161a;
}
.bg-pink {
  color: #f472b6;
  background: #ec48991a;
}
.feature-card h3 {
  color: #fff;
  margin-bottom: 0.75rem;
  font-size: 1.25rem;
  font-weight: 700;
}
.feature-card p {
  color: #94a3b8;
  font-size: 0.875rem;
  line-height: 1.6;
}
.compliance-section {
  background-color: #0b0f19;
  padding: 5rem 2rem;
}
.bg-card-glow {
  background: linear-gradient(135deg, #1e293b4d 0%, #0f172a4d 100%);
  border: 1px solid #ffffff08;
  border-radius: 1.5rem;
  max-width: 1200px;
  margin: 0 auto;
  padding: 4rem;
}
.compliance-layout {
  grid-template-columns: 3fr 2fr;
  align-items: center;
  gap: 4rem;
  display: grid;
}
.compliance-text h2 {
  color: #fff;
  margin-top: 0.5rem;
  margin-bottom: 1.5rem;
  font-size: 2.25rem;
  font-weight: 800;
}
.benefit-list {
  flex-direction: column;
  gap: 1.5rem;
  margin-top: 2rem;
  list-style: none;
  display: flex;
}
.benefit-list li {
  color: #94a3b8;
  align-items: flex-start;
  gap: 1rem;
  font-size: 0.95rem;
  display: flex;
}
.check-icon {
  color: #10b981;
  background: #10b9811a;
  border-radius: 50%;
  flex-shrink: 0;
  justify-content: center;
  align-items: center;
  width: 24px;
  height: 24px;
  font-size: 0.75rem;
  font-weight: 700;
  display: flex;
}
.benefit-list strong {
  color: #fff;
}
.compliance-graphics {
  justify-content: center;
  align-items: center;
  display: flex;
}
.lock-graphic {
  background: #ffffff05;
  border: 1px solid #ffffff0d;
  border-radius: 50%;
  justify-content: center;
  align-items: center;
  width: 160px;
  height: 160px;
  display: flex;
  position: relative;
}
.pulsing-rings {
  position: absolute;
  inset: 0;
}
.ring {
  border: 1px solid #4f46e526;
  border-radius: 50%;
  animation: 3s linear infinite ripple;
  position: absolute;
  inset: 0;
}
.ring.r2 {
  animation-delay: 1s;
}
.ring.r3 {
  animation-delay: 2s;
}
.landing-footer {
  text-align: center;
  background: #060810;
  border-top: 1px solid #ffffff08;
  padding: 6rem 2rem 3rem;
}
.footer-container {
  max-width: 800px;
  margin: 0 auto;
}
.landing-footer h2 {
  color: #fff;
  margin-bottom: 0.5rem;
  font-size: 2rem;
  font-weight: 800;
}
.landing-footer p {
  color: #94a3b8;
  margin-bottom: 2rem;
}
.btn-footer-cta {
  margin-bottom: 5rem;
}
.footer-copyright {
  color: #475569;
  border-top: 1px solid #ffffff0d;
  padding-top: 2rem;
  font-size: 0.75rem;
}
@keyframes pulse {
  0% {
    transform: scale(0.95);
    box-shadow: 0 0 #10b981b3;
  }
  70% {
    transform: scale(1);
    box-shadow: 0 0 0 8px #10b98100;
  }
  to {
    transform: scale(0.95);
    box-shadow: 0 0 #10b98100;
  }
}
@keyframes ripple {
  0% {
    opacity: 1;
    transform: scale(1);
  }
  to {
    opacity: 0;
    transform: scale(1.6);
  }
}
@media (width<=1024px) {
  .hero-title {
    font-size: 2.75rem;
  }
  .features-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  .compliance-layout {
    grid-template-columns: 1fr;
    gap: 3rem;
  }
  .bg-card-glow {
    padding: 2.5rem;
  }
}
@media (width<=640px) {
  .hero-title {
    font-size: 2rem;
  }
  .hero-actions {
    flex-direction: column;
    gap: 0.75rem;
  }
  .features-grid {
    grid-template-columns: 1fr;
  }
  .navbar .nav-links,
  .dashboard-mockup {
    display: none;
  }
}
</style>
