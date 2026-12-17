import NavIcon from './NavIcon.jsx';

function StatCard({ title, value, subtitle, trendType = 'neutral', icon }) {
  return (
    <article className="stat-card">
      <div className="stat-card-top">
        <span className="stat-card-title">{title}</span>
        {icon && (
          <span className="stat-card-icon" aria-hidden="true">
            <NavIcon name={icon} size={18} />
          </span>
        )}
      </div>

      <p className="stat-card-value">{value}</p>

      {subtitle && (
        <p className={`stat-card-subtitle stat-card-subtitle--${trendType}`}>
          {subtitle}
        </p>
      )}
    </article>
  );
}

export default StatCard;
