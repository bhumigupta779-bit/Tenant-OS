import { Routes, Route } from 'react-router-dom';

function SetupHome() {
  return (
    <main className="setup-container">
      <section className="setup-card">
        <span className="setup-badge">Frontend Ready</span>
        <h1 className="setup-title">TenantOS</h1>
        <p className="setup-description">
          React + Vite frontend setup is complete. Reusable components, pages,
          routing, context, and API services will be added step by step.
        </p>
      </section>
    </main>
  );
}

function App() {
  return (
    <Routes>
      {/* Initial root route; future pages will be added here */}
      <Route path="/" element={<SetupHome />} />
    </Routes>
  );
}

export default App;
