export default function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'primary',
  helper,
}) {
  return (
    <div className="ui-stat-card">
      <div>
        <div className="ui-stat-label">{label}</div>
        <div className="ui-stat-value">{value}</div>
        {helper && <div className="ui-stat-helper">{helper}</div>}
      </div>
      {Icon && (
        <div className={`ui-stat-icon ui-stat-icon-${tone}`} aria-hidden="true">
          <Icon size={20} />
        </div>
      )}
    </div>
  );
}
