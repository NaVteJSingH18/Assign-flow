export default function EmptyState({
  icon: Icon,
  title,
  description,
  action = null,
}) {
  return (
    <div className="ui-empty-state">
      {Icon && (
        <div className="ui-empty-icon" aria-hidden="true">
          <Icon size={22} />
        </div>
      )}
      <h3 className="ui-empty-title">{title}</h3>
      {description && <p className="ui-empty-desc">{description}</p>}
      {action && <div className="ui-empty-action">{action}</div>}
    </div>
  );
}
