import { useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import StatCard from '../components/StatCard.jsx';
import { useTenant } from '../hooks/useTenant.js';
import {
  DEMO_RECENT_ACTIVITY,
  DEMO_RECENT_PROJECTS,
  DEMO_STATS,
  DEMO_USER,
} from '../data/dashboardDemoData.js';

function getStatusBadgeClass(status) {
  switch (status.toLowerCase()) {
    case 'active':
      return 'status-badge status-badge--active';
    case 'in review':
      return 'status-badge status-badge--review';
    case 'completed':
      return 'status-badge status-badge--completed';
    default:
      return 'status-badge';
  }
}

function Dashboard() {
  const { tenant } = useTenant();
  const outletContext = useOutletContext() || {};
  const searchQuery = outletContext.searchQuery || '';
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredProjects = useMemo(() => {
    if (!normalizedQuery) {
      return DEMO_RECENT_PROJECTS;
    }

    return DEMO_RECENT_PROJECTS.filter(
      (project) =>
        project.name.toLowerCase().includes(normalizedQuery) ||
        project.owner.toLowerCase().includes(normalizedQuery) ||
        project.status.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const filteredActivity = useMemo(() => {
    if (!normalizedQuery) {
      return DEMO_RECENT_ACTIVITY;
    }

    return DEMO_RECENT_ACTIVITY.filter(
      (item) =>
        item.actor.toLowerCase().includes(normalizedQuery) ||
        item.action.toLowerCase().includes(normalizedQuery) ||
        item.target.toLowerCase().includes(normalizedQuery) ||
        item.category.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  return (
    <>
      <div className="dashboard-demo-banner" role="note">
        <span className="demo-pill">Demo Data</span>
        <span>
          Displaying sample preview metrics for{' '}
          <strong>{tenant?.name || 'your workspace'}</strong> until backend APIs
          are connected.
        </span>
      </div>

      <section className="dashboard-welcome">
        <div>
          <h1 className="dashboard-title">Welcome back, {DEMO_USER.name}</h1>
          <p className="dashboard-subtitle">
            Here is what is happening across{' '}
            <strong>{tenant?.name || 'your organization'}</strong> today.
          </p>
        </div>
        <div className="dashboard-role-summary">
          <span className="dashboard-role-label">Signed in as (Demo):</span>
          <span className="dashboard-role-value">{DEMO_USER.role}</span>
        </div>
      </section>

      <section className="stats-grid" aria-label="Workspace statistics">
        {DEMO_STATS.map((stat) => (
          <StatCard
            key={stat.id}
            title={stat.title}
            value={stat.value}
            subtitle={stat.subtitle}
            trendType={stat.trendType}
            icon={stat.icon}
          />
        ))}
      </section>

      <section className="dashboard-panels">
        <article className="panel-card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Recent Projects</h2>
              <p className="panel-subtitle">
                Active tenant initiatives (Demo data)
              </p>
            </div>
            <span className="demo-pill">Demo</span>
          </div>

          <div className="table-responsive">
            <table className="projects-table">
              <thead>
                <tr>
                  <th>Project Name</th>
                  <th>Owner</th>
                  <th>Status</th>
                  <th>Members</th>
                  <th>Last Updated</th>
                </tr>
              </thead>
              <tbody>
                {filteredProjects.length > 0 ? (
                  filteredProjects.map((project) => (
                    <tr key={project.id}>
                      <td className="projects-table-name">{project.name}</td>
                      <td>{project.owner}</td>
                      <td>
                        <span className={getStatusBadgeClass(project.status)}>
                          {project.status}
                        </span>
                      </td>
                      <td>{project.members}</td>
                      <td className="projects-table-muted">
                        {project.updatedAt}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="table-empty-state">
                      No demo projects match "{searchQuery}".
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>

        <article className="panel-card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Recent Activity</h2>
              <p className="panel-subtitle">Latest audit trail (Demo data)</p>
            </div>
            <span className="demo-pill">Demo</span>
          </div>

          {filteredActivity.length > 0 ? (
            <ul className="activity-list">
              {filteredActivity.map((item) => (
                <li key={item.id} className="activity-item">
                  <div className="activity-dot" aria-hidden="true" />
                  <div className="activity-body">
                    <p className="activity-text">
                      <strong>{item.actor}</strong> {item.action}{' '}
                      <strong>{item.target}</strong>
                    </p>
                    <div className="activity-meta">
                      <span className="activity-category">{item.category}</span>
                      <span className="activity-time">{item.time}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="panel-empty-state">
              No demo activity matches "{searchQuery}".
            </p>
          )}
        </article>
      </section>
    </>
  );
}

export default Dashboard;
